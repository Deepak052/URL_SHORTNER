import { customAlphabet } from "nanoid";

const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const nanoid = customAlphabet(alphabet, 8);

export function generateShortCode() {
  return nanoid();
}

export function generateShortUrl(shortCode) {
  const baseUrl = process.env.BASE_URL || "http://localhost:8000";
  return `${baseUrl}/${shortCode}`;
}