import { customAlphabet } from "nanoid";
import { config } from "../config/env.js";

const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const nanoid = customAlphabet(alphabet, 7);

export function generateShortCode(length = 7) {
  if (length === 7) return nanoid();
  return customAlphabet(alphabet, length)();
}

export function generateShortUrl(shortCode) {
  return `${config.BASE_URL}/${shortCode}`;
}
