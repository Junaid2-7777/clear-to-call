import mongoose from "mongoose";

/**
 * One shared Mongo connection per server instance (cached across hot reloads and warm functions).
 * Local development falls back to a local MongoDB if MONGODB_URI is empty.
 */
const globalForMongo = globalThis as unknown as { _mongo?: Promise<typeof mongoose> };

export function dbConfigured() {
  return Boolean(process.env.MONGODB_URI) || process.env.NODE_ENV !== "production";
}

export async function db() {
  const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/clear-to-call";
  if (!globalForMongo._mongo) {
    globalForMongo._mongo = mongoose
      .connect(uri, { serverSelectionTimeoutMS: 8000, dbName: process.env.MONGODB_DB || "clear-to-call" })
      .catch((e) => {
        globalForMongo._mongo = undefined;
        throw e;
      });
  }
  return globalForMongo._mongo;
}
