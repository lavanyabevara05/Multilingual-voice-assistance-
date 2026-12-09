import Conversation from '../models/Conversation.js';
import { isDatabaseConnected } from '../config/database.js';
import { answerPilgrimQuestion } from '../services/aiService.js';
import { getSupportedLanguages } from '../services/languageService.js';

export async function handleChat(req, res, next) {
  try {
    const { message, language = 'en', sessionId = 'demo-session' } = req.body || {};

    if (!message || !String(message).trim()) {
      return res.status(400).json({
        success: false,
        error: 'Message text is required.',
      });
    }

    const result = await answerPilgrimQuestion({
      message: String(message).trim(),
      language,
    });

    if (isDatabaseConnected()) {
      try {
        await Conversation.findOneAndUpdate(
          { sessionId },
          {
            $setOnInsert: { sessionId, language: result.language, channel: 'web' },
            $push: {
              messages: [
                { sender: 'pilgrim', text: String(message).trim() },
                {
                  sender: 'assistant',
                  text: result.reply,
                  matchedFaqId: result.matchedFaqId || null,
                  confidence: result.confidence || 0,
                },
              ],
            },
            $set: { escalated: Boolean(result.needsEscalation) },
          },
          { upsert: true, new: true }
        );
      } catch (dbErr) {
        console.warn('[Chat] Failed to log conversation:', dbErr.message);
      }
    }

    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export function handleListLanguages(_req, res) {
  return res.json({
    success: true,
    data: getSupportedLanguages(),
  });
}
