import validator from "validator";
import { ALIAS_REGEX, RESERVED_WORDS, MAX_TAGS_PER_URL, MAX_TAG_LENGTH } from "./constants.js";

function isPrivateIP172(ip) {
  const parts = ip.split(".");
  if (parts.length < 2) return false;
  const secondOctet = parseInt(parts[1], 10);
  return !isNaN(secondOctet) && secondOctet >= 16 && secondOctet <= 31;
}

export function isValidUrl(urlString) {
  if (!urlString || typeof urlString !== "string") {
    return false;
  }

  if (
    !validator.isURL(urlString, {
      protocols: ["http", "https"],
      require_protocol: true,
      require_valid_protocol: true,
      allow_underscores: true,
    })
  ) {
    return false;
  }

  try {
    const parsedUrl = new URL(urlString);
    const hostname = parsedUrl.hostname.toLowerCase();

    if (hostname === "localhost" || hostname === "localhost.localdomain") {
      return false;
    }

    if (validator.isIP(hostname)) {
      if (hostname.startsWith("127.") || hostname === "::1" || hostname === "0.0.0.0") {
        return false;
      }
      if (
        hostname.startsWith("10.") ||
        hostname.startsWith("192.168.") ||
        hostname.startsWith("169.254.") ||
        (hostname.startsWith("172.") && isPrivateIP172(hostname))
      ) {
        return false;
      }
    }

    return true;
  } catch {
    return false;
  }
}

export function sanitizeUrl(urlString) {
  if (!urlString || typeof urlString !== "string") return "";
  let cleaned = urlString.trim();
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = "https://" + cleaned;
  }
  return cleaned;
}

export function validateCustomAlias(alias) {
  if (!alias || typeof alias !== "string") {
    return { valid: false, message: "Alias cannot be empty." };
  }
  const trimmed = alias.trim();
  if (!ALIAS_REGEX.test(trimmed)) {
    return {
      valid: false,
      message:
        "Alias must be 3-30 characters, start with a letter or number, and contain only letters, numbers, hyphens, and underscores.",
    };
  }
  if (RESERVED_WORDS.has(trimmed.toLowerCase())) {
    return {
      valid: false,
      message: `"${trimmed}" is a reserved keyword and cannot be used as a custom alias.`,
    };
  }
  return { valid: true, value: trimmed };
}

export function sanitizeTags(tags) {
  if (!Array.isArray(tags)) return [];
  const unique = new Set();
  for (const tag of tags) {
    if (typeof tag !== "string") continue;
    const cleaned = tag.trim().toLowerCase().replace(/[^a-z0-9-_ ]/g, "").slice(0, MAX_TAG_LENGTH);
    if (cleaned) {
      unique.add(cleaned);
    }
    if (unique.size >= MAX_TAGS_PER_URL) break;
  }
  return Array.from(unique);
}

export function extractClientIp(req) {
  const forwarded = req.headers["x-forwarded-for"];
  if (typeof forwarded === "string" && forwarded.trim()) {
    return forwarded.split(",")[0].trim();
  }
  if (Array.isArray(forwarded) && forwarded.length > 0) {
    return String(forwarded[0]).split(",")[0].trim();
  }
  return req.socket?.remoteAddress || req.ip || null;
}

export function appendUtmParams(urlString, utm = null) {
  if (!utm || typeof utm !== "object") return urlString;
  const parsed = new URL(urlString);
  const keys = ["source", "medium", "campaign", "term", "content"];
  for (const key of keys) {
    const val = utm[key];
    if (typeof val === "string" && val.trim()) {
      parsed.searchParams.set(`utm_${key}`, val.trim());
    }
  }
  return parsed.toString();
}
