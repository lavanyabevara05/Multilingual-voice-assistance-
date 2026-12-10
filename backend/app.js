import express from 'express';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { createCorsMiddleware } from './config/cors.js';
import { isDatabaseConnected } from './config/database.js';
import chatRoutes from './routes/chatRoutes.js';
import voiceRoutes from './routes/voiceRoutes.js';
import faqRoutes from './routes/faqRoutes.js';
import emergencyRoutes from './routes/emergencyRoutes.js';
import ticketRoutes from './routes/ticketRoutes.js';
import authRoutes from './routes/authRoutes.js';
import { getWhatsAppStatus } from './integrations/whatsapp/whatsappService.js';
import { getTelephonyStatus } from './integrations/telephony/callService.js';
import { notFoundHandler, errorHandler } from './middleware/errorMiddleware.js';

function parsePositiveInt(value, fallback) {
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed > 0 ? parsed : fallback;
}

function createApiRateLimiter({ windowMs, max, message }) {
  return rateLimit({
    windowMs,
    max,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    handler: (_req, res) => {
      res.status(429).json({
        success: false,
        error: message || 'Too many requests. Please wait a moment and try again.',
      });
    },
  });
}

function hasUnsafeKeys(value, depth = 0) {
  if (!value || typeof value !== 'object' || depth > 8) {
    return false;
  }
  if (Array.isArray(value)) {
    return value.some((item) => hasUnsafeKeys(item, depth + 1));
  }
  for (const key of Object.keys(value)) {
    if (key.startsWith('$') || key.includes('.') || key === '__proto__' || key === 'constructor') {
      return true;
    }
    if (hasUnsafeKeys(value[key], depth + 1)) {
      return true;
    }
  }
  return false;
}

function rejectUnsafeQueryOrBody(req, res, next) {
  if (hasUnsafeKeys(req.body) || hasUnsafeKeys(req.query) || hasUnsafeKeys(req.params)) {
    return res.status(400).json({
      success: false,
      error: 'Invalid request parameters.',
    });
  }
  return next();
}

function noStoreSensitiveCache(_req, res, next) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Pragma', 'no-cache');
  return next();
}

const app = express();
const corsMiddleware = createCorsMiddleware();
const windowMs = parsePositiveInt(process.env.RATE_LIMIT_WINDOW_MS, 60 * 1000);

// Do not trust spoofable X-Forwarded-For headers by default in local/single-process runs.
app.set('trust proxy', false);
app.disable('x-powered-by');

app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'no-referrer' },
    strictTransportSecurity: process.env.NODE_ENV === 'production',
  })
);

app.use(corsMiddleware);
app.options('*', corsMiddleware);
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ extended: true, limit: '100kb' }));
app.use(rejectUnsafeQueryOrBody);

const chatLimiter = createApiRateLimiter({
  windowMs,
  max: parsePositiveInt(process.env.RATE_LIMIT_CHAT_MAX, 30),
  message: 'Too many chat requests. Please wait a moment before asking again.',
});
const voiceLimiter = createApiRateLimiter({
  windowMs,
  max: parsePositiveInt(process.env.RATE_LIMIT_VOICE_MAX, 20),
  message: 'Too many voice requests. Please wait a moment and try again.',
});
const ticketCreateLimiter = createApiRateLimiter({
  windowMs,
  max: parsePositiveInt(process.env.RATE_LIMIT_TICKET_MAX, 15),
  message: 'Too many helpdesk ticket submissions. Please wait a moment and try again.',
});
const staffLimiter = createApiRateLimiter({
  windowMs,
  max: parsePositiveInt(process.env.RATE_LIMIT_GENERAL_MAX, 60),
});
const emergencyLimiter = createApiRateLimiter({
  windowMs,
  max: parsePositiveInt(process.env.RATE_LIMIT_EMERGENCY_MAX, 120),
});
const loginLimiter = createApiRateLimiter({
  windowMs: parsePositiveInt(process.env.RATE_LIMIT_LOGIN_WINDOW_MS, 15 * 60 * 1000),
  max: parsePositiveInt(process.env.RATE_LIMIT_LOGIN_MAX, 10),
  message: 'Too many login attempts. Please try again later.',
});

app.get('/api/health', (_req, res) => {
  const dbConnected = isDatabaseConnected();
  const dbConfigured = Boolean(process.env.MONGODB_URI?.trim());

  res.json({
    success: true,
    status: 'ok',
    service: 'pushkara-mitra-backend',
    timestamp: new Date().toISOString(),
    database: {
      connected: dbConnected,
      mode: dbConnected ? 'mongodb' : 'json-fallback',
      readiness: dbConnected ? 'ready' : dbConfigured ? 'unavailable' : 'demo-fallback',
    },
    integrations: {
      bhashiniConfigured: Boolean(process.env.BHASHINI_API_KEY?.trim()),
      geminiConfigured: Boolean(process.env.GEMINI_API_KEY?.trim()),
      whatsapp: getWhatsAppStatus(),
      telephony: getTelephonyStatus(),
    },
  });
});

app.post('/api/auth/login', noStoreSensitiveCache, loginLimiter);
app.use('/api/auth', noStoreSensitiveCache, authRoutes);
app.use('/api/chat', noStoreSensitiveCache, chatLimiter, chatRoutes);
app.use('/api/voice', noStoreSensitiveCache, voiceLimiter, voiceRoutes);
app.use('/api/faqs', staffLimiter, faqRoutes);
app.use('/api/emergency', emergencyLimiter, emergencyRoutes);
app.post('/api/tickets', noStoreSensitiveCache, ticketCreateLimiter);
app.use('/api/tickets', noStoreSensitiveCache, staffLimiter, ticketRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

export default app;
