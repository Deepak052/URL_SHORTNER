import express from "express";
import {
  createShortUrl,
  getOriginalUrlJson,
  updateShortUrl,
  deleteShortUrl,
  getUrlAnalytics,
  verifyShortUrlPassword,
  getBatchUrls,
  getMyLinks,
} from "../controllers/urlController.js";
import { apiLimiter } from "../middleware/rateLimiter.js";
import { optionalAuth, requireAuth } from "../middleware/authMiddleware.js";

const router = express.Router();

router.use(apiLimiter);

router.post("/shorten", optionalAuth, createShortUrl);
router.get("/info/:shortCode", getOriginalUrlJson);
router.put("/:shortCode", optionalAuth, updateShortUrl);
router.delete("/:shortCode", optionalAuth, deleteShortUrl);
router.get("/analytics/:shortCode", getUrlAnalytics);
router.post("/batch", optionalAuth, getBatchUrls);
router.post("/verify-password/:shortCode", verifyShortUrlPassword);
router.get("/my-links", requireAuth, getMyLinks);

export const urlRoutes = router;