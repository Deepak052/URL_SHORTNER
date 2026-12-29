export const RESERVED_WORDS = new Set([
  "api",
  "auth",
  "health",
  "dashboard",
  "analytics",
  "assets",
  "bio",
  "collections",
  "preview",
  "bulk",
  "settings",
  "admin",
  "login",
  "signup",
  "register",
  "logout",
  "inactive",
  "p",
  "url",
  "urls",
  "qr",
  "static",
  "public",
  "favicon.ico",
  "favicon.svg",
  "index.html",
  "vite.svg",
  "manifest.json",
  "robots.txt",
  "sitemap.xml",
]);

export const ALIAS_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9-_]{2,29}$/;
export const SLUG_REGEX = /^[a-zA-Z0-9][a-zA-Z0-9-_]{2,39}$/;
export const MAX_BULK_URLS = 25;
export const MAX_TAGS_PER_URL = 10;
export const MAX_TAG_LENGTH = 24;
