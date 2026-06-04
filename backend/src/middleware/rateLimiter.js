import rateLimit from "express-rate-limit";

export const apiLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute window
  limit: 100, // Increased to 100 requests per minute
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests from this IP. Rate limit exceeded (100 requests per minute). Please try again after 1 minute.",
  },
});

export const redirectLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute window
  limit: 200, // Increased to 200 redirects per minute
  standardHeaders: "draft-7",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many redirect requests from this IP. Please try again after 1 minute.",
  },
});
