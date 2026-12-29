import "dotenv/config";
import express from "express";
import cors from "cors";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import helmetLib from "helmet";
import cookieParser from "cookie-parser";

import { config, getAllowedOrigins } from "./src/config/env.js";
import { connectDB, getDbStatus } from "./src/db/db.js";
import { urlRoutes } from "./src/routes/urlRoutes.js";
import { authRoutes } from "./src/routes/authRoutes.js";
import { collectionRoutes } from "./src/routes/collectionRoutes.js";
import { redirectToOriginal } from "./src/controllers/urlController.js";
import { redirectLimiter } from "./src/middleware/rateLimiter.js";
import { errorHandler } from "./src/middleware/errorHandler.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.join(__dirname, "../frontend/dist");
const distIndexPath = path.join(distPath, "index.html");
const hasFrontendDist = fs.existsSync(distIndexPath);

const app = express();
const allowedOrigins = getAllowedOrigins();

app.use(
  helmetLib({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);

app.use(
  cors({
    origin: (origin, callback) => {
      // Allow requests with no origin (server-to-server, curl, health checks, mobile apps)
      if (!origin) return callback(null, true);
      const cleanOrigin = origin.replace(/\/+$/, "");
      if (allowedOrigins.includes(cleanOrigin)) {
        return callback(null, true);
      }
      // Allow Netlify deploy previews for the same project
      if (/^https:\/\/[a-z0-9-]+--(trimlyshortner|trimlyapi)\.netlify\.app$/i.test(cleanOrigin)) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);

app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.set("trust proxy", 1);

// Health check endpoint (useful for Render uptime checks)
app.get("/api/health", (req, res) => {
  res.status(200).json({
    success: true,
    status: "ok",
    environment: config.NODE_ENV,
    uptimeSeconds: Math.floor(process.uptime()),
    database: getDbStatus(),
    timestamp: new Date().toISOString(),
  });
});

// Root info when deployed backend-only without frontend dist
app.get("/", (req, res, next) => {
  if (hasFrontendDist) {
    return res.sendFile(distIndexPath);
  }
  return res.status(200).json({
    success: true,
    service: "Trimly URL Shortener API",
    status: "running",
    baseUrl: config.BASE_URL,
    frontendUrl: config.FRONTEND_URL,
    health: `${config.BASE_URL}/api/health`,
  });
});

// API Routes (always mounted BEFORE /:shortCode)
app.use("/api/auth", authRoutes);
app.use("/api/url", urlRoutes);
app.use("/api/collections", collectionRoutes);

// Serve built frontend static assets if co-deployed
if (hasFrontendDist) {
  app.use(express.static(distPath));
}

// Short URL redirect route
app.get("/:shortCode", redirectLimiter, redirectToOriginal);

// SPA fallback when frontend dist exists
if (hasFrontendDist) {
  app.get("*splat", (req, res, next) => {
    if (req.path.startsWith("/api")) {
      return next();
    }
    res.sendFile(distIndexPath);
  });
}

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: "Requested path or endpoint not found.",
  });
});

// Global error handler
app.use(errorHandler);

connectDB().then(() => {
  app.listen(config.PORT, () => {
    console.log(
      `[Server] Trimly API running in ${config.NODE_ENV} mode on port ${config.PORT} (Base: ${config.BASE_URL})`
    );
  });
});
