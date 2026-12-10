import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  detectLanguage,
  detectLanguageFallback,
  normalizeLanguageCode,
  isSupportedLanguage,
  isTargetVoiceLanguage,
} from '../../backend/services/languageService.js';

const ENV_KEYS = ['LID_PROVIDER', 'SARVAM_API_KEY', 'BHASHINI_API_KEY', 'BHASHINI_USER_ID'];
let savedEnv = {};

beforeEach(() => {
  savedEnv = {};
  for (const key of ENV_KEYS) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
});

afterEach(() => {
  for (const key of ENV_KEYS) {
    if (savedEnv[key] === undefined) {
      delete process.env[key];
    } else {
      process.env[key] = savedEnv[key];
    }
  }
});

describe('Language Detection Service (Phase 4)', () => {
  it('detects all 5 target languages accurately from text', async () => {
    const samples = [
      { text: 'తాగునీరు ఎక్కడ దొరుకుతుంది?', expected: 'te', speechCode: 'te-IN' },
      { text: 'पीने का पानी कहाँ मिलेगा?', expected: 'hi', speechCode: 'hi-IN' },
      { text: 'குடிநீர் எங்கே கிடைக்கும்?', expected: 'ta', speechCode: 'ta-IN' },
      { text: 'ପିଇବା ପାଣି କେଉଁଠି ମିଳିବ?', expected: 'or', speechCode: 'or-IN' },
      { text: 'Where can pilgrims find drinking water?', expected: 'en', speechCode: 'en-IN' },
    ];

    for (const sample of samples) {
      const result = await detectLanguage({ text: sample.text });
      assert.equal(result.language, sample.expected);
      assert.equal(result.speechCode, sample.speechCode);
      assert.equal(result.uncertain, false);
      assert.equal(result.supported, true);
      assert.ok(result.confidence >= 0.8);
    }
  });

  it('prefers Indic script in code-mixed queries (e.g., Telugu + English words)', async () => {
    const result = await detectLanguage({
      text: 'Godavari Pushkaralu స్నానం ghat ఎక్కడ ఉంది?',
    });
    assert.equal(result.language, 'te');
    assert.equal(result.script, 'Telu');
  });

  it('handles empty text, symbols, and short text safely as uncertain', async () => {
    const emptyRes = await detectLanguage({ text: '   ', preferredLanguage: 'te' });
    assert.equal(emptyRes.language, 'te');
    assert.equal(emptyRes.uncertain, true);
    assert.equal(emptyRes.confidence, 0);

    const numRes = await detectLanguage({ text: '12345 ???', preferredLanguage: 'hi' });
    assert.equal(numRes.language, 'hi');
    assert.equal(numRes.uncertain, true);

    const shortRes = await detectLanguage({ text: 'ok' });
    assert.equal(shortRes.language, 'en');
    assert.equal(shortRes.uncertain, true);
  });

  it('handles unsupported scripts and unsupported preferred languages safely', async () => {
    const foreignRes = await detectLanguage({
      text: 'مرحبا بكم',
      preferredLanguage: 'fr',
    });
    assert.equal(foreignRes.language, 'en');
    assert.equal(foreignRes.uncertain, true);
    assert.equal(foreignRes.supported, false);

    const nonTargetIndic = await detectLanguage({
      text: 'ಕುಡಿಯುವ ನೀರು ಎಲ್ಲಿ ಸಿಗುತ್ತದೆ?',
      preferredLanguage: 'te',
    });
    assert.equal(nonTargetIndic.language, 'te');
    assert.equal(nonTargetIndic.uncertain, true);
    assert.equal(nonTargetIndic.supported, false);
  });

  it('normalizes language variants consistently across regions and aliases', () => {
    assert.equal(normalizeLanguageCode('te-IN'), 'te');
    assert.equal(normalizeLanguageCode('od-IN'), 'or');
    assert.equal(normalizeLanguageCode('OrIyA'), 'or');
    assert.equal(normalizeLanguageCode('Tamil'), 'ta');
    assert.equal(normalizeLanguageCode('unknown'), null);
    assert.equal(isSupportedLanguage('or-IN'), true);
    assert.equal(isTargetVoiceLanguage('or'), true);
    assert.equal(isTargetVoiceLanguage('fr'), false);
  });

  it('keeps synchronous detectLanguageFallback compatible with aiService.js', () => {
    assert.equal(detectLanguageFallback('గోదావరి', 'en'), 'te');
    assert.equal(detectLanguageFallback('water', 'te-IN'), 'te');
    assert.equal(detectLanguageFallback('water', 'invalid-lang'), 'en');
  });

  it('uses Sarvam text-lid API when configured for Latin/ambiguous input and falls back on error', async () => {
    process.env.SARVAM_API_KEY = 'test-sarvam-key';

    const mockFetch = async (url) => {
      assert.equal(url, 'https://api.sarvam.ai/text-lid');
      return {
        ok: true,
        json: async () => ({
          request_id: 'lid-1',
          language_code: 'te-IN',
          script_code: 'Latn',
        }),
      };
    };

    const transliterated = await detectLanguage({
      text: 'thaguneeru ekkada dorukutundi',
      fetchImpl: mockFetch,
    });
    assert.equal(transliterated.language, 'te');
    assert.equal(transliterated.provider, 'sarvam-text-lid');
    assert.equal(transliterated.isMock, false);

    const fallbackOnErr = await detectLanguage({
      text: 'Where is water?',
      fetchImpl: async () => ({ ok: false, status: 500 }),
    });
    assert.equal(fallbackOnErr.language, 'en');
    assert.equal(fallbackOnErr.provider, 'local-script-detector');
  });
});
