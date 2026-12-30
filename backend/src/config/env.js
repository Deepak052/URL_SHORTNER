const stripTrailingSlash = (url) => (url || "").replace(/\/+$/, "");

const isProduction = process.env.NODE_ENV === "production";

export const config = {
  PORT: process.env.PORT || 8000,
  NODE_ENV: process.env.NODE_ENV || "development",
  isProduction,
  MONGO_URL: process.env.MONGO_URL || "",
  JWT_SECRET: process.env.JWT_SECRET || "trimly_secret_jwt_key_123",
  IP_SALT: process.env.IP_SALT || "url_shortener_secret_salt_123",
  GOOGLE_CLIENT_ID: process.env.GOOGLE_CLIENT_ID || "",
  BASE_URL: stripTrailingSlash(
    process.env.BASE_URL || "https://trimly-api-hs38.onrender.com"
  ),
  SHORT_CODE_LENGTH: Math.min(
    12,
    Math.max(4, parseInt(process.env.SHORT_CODE_LENGTH || "4", 10) || 4)
  ),
  FRONTEND_URL: stripTrailingSlash(
    process.env.FRONTEND_URL ||
      (isProduction ? "https://trimlyshortner.netlify.app" : "http://localhost:5173")
  ),
  COOKIE_NAME: "token",
};

export function getAllowedOrigins() {
  const defaults = [
    "http://localhost:5173",
    "http://localhost:4173",
    "http://localhost:8000",
    "http://127.0.0.1:5173",
    "https://trimly-api-hs38.onrender.com",
    "https://trimlyshortner.netlify.app",
    "https://trimlyapi.netlify.app",
  ];

  const envOrigins = (process.env.CORS_ORIGINS || "")
    .split(",")
    .map((o) => stripTrailingSlash(o.trim()))
    .filter(Boolean);

  if (config.FRONTEND_URL) {
    envOrigins.push(config.FRONTEND_URL);
  }
  if (config.BASE_URL) {
    envOrigins.push(config.BASE_URL);
  }

  return Array.from(new Set([...defaults, ...envOrigins]));
}

export function getCookieOptions() {
  return {
    httpOnly: true,
    secure: config.isProduction,
    // Cross-site cookie support when frontend (e.g. Netlify) talks directly to Render API
    sameSite: config.isProduction ? "none" : "lax",
    maxAge: 7 * 24 * 60 * 60 * 1000, // 7 days
    path: "/",
  };
}
