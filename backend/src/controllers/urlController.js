import {
  createShortUrlService,
  getOriginalUrlService,
  updateUrlService,
  deleteUrlService,
  getAnalyticsService,
  getBatchUrlsService,
  verifyPasswordService,
  getMyLinksService,
} from "../services/urlService.js";
import { generateShortUrl } from "../utils/generateShortCode.js";
import { Url } from "../models/urlModel.js";

export const createShortUrl = async (req, res, next) => {
  try {
    const { originalUrl, customAlias, expirationDate, title, password } = req.body;

    if (!originalUrl) {
      return res.status(400).json({
        success: false,
        message: "Original URL is required.",
      });
    }

    const userId = req.user?.id || null;
    const url = await createShortUrlService(originalUrl, customAlias, expirationDate, title, password, userId);
    const absoluteShortUrl = generateShortUrl(url.shortUrl);

    return res.status(201).json({
      success: true,
      message: "Short URL created successfully.",
      data: {
        id: url._id,
        title: url.title,
        originalUrl: url.originalUrl,
        shortCode: url.shortUrl,
        shortUrl: absoluteShortUrl,
        isActive: url.isActive,
        expirationDate: url.expirationDate,
        hasPassword: !!url.password,
        createdAt: url.createdAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

const RESERVED_WORDS = new Set(["dashboard", "analytics", "assets", "favicon.ico", "favicon.svg", "index.html", "vite.svg", "manifest.json", "inactive"]);

export const redirectToOriginal = async (req, res, next) => {
  try {
    const { shortCode } = req.params;
    
    if (RESERVED_WORDS.has(shortCode.toLowerCase())) {
      return next();
    }

    const url = await Url.findOne({ shortUrl: shortCode });
    const frontEndUrl = process.env.NODE_ENV === "production" ? "" : "http://localhost:5173";

    if (!url || !url.isActive) {
      return res.redirect(302, `${frontEndUrl}/inactive?code=${shortCode}`);
    }

    if (url.expirationDate && new Date(url.expirationDate) < new Date()) {
      return res.redirect(302, `${frontEndUrl}/inactive?code=${shortCode}&expired=true`);
    }

    if (url.password) {
      // Redirect to the frontend password prompt screen
      return res.redirect(302, `${frontEndUrl}/p/${shortCode}`);
    }
    
    const clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    const referer = req.headers["referer"] || req.headers["referrer"];
    const userAgentString = req.headers["user-agent"];

    const originalUrl = await getOriginalUrlService(
      shortCode,
      clientIp,
      referer,
      userAgentString
    );

    return res.redirect(302, originalUrl);
  } catch (error) {
    next(error);
  }
};


export const getOriginalUrlJson = async (req, res, next) => {
  try {
    const { shortCode } = req.params;
    
    const url = await Url.findOne({ shortUrl: shortCode, isActive: true });
    if (!url) {
      return res.status(404).json({ success: false, message: "Short URL not found or inactive." });
    }
    if (url.password) {
      return res.status(403).json({ success: false, message: "Password protected. Use verification API." });
    }

    const clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    const referer = req.headers["referer"] || req.headers["referrer"];
    const userAgentString = req.headers["user-agent"];

    const originalUrl = await getOriginalUrlService(
      shortCode,
      clientIp,
      referer,
      userAgentString
    );

    return res.status(200).json({
      success: true,
      data: {
        shortCode,
        originalUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateShortUrl = async (req, res, next) => {
  try {
    const { shortCode } = req.params;
    const { originalUrl, expirationDate, isActive, title, password } = req.body;
    const userId = req.user?.id || null;

    const url = await updateUrlService(shortCode, { originalUrl, expirationDate, isActive, title, password }, userId);
    const absoluteShortUrl = generateShortUrl(url.shortUrl);

    return res.status(200).json({
      success: true,
      message: "Short URL updated successfully.",
      data: {
        id: url._id,
        title: url.title,
        originalUrl: url.originalUrl,
        shortCode: url.shortUrl,
        shortUrl: absoluteShortUrl,
        isActive: url.isActive,
        expirationDate: url.expirationDate,
        hasPassword: !!url.password,
        updatedAt: url.updatedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const deleteShortUrl = async (req, res, next) => {
  try {
    const { shortCode } = req.params;
    const userId = req.user?.id || null;

    await deleteUrlService(shortCode, userId);

    return res.status(200).json({
      success: true,
      message: "Short URL mapping deleted successfully.",
    });
  } catch (error) {
    next(error);
  }
};

export const getUrlAnalytics = async (req, res, next) => {
  try {
    const { shortCode } = req.params;

    const analyticsData = await getAnalyticsService(shortCode);

    return res.status(200).json({
      success: true,
      data: analyticsData,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyShortUrlPassword = async (req, res, next) => {
  try {
    const { shortCode } = req.params;
    const { password } = req.body;

    const clientIp = req.headers["x-forwarded-for"] || req.socket.remoteAddress;
    const referer = req.headers["referer"] || req.headers["referrer"];
    const userAgentString = req.headers["user-agent"];

    const originalUrl = await verifyPasswordService(shortCode, password, clientIp, referer, userAgentString);

    return res.status(200).json({
      success: true,
      message: "Password verified successfully.",
      data: {
        originalUrl,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const getBatchUrls = async (req, res, next) => {
  try {
    const { shortCodes } = req.body;
    if (!Array.isArray(shortCodes)) {
      return res.status(400).json({
        success: false,
        message: "shortCodes must be an array.",
      });
    }

    const userId = req.user?.id || null;
    const urls = await getBatchUrlsService(shortCodes, userId);

    return res.status(200).json({
      success: true,
      data: urls,
    });
  } catch (error) {
    next(error);
  }
};

export const getMyLinks = async (req, res, next) => {
  try {
    // req.user is guaranteed by requireAuth middleware
    const urls = await getMyLinksService(req.user.id);
    return res.status(200).json({
      success: true,
      data: urls,
    });
  } catch (error) {
    next(error);
  }
};
