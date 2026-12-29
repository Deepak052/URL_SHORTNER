import express from "express";
import {
  register,
  login,
  googleAuth,
  logout,
  getMe,
  updateProfile,
} from "../controllers/authController.js";
import { optionalAuth, requireAuth } from "../middleware/authMiddleware.js";
import { apiLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.use(apiLimiter);

router.post("/register", register);
router.post("/login", login);
router.post("/google", googleAuth);
router.post("/logout", logout);
router.get("/me", optionalAuth, getMe);
router.put("/profile", requireAuth, updateProfile);

export const authRoutes = router;
