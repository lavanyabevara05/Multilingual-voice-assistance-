import { searchFaqMatch } from './knowledgeService.js';
import { detectLanguageFallback } from './languageService.js';
import { translateText } from './translationService.js';

/**
 * Retrieval-first pilgrim QA service.
 * Strictly avoids generating or inventing factual Godavari Pushkaralu 2027 details.
 * If no verified/demo FAQ matches, offers human helpdesk escalation.
 */
export async function answerPilgrimQuestion({ message, language = 'en' }) {
  const detectedLang = detectLanguageFallback(message, language);
  const match = await searchFaqMatch(message);

  if (!match) {
    return {
      reply:
        'Verified information for this question is currently unavailable in Pushkara Mitra. To ensure accuracy, we do not guess official 2027 details. Would you like to escalate this question to our human helpdesk?',
      matched: false,
      confidence: 0,
      source: 'safe-fallback',
      needsEscalation: true,
      language: detectedLang,
      isDemoData: false,
      aiMode: process.env.GEMINI_API_KEY ? 'gemini-configured-grounded' : 'retrieval-only-mvp',
    };
  }

  const translation = await translateText({
    text: match.faq.answer,
    sourceLanguage: match.faq.language || 'en',
    targetLanguage: detectedLang,
  });

  const translationNote =
    detectedLang !== 'en' && !translation.translated
      ? `\n\n[Note: Automatic translation to "${detectedLang}" is in demo mode; showing source text.]`
      : '';

  return {
    reply: `${translation.translatedText}${translationNote}`,
    matched: true,
    matchedFaqId: match.faq.id || match.faq._id,
    confidence: match.confidence,
    source: match.faq.isDemoData ? 'demo-faq' : 'verified-faq',
    needsEscalation: false,
    language: detectedLang,
    isDemoData: Boolean(match.faq.isDemoData),
    aiMode: process.env.GEMINI_API_KEY ? 'gemini-configured-grounded' : 'retrieval-only-mvp',
  };
}
