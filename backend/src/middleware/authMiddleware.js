import jwt from "jsonwebtoken";
import { User } from "../models/userModel.js";
import { AppError } from "./errorHandler.js";

const JWT_SECRET = process.env.JWT_SECRET || "trimly_secret_jwt_key_123";

export const optionalAuth = async (req, res, next) => {
  try {
    let token = null;
    if (req.cookies && req.cookies.token) {
      token = req.cookies.token;
    }

    if (!token) {
      req.user = null;
      return next();
    }

    try {
      const decoded = jwt.verify(token, JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      req.user = user || null;
    } catch (err) {
      req.user = null;
    }
    
    return next();
  } catch (error) {
    next(error);
  }
};

export const requireAuth = async (req, res, next) => {
  await optionalAuth(req, res, async (err) => {
    if (err) return next(err);
    if (!req.user) {
      return next(new AppError("Authentication required. Please sign in.", 401));
    }
    return next();
  });
};
