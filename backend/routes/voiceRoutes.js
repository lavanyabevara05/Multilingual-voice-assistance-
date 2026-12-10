import { Router } from 'express';
import multer from 'multer';
import {
  handleTranscribe,
  handleDetectLanguage,
  handleTranslate,
  handleSynthesize,
  handleVoicePipeline,
  handleGetTemporaryAudio,
  handleRevokeTemporaryAudio,
} from '../controllers/voiceController.js';

const router = Router();

const MAX_AUDIO_BYTES = Number(process.env.MAX_AUDIO_SIZE_BYTES) || 10 * 1024 * 1024;
const ALLOWED_UPLOAD_FIELDS = new Set(['audio', 'file']);

// Keep uploads strictly in memory so user recordings are never persisted to disk
const audioUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_AUDIO_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    if (!ALLOWED_UPLOAD_FIELDS.has(file.fieldname)) {
      const err = new Error(`Unexpected upload field "${file.fieldname}". Use "audio" or "file".`);
      err.statusCode = 400;
      return cb(err);
    }
    return cb(null, true);
  },
});

function parseOptionalAudioUpload(req, res, next) {
  const contentType = String(req.headers['content-type'] || '').toLowerCase();
  if (!contentType.includes('multipart/form-data')) {
    return next();
  }

  return audioUpload.any()(req, res, (err) => {
    if (!err) return next();
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        err.statusCode = 413;
        err.message = `Audio upload exceeds maximum allowed size of ${Math.round(MAX_AUDIO_BYTES / (1024 * 1024))} MB.`;
      } else {
        err.statusCode = 400;
      }
    } else if (!err.statusCode) {
      err.statusCode = 400;
    }
    return next(err);
  });
}

// Lightweight per-IP sliding-window rate limiter for voice endpoints
const rateLimitBuckets = new Map();

function voiceRateLimiter(req, res, next) {
  const maxRequests = Number(process.env.VOICE_RATE_LIMIT_MAX || 60);
  const windowMs = Number(process.env.VOICE_RATE_LIMIT_WINDOW_MS || 60_000);
  if (maxRequests <= 0) return next();

  const key = req.ip || req.socket?.remoteAddress || 'unknown';
  const now = Date.now();
  const timestamps = (rateLimitBuckets.get(key) || []).filter((ts) => now - ts < windowMs);

  if (timestamps.length >= maxRequests) {
    return res.status(429).json({
      success: false,
      error: 'Too many voice requests. Please wait a moment and try again.',
    });
  }

  timestamps.push(now);
  rateLimitBuckets.set(key, timestamps);
  return next();
}

router.use(voiceRateLimiter);

router.post('/transcribe', parseOptionalAudioUpload, handleTranscribe);
router.post('/detect-language', handleDetectLanguage);
router.post('/translate', handleTranslate);
router.post('/synthesize', handleSynthesize);
router.post('/pipeline', parseOptionalAudioUpload, handleVoicePipeline);
router.post('/query', parseOptionalAudioUpload, handleVoicePipeline);
router.get('/audio/:audioId', handleGetTemporaryAudio);
router.delete('/audio/:audioId', handleRevokeTemporaryAudio);

export default router;
