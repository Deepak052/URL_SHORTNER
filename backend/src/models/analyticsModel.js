import mongoose from "mongoose";

const clickAnalyticsSchema = new mongoose.Schema(
  {
    urlId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Url",
      required: true,
      index: true,
    },
    shortCode: {
      type: String,
      required: true,
      index: true,
    },
    referer: {
      type: String,
      default: "Direct",
      trim: true,
    },
    userAgent: {
      type: String,
      default: "Unknown",
      trim: true,
    },
    browser: {
      type: String,
      default: "Unknown",
      index: true,
    },
    os: {
      type: String,
      default: "Unknown",
      index: true,
    },
    device: {
      type: String,
      default: "Unknown",
      index: true,
    },
    ipHash: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: { createdAt: "clickedAt", updatedAt: false },
  }
);

clickAnalyticsSchema.index({ shortCode: 1, clickedAt: -1 });

export const ClickAnalytics = mongoose.model("ClickAnalytics", clickAnalyticsSchema);
