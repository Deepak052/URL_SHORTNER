import express from "express";
import {
  register,
  login,
  googleAuth,
  logout,
  getMe,
} from "../controllers/authController.js";
import { optionalAuth } from "../middleware/authMiddleware.js";
import { apiLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

// Apply general API rate limiter to all auth routes
router.use(apiLimiter);

router.post("/register", register);
router.post("/login", login);
router.post("/google", googleAuth);
router.post("/logout", logout);
router.get("/me", optionalAuth, getMe);

export const authRoutes = router;
