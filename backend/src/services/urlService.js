import { Url } from "../models/urlModel.js";
import { ClickAnalytics } from "../models/analyticsModel.js";
import { Collection } from "../models/collectionModel.js";
import { generateShortCode, generateShortUrl } from "../utils/generateShortCode.js";
import { redirectCache } from "./cacheService.js";
import {
  isValidUrl,
  sanitizeUrl,
  validateCustomAlias,
  sanitizeTags,
  appendUtmParams,
} from "../utils/urlValidator.js";
import { hashPassword, verifyPassword, hashIp } from "../utils/crypto.js";
import { MAX_BULK_URLS, RESERVED_WORDS } from "../utils/constants.js";
import { config } from "../config/env.js";
import { AppError } from "../middleware/errorHandler.js";
import useragent from "useragent";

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
    device,
  };
}

export function formatUrlResponse(url) {
  return {
    id: url._id,
    title: url.title || null,
    notes: url.notes || null,
    tags: Array.isArray(url.tags) ? url.tags : [],
    originalUrl: url.originalUrl,
    shortCode: url.shortUrl,
    shortUrl: generateShortUrl(url.shortUrl),
    isActive: url.isActive,
    redirectType: url.redirectType || 302,
    hitCount: url.hitCount || 0,
    maxClicks: url.maxClicks || null,
    utm: url.utm || null,
    expirationDate: url.expirationDate || null,
    hasPassword: Boolean(url.password),
    createdAt: url.createdAt,
    updatedAt: url.updatedAt,
    lastAccessedAt: url.lastAccessedAt || null,
  };
}

export const logClickAnalytics = async (
  urlId,
  shortCode,
  clientIp,
  referer,
  userAgentString
) => {
  try {
    const { browser, os, device } = parseUserAgent(userAgentString);
    const ipHash = hashIp(clientIp);

    let parsedReferer = "Direct";
    if (referer) {
      try {
        parsedReferer = new URL(referer).hostname;
      } catch {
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

    const updated = await Url.findByIdAndUpdate(
      urlId,
      {
        $inc: { hitCount: 1 },
        $set: { lastAccessedAt: new Date() },
      },
      { new: true }
    );

    if (updated && updated.maxClicks && updated.hitCount >= updated.maxClicks) {
      // Invalidate cache so the next request sees the limit reached immediately
      redirectCache.delete(shortCode);
    }
  } catch (error) {
    console.error("Failed to log click analytics in background:", error);
  }
};

function parseMaxClicks(value) {
  if (value === undefined) return undefined;
  if (value === null || value === "") return null;
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 10000000) {
    throw new AppError("Click limit must be a positive whole number.", 400);
  }
  return num;
}

function parseRedirectType(value) {
  if (value === undefined || value === null || value === "") return 302;
  const num = Number(value);
  if (num !== 301 && num !== 302) {
    throw new AppError("Redirect type must be 301 (permanent) or 302 (temporary).", 400);
  }
  return num;
}

function parseUtm(utm) {
  if (!utm || typeof utm !== "object") return null;
  const cleaned = {
    source: typeof utm.source === "string" && utm.source.trim() ? utm.source.trim().slice(0, 100) : null,
    medium: typeof utm.medium === "string" && utm.medium.trim() ? utm.medium.trim().slice(0, 100) : null,
    campaign: typeof utm.campaign === "string" && utm.campaign.trim() ? utm.campaign.trim().slice(0, 100) : null,
    term: typeof utm.term === "string" && utm.term.trim() ? utm.term.trim().slice(0, 100) : null,
    content: typeof utm.content === "string" && utm.content.trim() ? utm.content.trim().slice(0, 100) : null,
  };
  const hasAny = Object.values(cleaned).some(Boolean);
  return hasAny ? cleaned : null;
}

async function generateUniqueShortCode() {
  const baseLength = config.SHORT_CODE_LENGTH || 4;
  // Start as short as possible (e.g. 4 chars = 14.7M codes) and expand automatically on collisions
  for (let len = baseLength; len <= Math.max(baseLength + 4, 8); len++) {
    for (let attempt = 0; attempt < 4; attempt++) {
      const candidate = generateShortCode(len);
      if (RESERVED_WORDS.has(candidate.toLowerCase())) continue;
      const existing = await Url.findOne({ shortUrl: candidate }).select("_id").lean();
      if (!existing) {
        return candidate;
      }
    }
  }
  throw new AppError("Failed to generate a unique short URL code. Please try again.", 500);
}

export const checkAliasAvailabilityService = async (alias, excludeShortCode = null) => {
  const validation = validateCustomAlias(alias);
  if (!validation.valid) {
    return {
      alias: (alias || "").trim(),
      available: false,
      reason: validation.message,
    };
  }

  const query = { shortUrl: validation.value };
  if (excludeShortCode) {
    query.shortUrl = { $eq: validation.value, $ne: excludeShortCode };
  }
  const existing = await Url.findOne(query).select("_id").lean();
  if (existing) {
    return {
      alias: validation.value,
      available: false,
      reason: "This custom alias is already taken.",
    };
  }

  return {
    alias: validation.value,
    available: true,
    reason: "Alias is available!",
  };
};

export const createShortUrlService = async ({
  originalUrl,
  customAlias = null,
  expirationDate = null,
  title = null,
  notes = null,
  tags = [],
  maxClicks = null,
  redirectType = 302,
  utm = null,
  password = null,
  userId = null,
}) => {
  const hasAdvanced =
    Boolean(customAlias) ||
    Boolean(expirationDate) ||
    Boolean(password) ||
    Boolean(title) ||
    Boolean(notes) ||
    (Array.isArray(tags) && tags.length > 0) ||
    Boolean(maxClicks) ||
    Number(redirectType) === 301 ||
    (utm && Object.values(utm).some(Boolean));

  if (!userId && hasAdvanced) {
    throw new AppError(
      "Advanced features (title, alias, tags, UTM, click limits, expiration, and password locks) require signing in.",
      403
    );
  }

  let sanitizedUrl = sanitizeUrl(originalUrl);
  if (!isValidUrl(sanitizedUrl)) {
    throw new AppError("Invalid or unsafe URL provided.", 400);
  }

  const cleanedUtm = parseUtm(utm);
  if (cleanedUtm) {
    sanitizedUrl = appendUtmParams(sanitizedUrl, cleanedUtm);
  }

  let shortCode;
  if (customAlias && customAlias.trim()) {
    const validation = validateCustomAlias(customAlias);
    if (!validation.valid) {
      throw new AppError(validation.message, 400);
    }

    const existing = await Url.findOne({ shortUrl: validation.value }).select("_id").lean();
    if (existing) {
      throw new AppError("Custom alias is already in use.", 409);
    }
    shortCode = validation.value;
  } else {
    shortCode = await generateUniqueShortCode();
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

  const parsedMaxClicks = parseMaxClicks(maxClicks);
  const parsedRedirectType = parseRedirectType(redirectType);
  const cleanedTags = sanitizeTags(tags);
  const hashedPassword = password ? hashPassword(password) : null;

  const url = await Url.create({
    originalUrl: sanitizedUrl,
    shortUrl: shortCode,
    expirationDate: parsedExpiration,
    title: title?.trim() || null,
    notes: notes?.trim()?.slice(0, 500) || null,
    tags: cleanedTags,
    maxClicks: parsedMaxClicks ?? null,
    redirectType: parsedRedirectType,
    utm: cleanedUtm || undefined,
    password: hashedPassword,
    userId: userId || null,
  });

  return url;
};

export const bulkShortenUrlsService = async (items, userId) => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new AppError("Please provide at least one URL to shorten.", 400);
  }
  if (items.length > MAX_BULK_URLS) {
    throw new AppError(`You can shorten up to ${MAX_BULK_URLS} URLs at once.`, 400);
  }

  const results = [];
  for (let i = 0; i < items.length; i++) {
    const entry = items[i] || {};
    try {
      const url = await createShortUrlService({
        originalUrl: entry.originalUrl,
        customAlias: entry.customAlias || null,
        title: entry.title || null,
        tags: entry.tags || [],
        expirationDate: entry.expirationDate || null,
        maxClicks: entry.maxClicks || null,
        redirectType: entry.redirectType || 302,
        utm: entry.utm || null,
        userId,
      });
      results.push({
        index: i,
        success: true,
        input: entry.originalUrl,
        data: formatUrlResponse(url),
      });
    } catch (err) {
      results.push({
        index: i,
        success: false,
        input: entry.originalUrl || "",
        error: err.message || "Failed to shorten URL.",
      });
    }
  }

  return results;
};

export const getOriginalUrlService = async (
  shortCode,
  clientIp = null,
  referer = null,
  userAgentString = null
) => {
  if (!shortCode) {
    throw new AppError("Short code is required", 400);
  }

  const cached = redirectCache.get(shortCode);
  if (cached && !cached.maxClicks) {
    if (cached.expirationDate && new Date(cached.expirationDate) < new Date()) {
      redirectCache.delete(shortCode);
      throw new AppError("Short URL has expired", 410);
    }
    logClickAnalytics(cached.id, shortCode, clientIp, referer, userAgentString);
    return {
      originalUrl: cached.originalUrl,
      redirectType: cached.redirectType || 302,
    };
  }

  const url = await Url.findOne({ shortUrl: shortCode, isActive: true });
  if (!url) {
    throw new AppError("Short URL not found or inactive", 404);
  }

  if (url.expirationDate && new Date(url.expirationDate) < new Date()) {
    throw new AppError("Short URL has expired", 410);
  }

  if (url.maxClicks && url.hitCount >= url.maxClicks) {
    throw new AppError("Short URL has reached its click limit", 410);
  }

  if (!url.maxClicks && !url.password) {
    redirectCache.set(shortCode, {
      id: url._id,
      originalUrl: url.originalUrl,
      expirationDate: url.expirationDate,
      redirectType: url.redirectType || 302,
      maxClicks: url.maxClicks,
    });
  }

  logClickAnalytics(url._id, shortCode, clientIp, referer, userAgentString);

  return {
    originalUrl: url.originalUrl,
    redirectType: url.redirectType || 302,
  };
};

export const getPreviewUrlService = async (shortCode) => {
  const url = await Url.findOne({ shortUrl: shortCode }).lean();
  if (!url) {
    throw new AppError("Short URL not found.", 404);
  }

  const isExpired = Boolean(url.expirationDate && new Date(url.expirationDate) < new Date());
  const isLimitReached = Boolean(url.maxClicks && url.hitCount >= url.maxClicks);

  let destinationDomain = "";
  let isHttps = false;
  try {
    const parsed = new URL(url.originalUrl);
    destinationDomain = parsed.hostname;
    isHttps = parsed.protocol === "https:";
  } catch {
    destinationDomain = "";
  }

  return {
    shortCode: url.shortUrl,
    shortUrl: generateShortUrl(url.shortUrl),
    title: url.title || null,
    notes: url.notes || null,
    tags: url.tags || [],
    isActive: url.isActive,
    isExpired,
    isLimitReached,
    hasPassword: Boolean(url.password),
    redirectType: url.redirectType || 302,
    expirationDate: url.expirationDate || null,
    hitCount: url.hitCount || 0,
    maxClicks: url.maxClicks || null,
    createdAt: url.createdAt,
    // Hide exact destination URL if password protected
    originalUrl: url.password ? null : url.originalUrl,
    destinationDomain: url.password ? null : destinationDomain,
    isHttps: url.password ? null : isHttps,
  };
};

export const updateUrlService = async (shortCode, updateData, userId = null) => {
  const {
    originalUrl,
    newAlias,
    expirationDate,
    isActive,
    title,
    notes,
    tags,
    maxClicks,
    redirectType,
    password,
  } = updateData;

  const url = await Url.findOne({ shortUrl: shortCode });
  if (!url) {
    throw new AppError("Short URL not found", 404);
  }

  if (url.userId && String(url.userId) !== String(userId)) {
    throw new AppError("You are not authorized to update this link.", 403);
  }

  const tryingAdvanced =
    newAlias !== undefined ||
    expirationDate !== undefined ||
    title !== undefined ||
    notes !== undefined ||
    tags !== undefined ||
    maxClicks !== undefined ||
    redirectType !== undefined ||
    password !== undefined;

  if (!userId && tryingAdvanced) {
    throw new AppError(
      "Advanced options require signing in. Please sign in to unlock them.",
      403
    );
  }

  if (userId && !url.userId) {
    url.userId = userId;
  }

  let oldShortCode = url.shortUrl;
  if (newAlias !== undefined && newAlias !== null && newAlias.trim() !== url.shortUrl) {
    const validation = validateCustomAlias(newAlias);
    if (!validation.valid) {
      throw new AppError(validation.message, 400);
    }
    const existing = await Url.findOne({ shortUrl: validation.value }).select("_id").lean();
    if (existing) {
      throw new AppError("That custom alias is already in use.", 409);
    }
    url.shortUrl = validation.value;
    // Update ClickAnalytics records referencing the old shortCode in background
    ClickAnalytics.updateMany({ urlId: url._id }, { $set: { shortCode: validation.value } }).catch(
      (err) => console.error("Failed to rename analytics shortCode:", err)
    );
  }

  if (originalUrl !== undefined) {
    const sanitizedUrl = sanitizeUrl(originalUrl);
    if (!isValidUrl(sanitizedUrl)) {
      throw new AppError("Invalid or unsafe URL provided", 400);
    }
    url.originalUrl = sanitizedUrl;
  }

  if (expirationDate !== undefined) {
    if (expirationDate === null || expirationDate === "") {
      url.expirationDate = null;
    } else {
      const parsedExpiration = new Date(expirationDate);
      if (isNaN(parsedExpiration.getTime())) {
        throw new AppError("Invalid expiration date format.", 400);
      }
      const isUnchanged =
        url.expirationDate &&
        Math.abs(parsedExpiration.getTime() - new Date(url.expirationDate).getTime()) < 60000;
      if (!isUnchanged && parsedExpiration <= new Date()) {
        throw new AppError("Expiration date must be in the future.", 400);
      }
      url.expirationDate = parsedExpiration;
    }
  }

  if (isActive !== undefined) {
    url.isActive = Boolean(isActive);
  }

  if (title !== undefined) {
    url.title = typeof title === "string" && title.trim() ? title.trim() : null;
  }

  if (notes !== undefined) {
    url.notes = typeof notes === "string" && notes.trim() ? notes.trim().slice(0, 500) : null;
  }

  if (tags !== undefined) {
    url.tags = sanitizeTags(tags);
  }

  if (maxClicks !== undefined) {
    url.maxClicks = parseMaxClicks(maxClicks);
  }

  if (redirectType !== undefined) {
    url.redirectType = parseRedirectType(redirectType);
  }

  if (password !== undefined) {
    url.password = password ? hashPassword(password) : null;
  }

  await url.save();

  redirectCache.delete(oldShortCode);
  redirectCache.delete(url.shortUrl);

  return url;
};

export const deleteUrlService = async (shortCode, userId = null) => {
  const url = await Url.findOne({ shortUrl: shortCode });
  if (!url) {
    throw new AppError("Short URL not found", 404);
  }

  if (url.userId && String(url.userId) !== String(userId)) {
    throw new AppError("You are not authorized to delete this link.", 403);
  }

  await Url.deleteOne({ shortUrl: shortCode });

  redirectCache.delete(shortCode);

  ClickAnalytics.deleteMany({ shortCode }).catch((err) => {
    console.error(`Failed to clean up analytics for ${shortCode}:`, err);
  });

  Collection.updateMany({ links: url._id }, { $pull: { links: url._id } }).catch((err) => {
    console.error(`Failed to detach link ${shortCode} from collections:`, err);
  });

  return url;
};

export const getAnalyticsService = async (shortCode, userId = null) => {
  const url = await Url.findOne({ shortUrl: shortCode });
  if (!url) {
    throw new AppError("Short URL not found", 404);
  }

  if (url.userId && String(url.userId) !== String(userId)) {
    throw new AppError("You are not authorized to view analytics for this link.", 403);
  }

  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  const [
    browserStats,
    osStats,
    refererStats,
    deviceStats,
    dailyClicks,
    uniqueIps,
    clicksLast7Days,
    recentClicks,
  ] = await Promise.all([
    ClickAnalytics.aggregate([
      { $match: { urlId: url._id } },
      { $group: { _id: "$browser", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    ClickAnalytics.aggregate([
      { $match: { urlId: url._id } },
      { $group: { _id: "$os", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    ClickAnalytics.aggregate([
      { $match: { urlId: url._id } },
      { $group: { _id: "$referer", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    ClickAnalytics.aggregate([
      { $match: { urlId: url._id } },
      { $group: { _id: "$device", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
    ]),
    ClickAnalytics.aggregate([
      { $match: { urlId: url._id, clickedAt: { $gte: thirtyDaysAgo } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m-%d", date: "$clickedAt" } },
          clicks: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ]),
    ClickAnalytics.distinct("ipHash", { urlId: url._id, ipHash: { $ne: null } }),
    ClickAnalytics.countDocuments({ urlId: url._id, clickedAt: { $gte: sevenDaysAgo } }),
    ClickAnalytics.find({ urlId: url._id })
      .sort({ clickedAt: -1 })
      .limit(10)
      .select("referer browser os device clickedAt -_id")
      .lean(),
  ]);

  return {
    urlInfo: formatUrlResponse(url),
    analytics: {
      totalClicks: url.hitCount,
      uniqueVisitors: uniqueIps.length,
      clicksLast7Days,
      browsers: browserStats.map((s) => ({ browser: s._id, count: s.count })),
      operatingSystems: osStats.map((s) => ({ os: s._id, count: s.count })),
      referrers: refererStats.map((s) => ({ referer: s._id, count: s.count })),
      devices: deviceStats.map((s) => ({ device: s._id, count: s.count })),
      dailyClicks: dailyClicks.map((s) => ({ date: s._id, clicks: s.clicks })),
      recentClicks,
    },
  };
};

export const getOverviewStatsService = async (userId) => {
  const urls = await Url.find({ userId }).lean();
  const urlIds = urls.map((u) => u._id);

  const now = new Date();
  const sevenDaysAgo = new Date();
  sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

  let activeLinks = 0;
  let expiredLinks = 0;
  let protectedLinks = 0;
  let totalClicks = 0;
  let topLink = null;
  const tagCounts = {};

  for (const url of urls) {
    totalClicks += url.hitCount || 0;
    const isExpired =
      (url.expirationDate && new Date(url.expirationDate) < now) ||
      (url.maxClicks && url.hitCount >= url.maxClicks);
    if (isExpired) {
      expiredLinks++;
    } else if (url.isActive) {
      activeLinks++;
    }
    if (url.password) protectedLinks++;
    if (!topLink || (url.hitCount || 0) > (topLink.hitCount || 0)) {
      topLink = url;
    }
    for (const tag of url.tags || []) {
      tagCounts[tag] = (tagCounts[tag] || 0) + 1;
    }
  }

  const clicksLast7Days =
    urlIds.length > 0
      ? await ClickAnalytics.countDocuments({
          urlId: { $in: urlIds },
          clickedAt: { $gte: sevenDaysAgo },
        })
      : 0;

  return {
    totalLinks: urls.length,
    activeLinks,
    expiredLinks,
    protectedLinks,
    totalClicks,
    clicksLast7Days,
    topLink: topLink ? formatUrlResponse(topLink) : null,
    tags: Object.entries(tagCounts)
      .map(([tag, count]) => ({ tag, count }))
      .sort((a, b) => b.count - a.count),
  };
};

export const getBatchUrlsService = async (shortCodes, userId = null) => {
  const urls = await Url.find({ shortUrl: { $in: shortCodes } });

  if (userId) {
    for (const url of urls) {
      if (!url.userId) {
        url.userId = userId;
        await url.save();
      }
    }
  }

  return urls.map(formatUrlResponse);
};

export const verifyPasswordService = async (
  shortCode,
  enteredPassword,
  clientIp,
  referer,
  userAgentString
) => {
  const url = await Url.findOne({ shortUrl: shortCode, isActive: true });
  if (!url) {
    throw new AppError("Short URL not found or is inactive", 404);
  }
  if (url.expirationDate && new Date(url.expirationDate) < new Date()) {
    throw new AppError("Short URL has expired", 410);
  }
  if (url.maxClicks && url.hitCount >= url.maxClicks) {
    throw new AppError("Short URL has reached its click limit", 410);
  }
  if (!url.password) {
    logClickAnalytics(url._id, shortCode, clientIp, referer, userAgentString);
    return url.originalUrl;
  }

  const isValid = verifyPassword(enteredPassword, url.password);
  if (!isValid) {
    throw new AppError("Incorrect password.", 401);
  }

  // Transparently upgrade legacy SHA-256 link password hash
  if (!url.password.startsWith("scrypt$")) {
    url.password = hashPassword(enteredPassword);
    await url.save();
  }

  logClickAnalytics(url._id, shortCode, clientIp, referer, userAgentString);
  return url.originalUrl;
};

export const getMyLinksService = async (userId, filters = {}) => {
  const query = { userId };

  if (filters.tag) {
    query.tags = filters.tag.toLowerCase();
  }

  if (filters.search) {
    const escaped = filters.search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(escaped, "i");
    query.$or = [
      { title: regex },
      { shortUrl: regex },
      { originalUrl: regex },
      { tags: regex },
    ];
  }

  let sortOption = { createdAt: -1 };
  if (filters.sort === "oldest") sortOption = { createdAt: 1 };
  if (filters.sort === "clicks") sortOption = { hitCount: -1, createdAt: -1 };
  if (filters.sort === "title") sortOption = { title: 1, createdAt: -1 };

  const urls = await Url.find(query).sort(sortOption);
  return urls.map(formatUrlResponse);
};
