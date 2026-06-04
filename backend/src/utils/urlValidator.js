import validator from "validator";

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

  if (!validator.isURL(urlString, {
    protocols: ["http", "https"],
    require_protocol: true,
    require_valid_protocol: true,
    allow_underscores: true,
  })) {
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
  } catch (error) {
    return false;
  }
}

export function sanitizeUrl(urlString) {
  if (!urlString) return "";
  let cleaned = urlString.trim();
  if (!/^https?:\/\//i.test(cleaned)) {
    cleaned = "http://" + cleaned;
  }
  return cleaned;
}
