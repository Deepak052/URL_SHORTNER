import jwt from "jsonwebtoken";
import { User } from "../models/userModel.js";
import { AppError } from "./errorHandler.js";
import { config } from "../config/env.js";

function extractToken(req) {
  if (req.cookies && req.cookies[config.COOKIE_NAME]) {
    return req.cookies[config.COOKIE_NAME];
  }
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    const bearer = authHeader.slice(7).trim();
    if (bearer && bearer !== "null" && bearer !== "undefined") {
      return bearer;
    }
  }
  return null;
}

export const optionalAuth = async (req, res, next) => {
  try {
    const token = extractToken(req);

    if (!token) {
      req.user = null;
      return next();
    }

    try {
      const decoded = jwt.verify(token, config.JWT_SECRET);
      const user = await User.findById(decoded.id).select("-password");
      req.user = user || null;
    } catch {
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
