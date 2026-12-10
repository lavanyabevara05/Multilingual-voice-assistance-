import crypto from 'node:crypto';
import mongoose from 'mongoose';
import Conversation from '../models/Conversation.js';
import HelpdeskTicket from '../models/HelpdeskTicket.js';
import { isDatabaseConnected } from '../config/database.js';
import { retrieveFaqResult } from '../services/knowledgeService.js';
import {
  getSupportedLanguages,
  isSupportedLanguage,
  detectLanguageFallback,
} from '../services/languageService.js';
import { translateText } from '../services/translationService.js';
import { createTicket } from '../services/escalationService.js';

const MAX_MESSAGE_LENGTH = 500;
const MAX_LOCATION_LENGTH = 120;
const SESSION_ID_REGEX = /^[a-zA-Z0-9_-]{16,128}$/;
const SESSION_TOKEN_REGEX = /^[a-zA-Z0-9_-]{32,128}$/;
const SESSION_TTL_MS = 24 * 60 * 60 * 1000;
const ALLOWED_CHANNELS = new Set(['web', 'voice', 'whatsapp', 'telephony']);

function hashSessionToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}

function verifySessionToken(providedToken, storedHash) {
  if (
    typeof providedToken !== 'string' ||
    !providedToken ||
    typeof storedHash !== 'string' ||
    !storedHash
  ) {
    return false;
  }
  const providedBuf = Buffer.from(hashSessionToken(providedToken), 'hex');
  const storedBuf = Buffer.from(storedHash, 'hex');
  if (providedBuf.length === 0 || providedBuf.length !== storedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(providedBuf, storedBuf);
}

function buildValidationError(message) {
  const err = new Error(message);
  err.statusCode = 400;
  return err;
}

function validateChatPayload(body, headers = {}) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw buildValidationError('Request body must be a JSON object.');
  }

  const { message, language, sessionId, sessionToken, channel, location, escalate } = body;

  if (message === undefined || message === null) {
    throw buildValidationError('Message text is required.');
  }
  if (typeof message !== 'string') {
    throw buildValidationError('Message must be a text string.');
  }

  const normalizedMessage = message.normalize('NFC').trim();
  if (!normalizedMessage) {
    throw buildValidationError('Message text is required.');
  }
  if (normalizedMessage.length > MAX_MESSAGE_LENGTH) {
    throw buildValidationError(
      `Message exceeds maximum allowed length of ${MAX_MESSAGE_LENGTH} characters.`
    );
  }

  let validatedLanguage = null;
  if (language !== undefined && language !== null && language !== '') {
    if (typeof language !== 'string') {
      throw buildValidationError('Language must be a valid language code string.');
    }
    const candidateLang = language.trim().toLowerCase();
    if (!isSupportedLanguage(candidateLang)) {
      throw buildValidationError(`Unsupported language code: ${candidateLang}`);
    }
    validatedLanguage = candidateLang;
  }

  let validatedChannel = 'web';
  if (channel !== undefined && channel !== null && channel !== '') {
    if (typeof channel !== 'string') {
      throw buildValidationError('Channel must be a string.');
    }
    const candidateChannel = channel.trim().toLowerCase();
    if (!ALLOWED_CHANNELS.has(candidateChannel)) {
      throw buildValidationError(`Unsupported communication channel: ${candidateChannel}`);
    }
    validatedChannel = candidateChannel;
  }

  let validatedSessionId = null;
  let isNewSession = false;
  if (sessionId !== undefined && sessionId !== null && sessionId !== '') {
    if (typeof sessionId !== 'string') {
      throw buildValidationError('Session identifier must be a string.');
    }
    const trimmedSession = sessionId.trim();
    if (!SESSION_ID_REGEX.test(trimmedSession)) {
      throw buildValidationError('Invalid session identifier format.');
    }
    validatedSessionId = trimmedSession;
  } else {
    validatedSessionId = crypto.randomUUID();
    isNewSession = true;
  }

  const rawHeaderToken = headers?.['x-session-token'];
  const rawProvidedToken = rawHeaderToken !== undefined ? rawHeaderToken : sessionToken;
  let validatedSessionToken = null;
  if (rawProvidedToken !== undefined && rawProvidedToken !== null && rawProvidedToken !== '') {
    if (typeof rawProvidedToken !== 'string' || !SESSION_TOKEN_REGEX.test(rawProvidedToken.trim())) {
      throw buildValidationError('Invalid session token format.');
    }
    validatedSessionToken = rawProvidedToken.trim();
  }

  let validatedLocation = '';
  if (location !== undefined && location !== null && location !== '') {
    if (typeof location !== 'string') {
      throw buildValidationError('Location must be a string.');
    }
    const trimmedLoc = location.normalize('NFC').trim();
    if (trimmedLoc.length > MAX_LOCATION_LENGTH) {
      throw buildValidationError(
        `Location exceeds maximum allowed length of ${MAX_LOCATION_LENGTH} characters.`
      );
    }
    validatedLocation = trimmedLoc;
  }

  if (escalate !== undefined && typeof escalate !== 'boolean') {
    throw buildValidationError('Escalate flag must be a boolean.');
  }

  return {
    message: normalizedMessage,
    requestedLanguage: validatedLanguage,
    channel: validatedChannel,
    sessionId: validatedSessionId,
    isNewSession,
    sessionToken: validatedSessionToken,
    location: validatedLocation,
    escalate: Boolean(escalate),
  };
}

function getAuthenticatedUserId(req) {
  if (req?.user?.authenticated === true && req.user.id) {
    const idStr = String(req.user.id);
    if (mongoose.Types.ObjectId.isValid(idStr)) {
      return idStr;
    }
  }
  return null;
}

function buildFallbackMessage(status, retrievalResult) {
  switch (status) {
    case 'missing-location':
      return (
        retrievalResult?.clarificationPrompt ||
        'Please share which ghat, sector, or landmark you are near so we can look up verified information.'
      );
    case 'ambiguous':
      return (
        retrievalResult?.clarificationPrompt ||
        'Multiple topics match your question. Please clarify which service or location you mean.'
      );
    case 'database-unavailable':
      return 'The verified festival knowledge base is temporarily unavailable. Please try again shortly or request human helpdesk assistance.';
    case 'translation-unavailable':
      return 'Automatic translation is currently unavailable for your language. Please try again in English or request human helpdesk assistance.';
    case 'unsupported-language':
      return 'The requested language is not currently supported. Supported languages include English, Telugu, Hindi, Tamil, Kannada, Marathi, and Odia.';
    default:
      return 'Verified information for this question is currently unavailable in Pushkara Mitra. To ensure accuracy, we do not guess official 2027 details. Would you like to escalate this question to our human helpdesk?';
  }
}

export function createChatController(deps = {}) {
  const retrieveFn = deps.retrieveFaqResult || retrieveFaqResult;
  const translateFn = deps.translateText || translateText;
  const createTicketFn = deps.createTicket || createTicket;
  const ConversationModel = deps.Conversation || Conversation;
  const TicketModel = deps.HelpdeskTicket || HelpdeskTicket;
  const isDbConnectedFn = deps.isDatabaseConnected || isDatabaseConnected;
  const detectLangFn = deps.detectLanguageFallback || detectLanguageFallback;

  async function persistConversationTurn({
    sessionId,
    sessionTokenHash,
    expiresAt,
    authUserId,
    language,
    channel,
    status,
    escalated,
    pilgrimMessage,
    assistantMessage,
    matchedFaqId,
    faqRef,
    confidence,
  }) {
    const updatePayload = {
      $setOnInsert: {
        sessionId,
        ...(sessionTokenHash ? { sessionTokenHash } : {}),
        ...(authUserId ? { user: authUserId } : {}),
      },
      $set: {
        language,
        channel,
        status,
        expiresAt,
        escalated: Boolean(escalated),
      },
      $push: {
        messages: {
          $each: [
            {
              sender: 'pilgrim',
              text: pilgrimMessage,
              timestamp: new Date(),
            },
            {
              sender: 'assistant',
              text: assistantMessage,
              matchedFaqId: matchedFaqId || null,
              faqRef: faqRef || null,
              confidence: typeof confidence === 'number' ? confidence : 0,
              timestamp: new Date(),
            },
          ],
        },
      },
    };

    try {
      const doc = await ConversationModel.findOneAndUpdate({ sessionId }, updatePayload, {
        upsert: true,
        new: true,
        runValidators: true,
      });
      return { saved: true, conversation: doc };
    } catch (err) {
      if (err?.code === 11000) {
        const retryDoc = await ConversationModel.findOneAndUpdate(
          { sessionId },
          {
            $set: updatePayload.$set,
            $push: updatePayload.$push,
          },
          { new: true, runValidators: true }
        );
        return { saved: true, conversation: retryDoc };
      }
      throw err;
    }
  }

  return async function handleChatRequest(req, res, next) {
    try {
      const validated = validateChatPayload(req.body, req.headers || {});
      const authUserId = getAuthenticatedUserId(req);
      const detectedLanguage =
        validated.requestedLanguage || detectLangFn(validated.message, 'en');

      const dbConnected = isDbConnectedFn();

      // Verify session ownership & cryptographic session token when continuing an existing session
      let existingConversation = null;
      let issuedSessionToken = null;
      let newSessionTokenHash = null;
      const sessionExpiresAt = new Date(Date.now() + SESSION_TTL_MS);

      if (validated.isNewSession) {
        if (!authUserId) {
          issuedSessionToken = crypto.randomBytes(32).toString('hex');
          newSessionTokenHash = hashSessionToken(issuedSessionToken);
        }
      } else {
        if (!dbConnected && !deps.Conversation) {
          return res.status(503).json({
            success: false,
            error: 'Cannot verify conversation session while database is unavailable.',
          });
        }

        existingConversation = await ConversationModel.findOne({
          sessionId: validated.sessionId,
        })
          .select('+sessionTokenHash _id user sessionId status escalated expiresAt')
          .lean();

        if (!existingConversation) {
          return res.status(401).json({
            success: false,
            error: 'Invalid or unrecognized conversation session.',
          });
        }

        if (
          existingConversation.expiresAt &&
          new Date(existingConversation.expiresAt) <= new Date()
        ) {
          return res.status(401).json({
            success: false,
            error: 'Conversation session has expired. Please start a new session.',
          });
        }

        if (existingConversation.user) {
          if (!authUserId || String(existingConversation.user) !== String(authUserId)) {
            return res.status(403).json({
              success: false,
              error: 'Unauthorized access to conversation session.',
            });
          }
        } else {
          if (!existingConversation.sessionTokenHash) {
            return res.status(403).json({
              success: false,
              error: 'Conversation session cannot be resumed without secure ownership verification.',
            });
          }
          if (!verifySessionToken(validated.sessionToken, existingConversation.sessionTokenHash)) {
            return res.status(401).json({
              success: false,
              error: 'Invalid or missing session token.',
            });
          }
        }
      }

      const retrievalQuery = validated.location
        ? `${validated.message} ${validated.location}`
        : validated.message;

      let retrievalResult = null;
      let retrievalErrored = false;
      try {
        retrievalResult = await retrieveFn(retrievalQuery, {
          verifiedOnly: true,
          language: detectedLanguage,
        });
      } catch (retrievalErr) {
        retrievalErrored = true;
        console.warn('[Chat] Retrieval service failure:', retrievalErr.message);
      }

      let translationMeta = {
        requestedLanguage: detectedLanguage,
        responseLanguage: detectedLanguage,
        translated: false,
        available: true,
      };

      // If no verified records exist in the requested non-English language,
      // attempt translation via translationService before falling back safely.
      if (
        !retrievalErrored &&
        retrievalResult &&
        !retrievalResult.matched &&
        retrievalResult.status === 'no-records-for-language' &&
        detectedLanguage !== 'en'
      ) {
        try {
          const queryTranslation = await translateFn({
            text: retrievalQuery,
            sourceLanguage: detectedLanguage,
            targetLanguage: 'en',
          });

          if (queryTranslation?.translated && queryTranslation.translatedText) {
            retrievalResult = await retrieveFn(queryTranslation.translatedText, {
              verifiedOnly: true,
              language: 'en',
            });
          } else {
            translationMeta.available = false;
            retrievalResult = {
              matched: false,
              status: 'translation-unavailable',
              needsEscalation: true,
              candidates: [],
            };
          }
        } catch (transErr) {
          console.warn('[Chat] Query translation unavailable:', transErr.message);
          translationMeta.available = false;
          retrievalResult = {
            matched: false,
            status: 'translation-unavailable',
            needsEscalation: true,
            candidates: [],
          };
        }
      }

      if (retrievalErrored || !retrievalResult) {
        retrievalResult = {
          matched: false,
          status: 'service-unavailable',
          needsEscalation: true,
          candidates: [],
        };
      }

      let replyText = '';
      let matched = false;
      let verified = false;
      let clarificationRequired = false;
      let clarificationPrompt = null;
      let needsEscalation = false;
      let sourceLabel = 'safe-fallback';
      let matchedFaqId = null;
      let faqRef = null;
      let confidence = 0;
      let sourceAttribution = null;
      let candidates = [];

      if (retrievalResult.matched && retrievalResult.faq) {
        const faq = retrievalResult.faq;
        matched = true;
        verified = Boolean(faq.verified && !faq.isDemoData);
        confidence = retrievalResult.confidence || 0;
        sourceLabel = verified ? 'verified-faq' : 'safe-fallback';
        matchedFaqId = faq._id ? String(faq._id) : faq.id ? String(faq.id) : null;
        if (faq._id && mongoose.Types.ObjectId.isValid(String(faq._id))) {
          faqRef = new mongoose.Types.ObjectId(String(faq._id));
        }

        sourceAttribution = {
          sourceName: faq.sourceName || '',
          sourceUrl: faq.sourceUrl || '',
          sourceNote: faq.sourceNote || '',
          verifiedAt: faq.verifiedAt || null,
        };

        if (faq.language && faq.language !== detectedLanguage) {
          try {
            const answerTranslation = await translateFn({
              text: faq.answer,
              sourceLanguage: faq.language,
              targetLanguage: detectedLanguage,
            });
            if (answerTranslation?.translated && answerTranslation.translatedText) {
              replyText = answerTranslation.translatedText;
              translationMeta = {
                requestedLanguage: detectedLanguage,
                responseLanguage: detectedLanguage,
                translated: true,
                available: true,
              };
            } else {
              replyText = faq.answer;
              translationMeta = {
                requestedLanguage: detectedLanguage,
                responseLanguage: faq.language,
                translated: false,
                available: false,
              };
            }
          } catch (transErr) {
            console.warn('[Chat] Answer translation unavailable:', transErr.message);
            replyText = faq.answer;
            translationMeta = {
              requestedLanguage: detectedLanguage,
              responseLanguage: faq.language,
              translated: false,
              available: false,
            };
          }
        } else {
          replyText = faq.answer;
          translationMeta.responseLanguage = faq.language || detectedLanguage;
        }
      } else {
        const status = retrievalResult.status || 'no-match';
        clarificationRequired = status === 'missing-location' || status === 'ambiguous';
        clarificationPrompt = clarificationRequired
          ? retrievalResult.clarificationPrompt || buildFallbackMessage(status, retrievalResult)
          : null;
        needsEscalation = !clarificationRequired;
        sourceLabel = clarificationRequired ? 'clarification-required' : 'safe-fallback';
        replyText = buildFallbackMessage(status, retrievalResult);
        if (status === 'ambiguous' && Array.isArray(retrievalResult.candidates)) {
          candidates = retrievalResult.candidates.map((c) => ({
            question: c.question,
            category: c.category,
          }));
        }
      }

      // Persist conversation before optional escalation so conversation._id can be linked
      let persistenceSaved = false;
      let persistedConversationId = existingConversation?._id || null;
      const preservedEscalated = Boolean(
        existingConversation?.escalated || existingConversation?.status === 'escalated'
      );
      const initialConvStatus = preservedEscalated ? 'escalated' : 'active';

      if (dbConnected) {
        try {
          const persisted = await persistConversationTurn({
            sessionId: validated.sessionId,
            sessionTokenHash: newSessionTokenHash,
            expiresAt: sessionExpiresAt,
            authUserId,
            language: detectedLanguage,
            channel: validated.channel,
            status: initialConvStatus,
            escalated: preservedEscalated,
            pilgrimMessage: validated.message,
            assistantMessage: replyText,
            matchedFaqId,
            faqRef,
            confidence,
          });
          persistenceSaved = persisted.saved;
          persistedConversationId = persisted.conversation?._id || persistedConversationId;
        } catch (persistErr) {
          console.warn('[Chat] Failed to persist conversation:', persistErr.message);
        }
      }

      // Optional explicit escalation via existing escalationService
      const escalationInfo = {
        requested: validated.escalate,
        succeeded: false,
        ticketCode: null,
        status: validated.escalate ? 'failed' : 'not-requested',
      };

      if (validated.escalate && !matched) {
        try {
          let existingOpenTicket = null;
          if (dbConnected && persistedConversationId) {
            if (deps.findOpenTicket) {
              existingOpenTicket = await deps.findOpenTicket(persistedConversationId, validated.message);
            } else {
              existingOpenTicket = await TicketModel.findOne({
                conversation: persistedConversationId,
                status: { $in: ['open', 'in_progress'] },
              })
                .select('ticketCode status')
                .lean();
            }
          }

          if (existingOpenTicket) {
            escalationInfo.succeeded = true;
            escalationInfo.ticketCode = existingOpenTicket.ticketCode;
            escalationInfo.status = 'existing-ticket';
          } else {
            const ticket = await createTicketFn({
              language: detectedLanguage,
              question: validated.message,
              channel: validated.channel,
              conversation: persistedConversationId || null,
              escalationReason: retrievalResult.status || 'unresolved-query',
            });
            if (ticket?.ticketCode) {
              escalationInfo.succeeded = true;
              escalationInfo.ticketCode = ticket.ticketCode;
              escalationInfo.status = 'created';
            }
          }

          if (escalationInfo.succeeded && dbConnected && persistedConversationId) {
            await ConversationModel.findByIdAndUpdate(
              persistedConversationId,
              { $set: { status: 'escalated', escalated: true } },
              { new: true, runValidators: true }
            ).catch((err) => console.warn('[Chat] Escalation status update warning:', err.message));
          }
        } catch (escErr) {
          console.warn('[Chat] Helpdesk escalation failed:', escErr.message);
          escalationInfo.succeeded = false;
          escalationInfo.status = 'unavailable';
          replyText = `${replyText} Helpdesk ticket creation is currently unavailable; please try again shortly.`;
        }
      }

      const responseData = {
        sessionId: validated.sessionId,
        ...(issuedSessionToken ? { sessionToken: issuedSessionToken } : {}),
        sessionExpiresAt: sessionExpiresAt.toISOString(),
        reply: replyText,
        matched,
        verified,
        matchedFaqId,
        confidence,
        source: sourceLabel,
        sourceAttribution,
        needsEscalation,
        clarificationRequired,
        clarificationPrompt,
        candidates,
        language: translationMeta.responseLanguage,
        translation: translationMeta,
        isDemoData: false,
        escalation: escalationInfo,
        persistence: { saved: persistenceSaved },
      };

      if (
        existingConversation?.status === 'escalated' ||
        escalationInfo.succeeded
      ) {
        responseData.conversationStatus = 'escalated';
      } else {
        responseData.conversationStatus = initialConvStatus;
      }

      return res.json({
        success: true,
        data: responseData,
      });
    } catch (error) {
      return next(error);
    }
  };
}

export const handleChat = createChatController();

export function handleListLanguages(_req, res) {
  return res.json({
    success: true,
    data: getSupportedLanguages(),
  });
}
