import "dotenv/config";
import express from "express";
import cors from "cors";
import path from "path";
import { fileURLToPath } from "url";
import helmetLib from "helmet";

import cookieParser from "cookie-parser";

import { connectDB } from "./src/db/db.js";
import { urlRoutes } from "./src/routes/urlRoutes.js";
import { authRoutes } from "./src/routes/authRoutes.js";
import { redirectToOriginal } from "./src/controllers/urlController.js";
import { redirectLimiter } from "./src/middleware/rateLimiter.js";
import { errorHandler } from "./src/middleware/errorHandler.js";
const PORT = process.env.PORT || 8000;
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(helmetLib({
  contentSecurityPolicy: false,
}));
app.use(
  cors({
    origin: [
      "http://localhost:5173",
      "http://localhost:8000",
      "https://trimly-api-hs38.onrender.com",
      "https://trimlyapi.netlify.app/",
    ],
    credentials: true,
  }),
);
app.use(cookieParser());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.set("trust proxy", 1);

app.use(express.static(path.join(__dirname, "../frontend/dist")));

app.get("/:shortCode", redirectLimiter, redirectToOriginal);
app.use("/api/auth", authRoutes);
app.use("/api/url", urlRoutes);

app.get("*splat", (req, res, next) => {
  if (req.path.startsWith("/api")) {
    return next();
  }
  res.sendFile(path.join(__dirname, "../frontend/dist/index.html"));
});

app.use((req, res, next) => {
  res.status(404).json({
    success: false,
    message: "Requested path or endpoint not found.",
  });
});

app.use(errorHandler);

connectDB().then(() => {
  app.listen(PORT, () => {
    console.log(`[Server] Running in ${process.env.NODE_ENV || "development"} mode on port ${PORT}`);
  });
});
