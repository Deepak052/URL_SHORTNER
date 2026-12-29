import mongoose from "mongoose";

const collectionSchema = new mongoose.Schema(
  {
    slug: {
      type: String,
      required: [true, "Collection slug is required"],
      unique: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, "Collection title is required"],
      trim: true,
      maxlength: 80,
    },
    bio: {
      type: String,
      trim: true,
      default: "",
      maxlength: 280,
    },
    theme: {
      type: String,
      enum: ["indigo", "emerald", "rose", "amber", "sky"],
      default: "indigo",
    },
    isPublic: {
      type: Boolean,
      default: true,
    },
    views: {
      type: Number,
      default: 0,
      min: 0,
    },
    links: [
      {
        type: mongoose.Schema.Types.ObjectId,
        ref: "Url",
      },
    ],
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

export const Collection = mongoose.model("Collection", collectionSchema);
