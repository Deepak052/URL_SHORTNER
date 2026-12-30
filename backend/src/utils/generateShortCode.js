import { customAlphabet } from "nanoid";
import { config } from "../config/env.js";

const alphabet = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz";
const generators = new Map();

function getGenerator(length) {
  if (!generators.has(length)) {
    generators.set(length, customAlphabet(alphabet, length));
  }
  return generators.get(length);
}

export function generateShortCode(length = config.SHORT_CODE_LENGTH) {
  return getGenerator(length)();
}

export function generateShortUrl(shortCode) {
  return `${config.BASE_URL}/${shortCode}`;
}
