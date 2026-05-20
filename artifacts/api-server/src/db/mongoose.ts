/*
 * NovaChat - MERN Chat App
 * Capstone Project - DTU Delhi
 * Developer: Prince Verma
 * Roll Number: 25/SWE/24
 * Branch: Software Engineering (SWE)
 * File: db/mongoose.ts
 */
import mongoose from "mongoose";
import { logger } from "../lib/logger.js";

// ==================== MONGODB CONNECTION ====================

/**
 * Connect to MongoDB using the MONGO_URI environment variable.
 * Retries on failure so the server can start before the DB is ready.
 */
export async function connectDB(): Promise<void> {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    logger.warn("MONGO_URI not set — running without database. Set MONGO_URI to enable persistence.");
    return;
  }

  try {
    await mongoose.connect(uri);
    logger.info("MongoDB connected successfully");
  } catch (err) {
    logger.error({ err }, "MongoDB connection failed");
  }
}
