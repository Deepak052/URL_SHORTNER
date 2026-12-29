import express from "express";
import {
  getMyCollections,
  createCollection,
  updateCollection,
  deleteCollection,
  getPublicCollection,
} from "../controllers/collectionController.js";
import { requireAuth } from "../middleware/authMiddleware.js";
import { apiLimiter } from "../middleware/rateLimiter.js";

const router = express.Router();

router.use(apiLimiter);

router.get("/public/:slug", getPublicCollection);
router.get("/", requireAuth, getMyCollections);
router.post("/", requireAuth, createCollection);
router.put("/:id", requireAuth, updateCollection);
router.delete("/:id", requireAuth, deleteCollection);

export const collectionRoutes = router;
