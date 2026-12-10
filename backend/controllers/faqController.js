import mongoose from 'mongoose';
import FAQ from '../models/FAQ.js';
import { isDatabaseConnected } from '../config/database.js';
import {
  listFaqs,
  addFaq,
  validateFaqRecord,
  isVerifiedFaqRecord,
} from '../services/knowledgeService.js';
import { isSupportedLanguage } from '../services/languageService.js';

const ALLOWED_CATEGORIES = new Set([
  'ghats',
  'transport',
  'parking',
  'facilities',
  'medical',
  'emergency',
  'general',
]);

function buildError(message, statusCode = 400) {
  const err = new Error(message);
  err.statusCode = statusCode;
  return err;
}

function validateQueryString(value, fieldName, maxLength) {
  if (value === undefined) return undefined;
  if (typeof value !== 'string') {
    throw buildError(`Query parameter "${fieldName}" must be a string.`, 400);
  }
  const trimmed = value.normalize('NFC').trim();
  if (!trimmed) return undefined;
  if (trimmed.length > maxLength) {
    throw buildError(`Query parameter "${fieldName}" exceeds maximum length of ${maxLength}.`, 400);
  }
  return trimmed;
}

function assertAdminUser(req) {
  if (!req.user || req.user.authenticated !== true) {
    throw buildError('Authentication required.', 401);
  }
  if (req.user.role !== 'admin') {
    throw buildError('Administrator privileges are required.', 403);
  }
}

function sanitizePublicFaq(item) {
  return {
    id: item._id ? String(item._id) : item.id || null,
    question: item.question,
    answer: item.answer,
    category: item.category,
    language: item.language,
    keywords: Array.isArray(item.keywords) ? item.keywords : [],
    sourceName: item.sourceName || '',
    sourceUrl: item.sourceUrl || '',
    sourceNote: item.sourceNote || '',
    verified: Boolean(item.verified),
    verifiedAt: item.verifiedAt || null,
    isDemoData: Boolean(item.isDemoData),
    createdAt: item.createdAt || null,
    updatedAt: item.updatedAt || null,
  };
}

function extractAllowedFaqFields(body, { partial = false } = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw buildError('Request body must be a JSON object.', 400);
  }

  const allowed = {};

  if (!partial || body.question !== undefined) {
    if (typeof body.question !== 'string' || !body.question.trim()) {
      throw buildError('A non-empty question string is required.', 400);
    }
    allowed.question = body.question.normalize('NFC').trim();
  }

  if (!partial || body.answer !== undefined) {
    if (typeof body.answer !== 'string' || !body.answer.trim()) {
      throw buildError('A non-empty answer string is required.', 400);
    }
    allowed.answer = body.answer.normalize('NFC').trim();
  }

  if (body.category !== undefined) {
    if (typeof body.category !== 'string') {
      throw buildError('Category must be a string.', 400);
    }
    const cat = body.category.trim().toLowerCase();
    if (!ALLOWED_CATEGORIES.has(cat)) {
      throw buildError(`Invalid category: ${cat}`, 400);
    }
    allowed.category = cat;
  }

  if (body.language !== undefined) {
    if (typeof body.language !== 'string') {
      throw buildError('Language must be a string.', 400);
    }
    const lang = body.language.trim().toLowerCase();
    if (!isSupportedLanguage(lang)) {
      throw buildError(`Unsupported language code: ${lang}`, 400);
    }
    allowed.language = lang;
  }

  if (body.keywords !== undefined) {
    if (!Array.isArray(body.keywords) || body.keywords.length > 20) {
      throw buildError('Keywords must be an array of at most 20 strings.', 400);
    }
    allowed.keywords = body.keywords.map((kw) => {
      if (typeof kw !== 'string' || kw.trim().length > 60) {
        throw buildError('Each keyword must be a string up to 60 characters.', 400);
      }
      return kw.normalize('NFC').trim().toLowerCase();
    });
  }

  if (body.sourceName !== undefined) {
    if (typeof body.sourceName !== 'string') {
      throw buildError('sourceName must be a string.', 400);
    }
    allowed.sourceName = body.sourceName.trim();
  }

  if (body.sourceUrl !== undefined) {
    if (typeof body.sourceUrl !== 'string') {
      throw buildError('sourceUrl must be a string.', 400);
    }
    allowed.sourceUrl = body.sourceUrl.trim();
  }

  if (body.sourceNote !== undefined) {
    if (typeof body.sourceNote !== 'string') {
      throw buildError('sourceNote must be a string.', 400);
    }
    allowed.sourceNote = body.sourceNote.trim();
  }

  if (body.isDemoData !== undefined) {
    if (typeof body.isDemoData !== 'boolean') {
      throw buildError('isDemoData must be a boolean.', 400);
    }
    allowed.isDemoData = body.isDemoData;
  }

  if (body.verified !== undefined) {
    if (typeof body.verified !== 'boolean') {
      throw buildError('verified must be a boolean.', 400);
    }
    allowed.verified = body.verified;
  }

  return allowed;
}

export function createFaqController(deps = {}) {
  const listFaqsFn = deps.listFaqs || listFaqs;
  const addFaqFn = deps.addFaq || addFaq;
  const FaqModel = deps.FAQ || FAQ;
  const isDbConnectedFn = deps.isDatabaseConnected || isDatabaseConnected;

  async function handleGetFaqs(req, res, next) {
    try {
      const category = validateQueryString(req.query?.category, 'category', 40);
      const language = validateQueryString(req.query?.language, 'language', 20);
      const q = validateQueryString(req.query?.q, 'q', 200);

      if (category && !ALLOWED_CATEGORIES.has(category.toLowerCase())) {
        throw buildError(`Invalid category: ${category.toLowerCase()}`, 400);
      }
      if (language && !isSupportedLanguage(language.toLowerCase())) {
        throw buildError(`Unsupported language code: ${language.toLowerCase()}`, 400);
      }

      // Public FAQ retrieval strictly returns verified, non-demo records only.
      const items = await listFaqsFn({
        category: category?.toLowerCase(),
        language: language?.toLowerCase(),
        q,
        verifiedOnly: true,
      });

      const data = items.filter(isVerifiedFaqRecord).map(sanitizePublicFaq);

      return res.json({
        success: true,
        verifiedOnly: true,
        count: data.length,
        data,
      });
    } catch (error) {
      return next(error);
    }
  }

  async function handleCreateFaq(req, res, next) {
    try {
      assertAdminUser(req);
      const allowed = extractAllowedFaqFields(req.body, { partial: false });

      // Never allow verification without official source attribution & non-demo flag
      const willVerify = isVerifiedFaqRecord({
        ...allowed,
        isDemoData: allowed.isDemoData !== undefined ? allowed.isDemoData : true,
      });

      const created = await addFaqFn({
        ...allowed,
        verified: willVerify,
        verifiedAt: willVerify ? new Date() : null,
      });

      return res.status(201).json({
        success: true,
        data: sanitizePublicFaq(created),
      });
    } catch (error) {
      return next(error);
    }
  }

  async function handleUpdateFaq(req, res, next) {
    try {
      assertAdminUser(req);
      const { id } = req.params || {};
      if (!id || !mongoose.Types.ObjectId.isValid(String(id))) {
        throw buildError('Invalid FAQ identifier.', 400);
      }

      if (!isDbConnectedFn()) {
        return res.status(503).json({
          success: false,
          error: 'FAQ database is currently unavailable.',
        });
      }

      const updates = extractAllowedFaqFields(req.body, { partial: true });
      if (Object.keys(updates).length === 0) {
        throw buildError('At least one valid FAQ field is required for update.', 400);
      }

      const existing = await FaqModel.findById(id).lean();
      if (!existing) {
        return res.status(404).json({
          success: false,
          error: 'FAQ record not found.',
        });
      }

      const merged = { ...existing, ...updates };
      const validation = validateFaqRecord(merged);
      if (!validation.valid) {
        throw buildError(validation.errors.join(' '), 400);
      }

      updates.verified = validation.verified;
      updates.verifiedAt = validation.verified ? existing.verifiedAt || new Date() : null;

      const updated = await FaqModel.findByIdAndUpdate(id, { $set: updates }, {
        new: true,
        runValidators: true,
      }).lean();

      return res.json({
        success: true,
        data: sanitizePublicFaq(updated),
      });
    } catch (error) {
      return next(error);
    }
  }

  async function handleDeleteFaq(req, res, next) {
    try {
      assertAdminUser(req);
      const { id } = req.params || {};
      if (!id || !mongoose.Types.ObjectId.isValid(String(id))) {
        throw buildError('Invalid FAQ identifier.', 400);
      }

      if (!isDbConnectedFn()) {
        return res.status(503).json({
          success: false,
          error: 'FAQ database is currently unavailable.',
        });
      }

      const deleted = await FaqModel.findByIdAndDelete(id).lean();
      if (!deleted) {
        return res.status(404).json({
          success: false,
          error: 'FAQ record not found.',
        });
      }

      return res.json({
        success: true,
        data: { deletedId: String(deleted._id) },
      });
    } catch (error) {
      return next(error);
    }
  }

  return { handleGetFaqs, handleCreateFaq, handleUpdateFaq, handleDeleteFaq };
}

const defaultFaqController = createFaqController();
export const handleGetFaqs = defaultFaqController.handleGetFaqs;
export const handleCreateFaq = defaultFaqController.handleCreateFaq;
export const handleUpdateFaq = defaultFaqController.handleUpdateFaq;
export const handleDeleteFaq = defaultFaqController.handleDeleteFaq;
