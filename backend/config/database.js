import mongoose from 'mongoose';

let dbConnected = false;
let listenersRegistered = false;

function sanitizeErrorMessage(error) {
  const raw = error?.message || 'Unknown database connection error';
  return raw.replace(/(mongodb(?:\+srv)?:\/\/)([^@\s]+@)/gi, '$1[REDACTED]@');
}

function registerConnectionListeners() {
  if (listenersRegistered) {
    return;
  }
  listenersRegistered = true;

  mongoose.connection.on('disconnected', () => {
    dbConnected = false;
  });

  mongoose.connection.on('error', (error) => {
    dbConnected = false;
    console.error(`[DB] MongoDB connection error: ${sanitizeErrorMessage(error)}`);
  });
}

export async function connectDatabase() {
  const uri = process.env.MONGODB_URI?.trim();

  if (!uri) {
    console.warn('[DB] MONGODB_URI is not set in environment variables. Running without MongoDB (JSON Demo Mode).');
    dbConnected = false;
    return { connected: false, mode: 'json-fallback', reason: 'missing-uri' };
  }

  registerConnectionListeners();

  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 10000,
    });
    dbConnected = mongoose.connection.readyState === 1;
    const databaseName = mongoose.connection.name || null;
    console.log(`[DB] Connected to MongoDB (database: ${databaseName || 'unknown'}).`);
    return { connected: dbConnected, mode: 'mongodb', databaseName };
  } catch (error) {
    dbConnected = false;
    const safeMessage = sanitizeErrorMessage(error);
    console.error(`[DB] MongoDB connection failed: ${safeMessage}`);
    return { connected: false, mode: 'error', error: safeMessage };
  }
}

export async function disconnectDatabase() {
  dbConnected = false;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
    console.log('[DB] MongoDB connection closed.');
  }
}

export function isDatabaseConnected() {
  return dbConnected && mongoose.connection.readyState === 1;
}
