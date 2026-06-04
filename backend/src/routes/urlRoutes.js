import express from "express";
import {
  createShortUrl,
  getOriginalUrlJson,
  updateShortUrl,
  deleteShortUrl,
  getUrlAnalytics,
  verifyShortUrlPassword,
  getBatchUrls,
} from "../controllers/urlController.js";
import { apiLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.use(apiLimiter);

router.post("/shorten", createShortUrl);
router.get("/info/:shortCode", getOriginalUrlJson);
router.put("/:shortCode", updateShortUrl);
router.delete("/:shortCode", deleteShortUrl);
router.get("/analytics/:shortCode", getUrlAnalytics);
router.post("/batch", getBatchUrls);
router.post("/verify-password/:shortCode", verifyShortUrlPassword);

export const urlRoutes = router;