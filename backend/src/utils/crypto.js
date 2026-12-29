import crypto from "crypto";
import { config } from "../config/env.js";

const SCRYPT_PREFIX = "scrypt$";
const KEY_LENGTH = 64;

export function hashPassword(password) {
  if (!password) return null;
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, KEY_LENGTH).toString("hex");
  return `${SCRYPT_PREFIX}${salt}$${derived}`;
}

function legacySha256(password) {
  return crypto
    .createHash("sha256")
    .update(password + config.IP_SALT)
    .digest("hex");
}

function safeEqualHex(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) {
    return false;
  }
  const bufA = Buffer.from(a, "hex");
  const bufB = Buffer.from(b, "hex");
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

export function verifyPassword(password, storedHash) {
  if (!password || !storedHash) return false;

  if (storedHash.startsWith(SCRYPT_PREFIX)) {
    const parts = storedHash.slice(SCRYPT_PREFIX.length).split("$");
    if (parts.length !== 2) return false;
    const [salt, keyHex] = parts;
    const derived = crypto.scryptSync(password, salt, KEY_LENGTH).toString("hex");
    return safeEqualHex(derived, keyHex);
  }

  // Backward compatibility for legacy static-salted SHA-256 hashes
  return safeEqualHex(legacySha256(password), storedHash);
}

export function hashIp(ip) {
  if (!ip) return null;
  return crypto
    .createHash("sha256")
    .update(ip + config.IP_SALT)
    .digest("hex");
}
