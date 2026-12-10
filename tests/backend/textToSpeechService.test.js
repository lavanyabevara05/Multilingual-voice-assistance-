import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  synthesizeSpeech,
  generateMockToneWavBuffer,
  getTemporaryAudio,
  revokeTemporaryAudio,
  cleanupExpiredTemporaryAudio,
  clearTtsCache,
  TtsServiceError,
} from '../../backend/services/textToSpeechService.js';

const ENV_KEYS = [
  'TTS_PROVIDER',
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
  clearTtsCache();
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

describe('Text-to-Speech Service (Phase 6)', () => {
  it('MOCK: generates playable WAV audio across all 5 languages without pretending to be real speech', async () => {
    const samples = [
      { lang: 'te', text: 'తాగునీరు ఘాట్ వద్ద అందుబాటులో ఉంది.' },
      { lang: 'hi', text: 'पीने का पानी घाट के पास उपलब्ध है।' },
      { lang: 'ta', text: 'குடிநீர் காட் அருகில் உள்ளது.' },
      { lang: 'or', text: 'ଘାଟ ନିକଟରେ ପିଇବା ପାଣି ଉପଲବ୍ଧ।' },
      { lang: 'en', text: 'Drinking water is available near the ghat.' },
    ];

    for (const sample of samples) {
      const res = await synthesizeSpeech({ text: sample.text, language: sample.lang });
      assert.equal(res.isMock, true);
      assert.equal(res.isRealSpeech, false);
      assert.equal(res.language, sample.lang);
      assert.equal(res.mimeType, 'audio/wav');
      assert.ok(res.audioUrl.startsWith('data:audio/wav;base64,'));
      assert.ok(res.byteLength > 44);

      const buf = Buffer.from(res.audioBase64, 'base64');
      assert.equal(buf.subarray(0, 4).toString('ascii'), 'RIFF');
      assert.equal(buf.subarray(8, 12).toString('ascii'), 'WAVE');

      // Cleanup temporary audio after verification
      assert.ok(getTemporaryAudio(res.audioId));
      assert.equal(revokeTemporaryAudio(res.audioId), true);
      assert.equal(getTemporaryAudio(res.audioId), null);
    }
  });

  it('MOCK: rejects empty text and unsupported languages', async () => {
    await assert.rejects(
      () => synthesizeSpeech({ text: '   ', language: 'te' }),
      (err) => err instanceof TtsServiceError && err.statusCode === 400 && err.code === 'EMPTY_TEXT'
    );

    await assert.rejects(
      () => synthesizeSpeech({ text: 'Bonjour', language: 'fr' }),
      (err) =>
        err instanceof TtsServiceError &&
        err.statusCode === 400 &&
        err.code === 'UNSUPPORTED_LANGUAGE'
    );
  });

  it('MOCK: cleans up expired temporary audio entries', async () => {
    const res = await synthesizeSpeech({ text: 'Test cleanup', language: 'en' });
    assert.ok(getTemporaryAudio(res.audioId));
    const removed = cleanupExpiredTemporaryAudio(res.expiresAt + 1000);
    assert.ok(removed >= 1);
    assert.equal(getTemporaryAudio(res.audioId), null);
  });

  it('STUBBED-API: synthesizes audio via BHASHINI 2-step TTS and validates WAV bytes', async () => {
    process.env.BHASHINI_USER_ID = 'u1';
    process.env.BHASHINI_API_KEY = 'k1';

    const validWavBase64 = generateMockToneWavBuffer({ durationSec: 0.05 }).toString('base64');
    const res = await synthesizeSpeech({
      text: 'యాత్రికులకు స్వాగతం',
      language: 'te',
      gender: 'female',
      fetchImpl: async (url) => {
        if (url.includes('getModelsPipeline')) {
          return {
            ok: true,
            json: async () => ({
              pipelineResponseConfig: [
                { taskType: 'tts', config: [{ serviceId: 'ai4bharat/indic-tts-te' }] },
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
              { taskType: 'tts', audio: [{ audioContent: validWavBase64 }] },
            ],
          }),
        };
      },
    });

    assert.equal(res.isMock, false);
    assert.equal(res.isRealSpeech, true);
    assert.equal(res.provider, 'bhashini-tts');
    assert.equal(res.mimeType, 'audio/wav');
    revokeTemporaryAudio(res.audioId);
  });

  it('STUBBED-API: calls Sarvam Bulbul TTS with od-IN and rejects malformed non-audio payloads', async () => {
    process.env.SARVAM_API_KEY = 'sarvam-test';
    const validWavBase64 = generateMockToneWavBuffer({ durationSec: 0.05 }).toString('base64');

    const okRes = await synthesizeSpeech({
      text: 'ନମସ୍କାର',
      language: 'or',
      speaker: 'shubh',
      fetchImpl: async (url, opts) => {
        assert.equal(url, 'https://api.sarvam.ai/text-to-speech');
        const body = JSON.parse(opts.body);
        assert.equal(body.language_code, 'od-IN');
        assert.equal(body.speaker, 'shubh');
        return {
          ok: true,
          json: async () => ({ request_id: 'tts-1', audios: [validWavBase64] }),
        };
      },
    });
    assert.equal(okRes.provider, 'sarvam-bulbul');
    assert.equal(okRes.isRealSpeech, true);
    revokeTemporaryAudio(okRes.audioId);

    // Text disguised as audio must be rejected!
    const fakeTextBase64 = Buffer.from('This is plain text disguised as audio').toString('base64');
    await assert.rejects(
      () =>
        synthesizeSpeech({
          text: 'Hello',
          language: 'en',
          fetchImpl: async () => ({
            ok: true,
            json: async () => ({ audios: [fakeTextBase64] }),
          }),
        }),
      (err) =>
        err instanceof TtsServiceError &&
        err.statusCode === 502 &&
        err.code === 'MALFORMED_AUDIO_RESPONSE'
    );

    // Timeout
    await assert.rejects(
      () =>
        synthesizeSpeech({
          text: 'Hello',
          language: 'en',
          timeoutMs: 50,
          fetchImpl: async () => {
            const err = new Error('Timed out');
            err.name = 'TimeoutError';
            throw err;
          },
        }),
      (err) => err instanceof TtsServiceError && err.statusCode === 504 && err.code === 'TTS_TIMEOUT'
    );

    // Graceful fallback when enabled
    const fallbackRes = await synthesizeSpeech({
      text: 'Hello',
      language: 'en',
      fallbackOnError: true,
      fetchImpl: async () => ({ ok: false, status: 500 }),
    });
    assert.equal(fallbackRes.isMock, true);
    assert.equal(fallbackRes.isRealSpeech, false);
    assert.ok(fallbackRes.fallbackReason.includes('500'));
    revokeTemporaryAudio(fallbackRes.audioId);
  });
});
