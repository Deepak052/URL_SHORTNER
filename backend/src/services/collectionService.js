import { Collection } from "../models/collectionModel.js";
import { Url } from "../models/urlModel.js";
import { AppError } from "../middleware/errorHandler.js";
import { SLUG_REGEX, RESERVED_WORDS } from "../utils/constants.js";
import { formatUrlResponse } from "./urlService.js";
import { config } from "../config/env.js";

const ALLOWED_THEMES = new Set(["indigo", "emerald", "rose", "amber", "sky"]);

function validateSlug(slug) {
  if (!slug || typeof slug !== "string") {
    throw new AppError("Collection slug is required.", 400);
  }
  const normalized = slug.trim().toLowerCase();
  if (!SLUG_REGEX.test(normalized)) {
    throw new AppError(
      "Slug must be 3-40 characters, start with a letter or number, and contain only letters, numbers, hyphens, and underscores.",
      400
    );
  }
  if (RESERVED_WORDS.has(normalized)) {
    throw new AppError(`"${normalized}" is a reserved keyword.`, 400);
  }
  return normalized;
}

function formatCollection(col) {
  return {
    id: col._id,
    slug: col.slug,
    title: col.title,
    bio: col.bio || "",
    theme: col.theme || "indigo",
    isPublic: Boolean(col.isPublic),
    views: col.views || 0,
    publicUrl: `${config.FRONTEND_URL}/bio/${col.slug}`,
    links: (col.links || [])
      .filter((l) => l && typeof l === "object" && l.shortUrl)
      .map(formatUrlResponse),
    linkIds: (col.links || []).map((l) => (l && typeof l === "object" ? l._id : l)),
    createdAt: col.createdAt,
    updatedAt: col.updatedAt,
  };
}

export const getMyCollectionsService = async (userId) => {
  const collections = await Collection.find({ userId })
    .populate("links")
    .sort({ createdAt: -1 });
  return collections.map(formatCollection);
};

export const createCollectionService = async (userId, payload) => {
  const { slug, title, bio = "", theme = "indigo", isPublic = true, linkIds = [] } = payload;

  if (!title || !title.trim()) {
    throw new AppError("Collection title is required.", 400);
  }

  const normalizedSlug = validateSlug(slug);
  const existing = await Collection.findOne({ slug: normalizedSlug }).select("_id").lean();
  if (existing) {
    throw new AppError("This bio page slug is already taken.", 409);
  }

  const safeTheme = ALLOWED_THEMES.has(theme) ? theme : "indigo";
  const validLinks = await resolveUserLinks(userId, linkIds);

  const created = await Collection.create({
    slug: normalizedSlug,
    title: title.trim().slice(0, 80),
    bio: (bio || "").trim().slice(0, 280),
    theme: safeTheme,
    isPublic: Boolean(isPublic),
    links: validLinks,
    userId,
  });

  await created.populate("links");
  return formatCollection(created);
};

export const updateCollectionService = async (userId, collectionId, payload) => {
  const col = await Collection.findOne({ _id: collectionId, userId });
  if (!col) {
    throw new AppError("Collection not found.", 404);
  }

  if (payload.slug !== undefined && payload.slug.trim().toLowerCase() !== col.slug) {
    const normalizedSlug = validateSlug(payload.slug);
    const existing = await Collection.findOne({
      slug: normalizedSlug,
      _id: { $ne: col._id },
    })
      .select("_id")
      .lean();
    if (existing) {
      throw new AppError("This bio page slug is already taken.", 409);
    }
    col.slug = normalizedSlug;
  }

  if (payload.title !== undefined) {
    if (!payload.title.trim()) {
      throw new AppError("Collection title cannot be empty.", 400);
    }
    col.title = payload.title.trim().slice(0, 80);
  }

  if (payload.bio !== undefined) {
    col.bio = (payload.bio || "").trim().slice(0, 280);
  }

  if (payload.theme !== undefined && ALLOWED_THEMES.has(payload.theme)) {
    col.theme = payload.theme;
  }

  if (payload.isPublic !== undefined) {
    col.isPublic = Boolean(payload.isPublic);
  }

  if (Array.isArray(payload.linkIds)) {
    col.links = await resolveUserLinks(userId, payload.linkIds);
  }

  await col.save();
  await col.populate("links");
  return formatCollection(col);
};

export const deleteCollectionService = async (userId, collectionId) => {
  const deleted = await Collection.findOneAndDelete({ _id: collectionId, userId });
  if (!deleted) {
    throw new AppError("Collection not found.", 404);
  }
  return deleted;
};

export const getPublicCollectionService = async (slug) => {
  const normalized = (slug || "").trim().toLowerCase();
  const col = await Collection.findOneAndUpdate(
    { slug: normalized, isPublic: true },
    { $inc: { views: 1 } },
    { new: true }
  ).populate("links");

  if (!col) {
    throw new AppError("Bio page not found or is private.", 404);
  }

  const now = new Date();
  const activeLinks = (col.links || []).filter((l) => {
    if (!l || !l.isActive) return false;
    if (l.expirationDate && new Date(l.expirationDate) < now) return false;
    if (l.maxClicks && l.hitCount >= l.maxClicks) return false;
    return true;
  });

  return {
    id: col._id,
    slug: col.slug,
    title: col.title,
    bio: col.bio || "",
    theme: col.theme || "indigo",
    views: col.views || 0,
    links: activeLinks.map((l) => ({
      id: l._id,
      title: l.title || l.shortUrl,
      shortCode: l.shortUrl,
      shortUrl: formatUrlResponse(l).shortUrl,
      hasPassword: Boolean(l.password),
      hitCount: l.hitCount || 0,
    })),
    createdAt: col.createdAt,
  };
};

async function resolveUserLinks(userId, linkIds) {
  if (!Array.isArray(linkIds) || linkIds.length === 0) return [];
  const ownedUrls = await Url.find({
    _id: { $in: linkIds },
    userId,
  })
    .select("_id")
    .lean();

  const ownedSet = new Set(ownedUrls.map((u) => String(u._id)));
  // Preserve requested order while deduplicating and ensuring ownership
  const seen = new Set();
  const ordered = [];
  for (const id of linkIds) {
    const str = String(id);
    if (ownedSet.has(str) && !seen.has(str)) {
      seen.add(str);
      ordered.push(str);
    }
  }
  return ordered;
}
