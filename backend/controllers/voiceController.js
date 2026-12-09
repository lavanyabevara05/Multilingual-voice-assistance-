import { transcribeSpeech } from '../services/speechToTextService.js';
import { synthesizeSpeech } from '../services/textToSpeechService.js';

export async function handleTranscribe(req, res, next) {
  try {
    const { transcript, language = 'en' } = req.body || {};
    const result = await transcribeSpeech({ transcript, language });
    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

export async function handleSynthesize(req, res, next) {
  try {
    const { text = '', language = 'en' } = req.body || {};
    if (!text.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Text is required for speech synthesis.',
      });
    }
    const result = await synthesizeSpeech({ text, language });
    return res.json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}
