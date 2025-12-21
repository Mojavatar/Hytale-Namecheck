// server/db.ts
import mongoose from 'mongoose';

export async function connectToDatabase() {
  console.log('[DB] Skipping MongoDB connection - using in-memory storage');
  // No connection attempt - we're using in-memory
}

export { mongoose };