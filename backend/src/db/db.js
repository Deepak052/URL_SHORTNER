import mongoose from "mongoose";
import { config } from "../config/env.js";

export const connectDB = async () => {
  if (!config.MONGO_URL) {
    console.error("Error: MONGO_URL environment variable is not set.");
    process.exit(1);
  }

  try {
    await mongoose.connect(config.MONGO_URL, {
      serverSelectionTimeoutMS: 10000,
    });
    console.log("Connected to MongoDB");
  } catch (error) {
    console.error("Error connecting to MongoDB:", error);
    process.exit(1);
  }
};

export const getDbStatus = () => {
  const states = {
    0: "disconnected",
    1: "connected",
    2: "connecting",
    3: "disconnecting",
  };
  return states[mongoose.connection.readyState] || "unknown";
};
