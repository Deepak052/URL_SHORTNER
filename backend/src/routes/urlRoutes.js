import express from "express";
import {
  createShortUrl,
  bulkShortenUrls,
  checkAliasAvailability,
  previewShortUrl,
  getOriginalUrlJson,
  updateShortUrl,
  deleteShortUrl,
  getUrlAnalytics,
  getOverviewStats,
  verifyShortUrlPassword,
  getBatchUrls,
  getMyLinks,
} from "../controllers/urlController.js";
import { apiLimiter } from "../middleware/rateLimiter.js";
import { optionalAuth, requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(apiLimiter);

router.post("/shorten", optionalAuth, createShortUrl);
router.post("/bulk-shorten", requireAuth, bulkShortenUrls);
router.get("/check-alias/:alias", checkAliasAvailability);
router.get("/preview/:shortCode", previewShortUrl);
router.get("/info/:shortCode", getOriginalUrlJson);
router.get("/stats/overview", requireAuth, getOverviewStats);
router.get("/my-links", requireAuth, getMyLinks);
router.post("/batch", optionalAuth, getBatchUrls);
router.get("/analytics/:shortCode", optionalAuth, getUrlAnalytics);
router.post("/verify-password/:shortCode", verifyShortUrlPassword);
router.put("/:shortCode", optionalAuth, updateShortUrl);
router.delete("/:shortCode", optionalAuth, deleteShortUrl);

export const urlRoutes = router;
