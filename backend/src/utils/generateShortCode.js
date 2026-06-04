import { customAlphabet } from "nanoid";

const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const nanoid = customAlphabet(alphabet, 8);

export function generateShortCode() {
  return nanoid();
}

export function generateShortUrl(shortCode) {
  const baseUrl =
    process.env.BASE_URL || "https://trimly-api-hs38.onrender.com";
  return `${baseUrl}/${shortCode}`;
}