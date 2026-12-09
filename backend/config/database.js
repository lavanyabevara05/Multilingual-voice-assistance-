import mongoose from 'mongoose';

let dbConnected = false;

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    console.log('[DB] MONGODB_URI not set. Running in JSON / In-Memory Demo Mode.');
    dbConnected = false;
    return { connected: false, mode: 'json-fallback' };
  }

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    dbConnected = true;
    console.log('[DB] Connected to MongoDB.');
    return { connected: true, mode: 'mongodb' };
  } catch (error) {
    dbConnected = false;
    console.warn(`[DB] MongoDB connection failed (${error.message}). Falling back to JSON Demo Mode.`);
    return { connected: false, mode: 'json-fallback', error: error.message };
  }
}

export function isDatabaseConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}
