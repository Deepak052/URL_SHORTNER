import mongoose from "mongoose";

const urlSchema = new mongoose.Schema(
  {
    originalUrl: {
      type: String,
      required: [true, "Original URL is required"],
      trim: true,
    },

    shortUrl: {
      type: String,
      required: [true, "Short URL is required"],
      unique: true,
      index: true,
      trim: true,
    },

    hitCount: {
      type: Number,
      default: 0,
      min: 0,
    },

    isActive: {
      type: Boolean,
      default: true,
    },

    lastAccessedAt: {
      type: Date,
      default: null,
    },

    expirationDate: {
      type: Date,
      default: null,
    },

    title: {
      type: String,
      trim: true,
      default: null,
    },

    password: {
      type: String,
      default: null,
    },

    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
  },
  {
    timestamps: true,
  },
);

urlSchema.index({ shortUrl: 1, isActive: 1 });

export const Url = mongoose.model("Url", urlSchema);
