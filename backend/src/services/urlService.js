import { Url } from "../models/urlModel.js";
import { ClickAnalytics } from "../models/analyticsModel.js";
import { generateShortCode, generateShortUrl } from "../utils/generateShortCode.js";
import { redirectCache } from "./cacheService.js";
import { isValidUrl, sanitizeUrl } from "../utils/urlValidator.js";
import { AppError } from "../middleware/errorHandler.js";
import useragent from "useragent";
import crypto from "crypto";

const IP_SALT = process.env.IP_SALT || "url_shortener_secret_salt_123";

function hashIp(ip) {
  if (!ip) return null;
  return crypto.createHash("sha256").update(ip + IP_SALT).digest("hex");
}

function parseUserAgent(uaString) {
  if (!uaString) return { browser: "Unknown", os: "Unknown", device: "Unknown" };
  const agent = useragent.parse(uaString);
  
  let device = "Desktop";
  const deviceFamily = agent.device.family ? agent.device.family.toLowerCase() : "other";
  
  if (deviceFamily && deviceFamily !== "other" && deviceFamily !== "generic") {
    device = agent.device.family;
  } else if (/mobile|android|iphone|ipad|phone/i.test(uaString)) {
    device = "Mobile/Tablet";
  }

  return {
    browser: agent.family || "Unknown",
    os: agent.os.family || "Unknown",
    device: device,
  };
}

export const logClickAnalytics = async (urlId, shortCode, clientIp, referer, userAgentString) => {
  try {
    const { browser, os, device } = parseUserAgent(userAgentString);
    const ipHash = hashIp(clientIp);
    
    let parsedReferer = "Direct";
    if (referer) {
      try {
        parsedReferer = new URL(referer).hostname;
      } catch (e) {
        parsedReferer = referer.substring(0, 100);
      }
    }

    await ClickAnalytics.create({
      urlId,
      shortCode,
      referer: parsedReferer,
      userAgent: userAgentString || "Unknown",
      browser,
      os,
      device,
      ipHash,
    });

    await Url.findByIdAndUpdate(urlId, {
      $inc: { hitCount: 1 },
      $set: { lastAccessedAt: new Date() },
    });
  } catch (error) {
    console.error("Failed to log click analytics in background:", error);
  }
};

export function hashPassword(password) {
  if (!password) return null;
  return crypto.createHash("sha256").update(password + IP_SALT).digest("hex");
}

export const createShortUrlService = async (originalUrl, customAlias = null, expirationDate = null, title = null, password = null, userId = null) => {
  // Premium feature authorization check
  if (!userId && (customAlias || expirationDate || password || title)) {
    throw new AppError("Advanced features (title, alias, expiration, and password locks) are premium features. Please sign in to unlock them.", 403);
  }

  const sanitizedUrl = sanitizeUrl(originalUrl);
  
  if (!isValidUrl(sanitizedUrl)) {
    throw new AppError("Invalid or unsafe URL provided", 400);
  }

  let shortCode;

  if (customAlias) {
    const aliasRegex = /^[a-zA-Z0-9-_]{3,30}$/;
    if (!aliasRegex.test(customAlias)) {
      throw new AppError("Custom alias must be 3-30 characters long and contain only letters, numbers, hyphens, and underscores.", 400);
    }
    
    const existing = await Url.findOne({ shortUrl: customAlias });
    if (existing) {
      throw new AppError("Custom alias is already in use.", 409);
    }
    shortCode = customAlias;
  } else {
    let attempts = 0;
    const maxAttempts = 5;
    while (attempts < maxAttempts) {
      const candidate = generateShortCode();
      const existing = await Url.findOne({ shortUrl: candidate });
      if (!existing) {
        shortCode = candidate;
        break;
      }
      attempts++;
    }

    if (!shortCode) {
      throw new AppError("Failed to generate a unique short URL code. Please try again.", 500);
    }
  }

  let parsedExpiration = null;
  if (expirationDate) {
    parsedExpiration = new Date(expirationDate);
    if (isNaN(parsedExpiration.getTime())) {
      throw new AppError("Invalid expiration date format.", 400);
    }
    if (parsedExpiration <= new Date()) {
      throw new AppError("Expiration date must be in the future.", 400);
    }
  }

  const hashedPassword = password ? hashPassword(password) : null;

  const url = await Url.create({
    originalUrl: sanitizedUrl,
    shortUrl: shortCode,
    expirationDate: parsedExpiration,
    title: title || null,
    password: hashedPassword,
    userId: userId || null,
  });

  return url;
};

export const getOriginalUrlService = async (shortCode, clientIp = null, referer = null, userAgentString = null) => {
  if (!shortCode) {
    throw new AppError("Short code is required", 400);
  }

  const cached = redirectCache.get(shortCode);
  if (cached) {
    if (cached.expirationDate && new Date(cached.expirationDate) < new Date()) {
      redirectCache.delete(shortCode);
      throw new AppError("Short URL has expired", 410);
    }
    logClickAnalytics(cached.id, shortCode, clientIp, referer, userAgentString);
    return cached.originalUrl;
  }

  const url = await Url.findOne({ shortUrl: shortCode, isActive: true });
  if (!url) {
    throw new AppError("Short URL not found or inactive", 404);
  }

  if (url.expirationDate && new Date(url.expirationDate) < new Date()) {
    throw new AppError("Short URL has expired", 410);
  }

  redirectCache.set(shortCode, {
    id: url._id,
    originalUrl: url.originalUrl,
    expirationDate: url.expirationDate,
  });

  logClickAnalytics(url._id, shortCode, clientIp, referer, userAgentString);

  return url.originalUrl;
};

export const updateUrlService = async (shortCode, updateData, userId = null) => {
  const { originalUrl, expirationDate, isActive, title, password } = updateData;
  
  const url = await Url.findOne({ shortUrl: shortCode });
  if (!url) {
    throw new AppError("Short URL not found", 404);
  }

  // Ownership verification: If the URL has an owner, verify the current user is that owner
  if (url.userId && String(url.userId) !== String(userId)) {
    throw new AppError("You are not authorized to update this link.", 403);
  }

  // Premium features authorization check for updates
  if (!userId && (expirationDate !== undefined || title !== undefined || password !== undefined)) {
    throw new AppError("Advanced options are premium features. Please sign in to unlock them.", 403);
  }

  // Auto-adopt link if updated by a logged-in user and currently anonymous
  if (userId && !url.userId) {
    url.userId = userId;
  }

  if (originalUrl !== undefined) {
    const sanitizedUrl = sanitizeUrl(originalUrl);
    if (!isValidUrl(sanitizedUrl)) {
      throw new AppError("Invalid or unsafe URL provided", 400);
    }
    url.originalUrl = sanitizedUrl;
  }

  if (expirationDate !== undefined) {
    if (expirationDate === null) {
      url.expirationDate = null;
    } else {
      const parsedExpiration = new Date(expirationDate);
      if (isNaN(parsedExpiration.getTime())) {
        throw new AppError("Invalid expiration date format.", 400);
      }
      if (parsedExpiration <= new Date()) {
        throw new AppError("Expiration date must be in the future.", 400);
      }
      url.expirationDate = parsedExpiration;
    }
  }

  if (isActive !== undefined) {
    url.isActive = isActive;
  }

  if (title !== undefined) {
    url.title = title || null;
  }

  if (password !== undefined) {
    url.password = password ? hashPassword(password) : null;
  }

  await url.save();

  redirectCache.delete(shortCode);

  return url;
};

export const deleteUrlService = async (shortCode, userId = null) => {
  const url = await Url.findOne({ shortUrl: shortCode });
  if (!url) {
    throw new AppError("Short URL not found", 404);
  }

  // Ownership verification: If the URL has an owner, verify the current user is that owner
  if (url.userId && String(url.userId) !== String(userId)) {
    throw new AppError("You are not authorized to delete this link.", 403);
  }

  await Url.deleteOne({ shortUrl: shortCode });
  
  redirectCache.delete(shortCode);
  
  ClickAnalytics.deleteMany({ shortCode }).catch((err) => {
    console.error(`Failed to clean up analytics for ${shortCode}:`, err);
  });

  return url;
};

export const getAnalyticsService = async (shortCode) => {
  const url = await Url.findOne({ shortUrl: shortCode });
  if (!url) {
    throw new AppError("Short URL not found", 404);
  }

  const browserStats = await ClickAnalytics.aggregate([
    { $match: { shortCode } },
    { $group: { _id: "$browser", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  const osStats = await ClickAnalytics.aggregate([
    { $match: { shortCode } },
    { $group: { _id: "$os", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  const refererStats = await ClickAnalytics.aggregate([
    { $match: { shortCode } },
    { $group: { _id: "$referer", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  const deviceStats = await ClickAnalytics.aggregate([
    { $match: { shortCode } },
    { $group: { _id: "$device", count: { $sum: 1 } } },
    { $sort: { count: -1 } },
  ]);

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  
  const dailyClicks = await ClickAnalytics.aggregate([
    {
      $match: {
        shortCode,
        clickedAt: { $gte: thirtyDaysAgo },
      },
    },
    {
      $group: {
        _id: { $dateToString: { format: "%Y-%m-%d", date: "$clickedAt" } },
        clicks: { $sum: 1 },
      },
    },
    { $sort: { _id: 1 } },
  ]);

  return {
    urlInfo: {
      id: url._id,
      title: url.title,
      originalUrl: url.originalUrl,
      shortCode: url.shortUrl,
      hitCount: url.hitCount,
      isActive: url.isActive,
      expirationDate: url.expirationDate,
      hasPassword: !!url.password,
      createdAt: url.createdAt,
      lastAccessedAt: url.lastAccessedAt,
    },
    analytics: {
      totalClicks: url.hitCount,
      browsers: browserStats.map((s) => ({ browser: s._id, count: s.count })),
      operatingSystems: osStats.map((s) => ({ os: s._id, count: s.count })),
      referrers: refererStats.map((s) => ({ referer: s._id, count: s.count })),
      devices: deviceStats.map((s) => ({ device: s._id, count: s.count })),
      dailyClicks: dailyClicks.map((s) => ({ date: s._id, clicks: s.clicks })),
    },
  };
};

export const getBatchUrlsService = async (shortCodes, userId = null) => {
  const urls = await Url.find({ shortUrl: { $in: shortCodes } });
  
  if (userId) {
    // Proactively adopt any anonymous links in this batch
    for (const url of urls) {
      if (!url.userId) {
        url.userId = userId;
        await url.save();
      }
    }
  }

  return urls.map((url) => ({
    id: url._id,
    title: url.title,
    originalUrl: url.originalUrl,
    shortCode: url.shortUrl,
    shortUrl: generateShortUrl(url.shortUrl),
    isActive: url.isActive,
    hitCount: url.hitCount,
    expirationDate: url.expirationDate,
    hasPassword: !!url.password,
    createdAt: url.createdAt,
    lastAccessedAt: url.lastAccessedAt,
  }));
};

export const verifyPasswordService = async (shortCode, enteredPassword, clientIp, referer, userAgentString) => {
  const url = await Url.findOne({ shortUrl: shortCode, isActive: true });
  if (!url) {
    throw new AppError("Short URL not found or is inactive", 404);
  }
  if (url.expirationDate && new Date(url.expirationDate) < new Date()) {
    throw new AppError("Short URL has expired", 410);
  }
  if (!url.password) {
    // If not password-protected, allow immediately
    logClickAnalytics(url._id, shortCode, clientIp, referer, userAgentString);
    return url.originalUrl;
  }
  const hashed = hashPassword(enteredPassword);
  if (url.password !== hashed) {
    throw new AppError("Incorrect password.", 401);
  }
  logClickAnalytics(url._id, shortCode, clientIp, referer, userAgentString);
  return url.originalUrl;
};

export const getMyLinksService = async (userId) => {
  const urls = await Url.find({ userId }).sort({ createdAt: -1 });
  return urls.map((url) => ({
    id: url._id,
    title: url.title,
    originalUrl: url.originalUrl,
    shortCode: url.shortUrl,
    shortUrl: generateShortUrl(url.shortUrl),
    isActive: url.isActive,
    hitCount: url.hitCount,
    expirationDate: url.expirationDate,
    hasPassword: !!url.password,
    createdAt: url.createdAt,
    lastAccessedAt: url.lastAccessedAt,
  }));
};
