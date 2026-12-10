import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  translateText,
  resolveTranslationProvider,
  clearTranslationCache,
  TranslationServiceError,
} from '../../backend/services/translationService.js';

const ENV_KEYS = [
  'TRANSLATION_PROVIDER',
  'VOICE_PROVIDER',
  'BHASHINI_API_KEY',
  'BHASHINI_USER_ID',
  'SARVAM_API_KEY',
];
let savedEnv = {};

beforeEach(() => {
  savedEnv = {};
  for (const key of ENV_KEYS) {
    savedEnv[key] = process.env[key];
    delete process.env[key];
  }
  clearTranslationCache();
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

describe('Translation Service (Phase 5)', () => {
  it('MOCK: bypasses API calls when sourceLanguage and targetLanguage match', async () => {
    let fetchCalled = false;
    process.env.SARVAM_API_KEY = 'fake-key';

    const result = await translateText({
      text: 'Where is drinking water?',
      sourceLanguage: 'en-IN',
      targetLanguage: 'en',
      fetchImpl: async () => {
        fetchCalled = true;
        throw new Error('Should not be called');
      },
    });

    assert.equal(fetchCalled, false);
    assert.equal(result.skipped, true);
    assert.equal(result.translated, false);
    assert.equal(result.mode, 'direct');
    assert.equal(result.translatedText, 'Where is drinking water?');
  });

  it('MOCK: translates across all 5 target languages and clearly labels mock mode', async () => {
    assert.equal(resolveTranslationProvider(), 'mock');
    const targets = ['te', 'hi', 'ta', 'or'];

    for (const target of targets) {
      const res = await translateText({
        text: 'Where can pilgrims find drinking water?',
        sourceLanguage: 'en',
        targetLanguage: target,
      });
      assert.equal(res.isMock, true);
      assert.equal(res.translated, true);
      assert.equal(res.mode, 'mock-fallback');
      assert.equal(res.targetLanguage, target);
      assert.ok(res.translatedText.length > 0);
      assert.notEqual(res.translatedText, 'Where can pilgrims find drinking water?');
    }

    const arbitrary = await translateText({
      text: 'Custom pilgrim query',
      sourceLanguage: 'en',
      targetLanguage: 'te',
    });
    assert.equal(arbitrary.isMock, true);
    assert.ok(arbitrary.translatedText.startsWith('[Mock en->te]'));
  });

  it('MOCK: rejects missing/empty text and unsupported languages', async () => {
    await assert.rejects(
      () => translateText({ text: '   ', sourceLanguage: 'en', targetLanguage: 'te' }),
      (err) =>
        err instanceof TranslationServiceError && err.statusCode === 400 && err.code === 'EMPTY_TEXT'
    );

    await assert.rejects(
      () => translateText({ text: 'Hello', sourceLanguage: 'fr', targetLanguage: 'te' }),
      (err) =>
        err instanceof TranslationServiceError &&
        err.statusCode === 400 &&
        err.code === 'UNSUPPORTED_LANGUAGE'
    );

    await assert.rejects(
      () => translateText({ text: 'Hello', sourceLanguage: 'en', targetLanguage: 'de' }),
      (err) =>
        err instanceof TranslationServiceError &&
        err.statusCode === 400 &&
        err.code === 'UNSUPPORTED_LANGUAGE'
    );
  });

  it('STUBBED-API: calls BHASHINI 2-step NMT pipeline when configured', async () => {
    process.env.BHASHINI_USER_ID = 'u1';
    process.env.BHASHINI_API_KEY = 'k1';

    const result = await translateText({
      text: 'తాగునీరు ఎక్కడ దొరుకుతుంది?',
      sourceLanguage: 'te',
      targetLanguage: 'en',
      fetchImpl: async (url) => {
        if (url.includes('getModelsPipeline')) {
          return {
            ok: true,
            json: async () => ({
              pipelineResponseConfig: [
                { taskType: 'translation', config: [{ serviceId: 'ai4bharat/indictrans-te-en' }] },
              ],
              pipelineInferenceAPIEndPoint: {
                callbackUrl: 'https://dhruva-api.bhashini.gov.in/services/inference/pipeline',
                inferenceApiKey: { name: 'Authorization', value: 'inf-token' },
              },
            }),
          };
        }
        return {
          ok: true,
          json: async () => ({
            pipelineResponse: [
              { taskType: 'translation', output: [{ target: 'Where is drinking water available?' }] },
            ],
          }),
        };
      },
    });

    assert.equal(result.isMock, false);
    assert.equal(result.provider, 'bhashini-nmt');
    assert.equal(result.translatedText, 'Where is drinking water available?');
  });

  it('STUBBED-API: calls Sarvam AI translate with od-IN for Odia and handles errors, rate limits, and timeouts', async () => {
    process.env.SARVAM_API_KEY = 'sarvam-test';

    const okRes = await translateText({
      text: 'Where is drinking water?',
      sourceLanguage: 'en',
      targetLanguage: 'or',
      fetchImpl: async (url, opts) => {
        assert.equal(url, 'https://api.sarvam.ai/translate');
        const body = JSON.parse(opts.body);
        assert.equal(body.target_language_code, 'od-IN');
        return {
          ok: true,
          json: async () => ({
            request_id: 'tr-1',
            translated_text: 'ପାନୀୟ ଜଳ କେଉଁଠି ଅଛି?',
          }),
        };
      },
    });
    assert.equal(okRes.isMock, false);
    assert.equal(okRes.provider, 'sarvam-mayura');
    assert.equal(okRes.translatedText, 'ପାନୀୟ ଜଳ କେଉଁଠି ଅଛି?');

    // Rate limit 429
    await assert.rejects(
      () =>
        translateText({
          text: 'Hello',
          sourceLanguage: 'en',
          targetLanguage: 'te',
          fetchImpl: async () => ({ ok: false, status: 429 }),
        }),
      (err) => err instanceof TranslationServiceError && err.statusCode === 429 && err.code === 'RATE_LIMITED'
    );

    // Invalid empty response
    await assert.rejects(
      () =>
        translateText({
          text: 'Hello',
          sourceLanguage: 'en',
          targetLanguage: 'te',
          fetchImpl: async () => ({ ok: true, json: async () => ({}) }),
        }),
      (err) =>
        err instanceof TranslationServiceError &&
        err.statusCode === 502 &&
        err.code === 'INVALID_PROVIDER_RESPONSE'
    );

    // Timeout
    await assert.rejects(
      () =>
        translateText({
          text: 'Hello',
          sourceLanguage: 'en',
          targetLanguage: 'te',
          timeoutMs: 50,
          fetchImpl: async () => {
            const err = new Error('Timed out');
            err.name = 'TimeoutError';
            throw err;
          },
        }),
      (err) =>
        err instanceof TranslationServiceError &&
        err.statusCode === 504 &&
        err.code === 'TRANSLATION_TIMEOUT'
    );

    // Explicit fallbackOnError returns tagged mock fallback rather than silent failure
    const degraded = await translateText({
      text: 'Where can pilgrims find drinking water?',
      sourceLanguage: 'en',
      targetLanguage: 'te',
      fallbackOnError: true,
      fetchImpl: async () => ({ ok: false, status: 503 }),
    });
    assert.equal(degraded.isMock, true);
    assert.equal(degraded.fallbackUsed, true);
    assert.ok(degraded.fallbackReason.includes('503'));
  });
});
