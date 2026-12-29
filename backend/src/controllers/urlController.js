import {
  createShortUrlService,
  bulkShortenUrlsService,
  checkAliasAvailabilityService,
  getOriginalUrlService,
  getPreviewUrlService,
  updateUrlService,
  deleteUrlService,
  getAnalyticsService,
  getOverviewStatsService,
  getBatchUrlsService,
  verifyPasswordService,
  getMyLinksService,
  formatUrlResponse,
} from "../services/urlService.js";
import { Url } from "../models/urlModel.js";
import { RESERVED_WORDS } from "../utils/constants.js";
import { extractClientIp } from "../utils/urlValidator.js";
import { config } from "../config/env.js";

export const createShortUrl = async (req, res, next) => {
  try {
    const {
      originalUrl,
      customAlias,
      expirationDate,
      title,
      notes,
      tags,
      maxClicks,
      redirectType,
      utm,
      password,
    } = req.body;

    if (!originalUrl) {
      return res.status(400).json({
        success: false,
        message: "Original URL is required.",
      });
    }

    const userId = req.user?.id || null;
    const url = await createShortUrlService({
      originalUrl,
      customAlias,
      expirationDate,
      title,
      notes,
      tags,
      maxClicks,
      redirectType,
      utm,
      password,
      userId,
    });

    return res.status(201).json({
      success: true,
      message: "Short URL created successfully.",
      data: formatUrlResponse(url),
    });
  } catch (error) {
    next(error);
  }
};

export const bulkShortenUrls = async (req, res, next) => {
  try {
    const { urls } = req.body;
    const results = await bulkShortenUrlsService(urls, req.user.id);
    const successCount = results.filter((r) => r.success).length;

    return res.status(201).json({
      success: true,
      message: `Shortened ${successCount} of ${results.length} URLs.`,
      data: results,
    });
  } catch (error) {
    next(error);
  }
};

export const checkAliasAvailability = async (req, res, next) => {
  try {
    const { alias } = req.params;
    const { exclude } = req.query;
    const result = await checkAliasAvailabilityService(alias, exclude || null);
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const redirectToOriginal = async (req, res, next) => {
  try {
    const { shortCode } = req.params;

    if (RESERVED_WORDS.has(shortCode.toLowerCase())) {
      return next();
    }

    const url = await Url.findOne({ shortUrl: shortCode }).lean();
    const frontEndUrl = config.FRONTEND_URL;

    if (!url || !url.isActive) {
      return res.redirect(302, `${frontEndUrl}/inactive?code=${encodeURIComponent(shortCode)}`);
    }

    if (url.expirationDate && new Date(url.expirationDate) < new Date()) {
      return res.redirect(
        302,
        `${frontEndUrl}/inactive?code=${encodeURIComponent(shortCode)}&expired=true`
      );
    }

    if (url.maxClicks && url.hitCount >= url.maxClicks) {
      return res.redirect(
        302,
        `${frontEndUrl}/inactive?code=${encodeURIComponent(shortCode)}&limit=true`
      );
    }

    if (url.password) {
      return res.redirect(302, `${frontEndUrl}/p/${encodeURIComponent(shortCode)}`);
    }

    const clientIp = extractClientIp(req);
    const referer = req.headers["referer"] || req.headers["referrer"];
    const userAgentString = req.headers["user-agent"];

    const { originalUrl, redirectType } = await getOriginalUrlService(
      shortCode,
      clientIp,
      referer,
      userAgentString
    );

    return res.redirect(redirectType || 302, originalUrl);
  } catch (error) {
    next(error);
  }
};

export const previewShortUrl = async (req, res, next) => {
  try {
    const { shortCode } = req.params;
    const data = await getPreviewUrlService(shortCode);
    return res.status(200).json({
      success: true,
      data,
    });
  } catch (error) {
    next(error);
  }
};

export const getOriginalUrlJson = async (req, res, next) => {
  try {
    const { shortCode } = req.params;

    const url = await Url.findOne({ shortUrl: shortCode, isActive: true }).lean();
    if (!url) {
      return res.status(404).json({ success: false, message: "Short URL not found or inactive." });
    }
    if (url.expirationDate && new Date(url.expirationDate) < new Date()) {
      return res.status(410).json({ success: false, message: "Short URL has expired." });
    }
    if (url.maxClicks && url.hitCount >= url.maxClicks) {
      return res.status(410).json({ success: false, message: "Short URL has reached its click limit." });
    }
    if (url.password) {
      return res
        .status(403)
        .json({ success: false, message: "Password protected. Use verification API." });
    }

    const clientIp = extractClientIp(req);
    const referer = req.headers["referer"] || req.headers["referrer"];
    const userAgentString = req.headers["user-agent"];

    const { originalUrl, redirectType } = await getOriginalUrlService(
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
        redirectType,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const updateShortUrl = async (req, res, next) => {
  try {
    const { shortCode } = req.params;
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
    } = req.body;
    const userId = req.user?.id || null;

    const url = await updateUrlService(
      shortCode,
      {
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
      },
      userId
    );

    return res.status(200).json({
      success: true,
      message: "Short URL updated successfully.",
      data: formatUrlResponse(url),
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
    const userId = req.user?.id || null;

    const analyticsData = await getAnalyticsService(shortCode, userId);

    return res.status(200).json({
      success: true,
      data: analyticsData,
    });
  } catch (error) {
    next(error);
  }
};

export const getOverviewStats = async (req, res, next) => {
  try {
    const stats = await getOverviewStatsService(req.user.id);
    return res.status(200).json({
      success: true,
      data: stats,
    });
  } catch (error) {
    next(error);
  }
};

export const verifyShortUrlPassword = async (req, res, next) => {
  try {
    const { shortCode } = req.params;
    const { password } = req.body;

    const clientIp = extractClientIp(req);
    const referer = req.headers["referer"] || req.headers["referrer"];
    const userAgentString = req.headers["user-agent"];

    const originalUrl = await verifyPasswordService(
      shortCode,
      password,
      clientIp,
      referer,
      userAgentString
    );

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
    const { search, tag, sort } = req.query;
    const urls = await getMyLinksService(req.user.id, { search, tag, sort });
    return res.status(200).json({
      success: true,
      data: urls,
    });
  } catch (error) {
    next(error);
  }
};
