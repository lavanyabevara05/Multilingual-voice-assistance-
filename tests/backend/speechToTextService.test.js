import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import {
  transcribeSpeech,
  normalizeSttLanguage,
  resolveSttProvider,
  clearSttCache,
  SttServiceError,
} from '../../backend/services/speechToTextService.js';

function createDummyWavBuffer(sizeBytes = 64) {
  const buf = Buffer.alloc(Math.max(44, sizeBytes));
  buf.write('RIFF', 0);
  buf.write('WAVE', 8);
  return buf;
}

const ENV_KEYS = [
  'STT_PROVIDER',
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
  clearSttCache();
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

describe('Speech-to-Text Service (Phase 3)', () => {
  it('defaults to mock provider when no API keys are configured', () => {
    assert.equal(resolveSttProvider(), 'mock');
  });

  it('transcribes audio in mock mode across all 5 target languages', async () => {
    const wav = createDummyWavBuffer();
    const cases = [
      { lang: 'te', expectedSnippet: 'తాగునీరు' },
      { lang: 'hi', expectedSnippet: 'पानी' },
      { lang: 'ta', expectedSnippet: 'குடிநீர்' },
      { lang: 'or', expectedSnippet: 'ପାଣି' },
      { lang: 'en', expectedSnippet: 'drinking water' },
    ];

    for (const { lang, expectedSnippet } of cases) {
      const result = await transcribeSpeech({
        audioBuffer: wav,
        mimeType: 'audio/wav',
        language: lang,
      });
      assert.equal(result.isMock, true);
      assert.equal(result.provider, 'mock-stt');
      assert.equal(result.language, lang);
      assert.ok(result.transcript.includes(expectedSnippet));
    }
  });

  it('supports data URI base64 audio and mimeType with codec suffix', async () => {
    const base64 = createDummyWavBuffer().toString('base64');
    const result = await transcribeSpeech({
      audioBase64: `data:audio/webm;codecs=opus;base64,${base64}`,
      language: 'te-IN',
    });
    assert.equal(result.language, 'te');
    assert.equal(result.audioFormat, 'webm');
    assert.equal(result.isMock, true);
  });

  it('preserves backward-compatible client transcript fallback', async () => {
    const result = await transcribeSpeech({
      transcript: 'Where are the bathing ghats?',
      language: 'en',
    });
    assert.equal(result.transcript, 'Where are the bathing ghats?');
    assert.equal(result.provider, 'client-transcript-fallback');
  });

  it('rejects missing/empty audio, unsupported formats, and oversized files', async () => {
    await assert.rejects(
      () => transcribeSpeech({ audioBuffer: Buffer.alloc(0), mimeType: 'audio/wav' }),
      (err) => err instanceof SttServiceError && err.statusCode === 400 && err.code === 'EMPTY_AUDIO'
    );

    await assert.rejects(
      () => transcribeSpeech({ audioBuffer: Buffer.from('not-audio'), mimeType: 'image/png' }),
      (err) =>
        err instanceof SttServiceError &&
        err.statusCode === 400 &&
        err.code === 'UNSUPPORTED_AUDIO_FORMAT'
    );

    await assert.rejects(
      () =>
        transcribeSpeech({
          audioBuffer: createDummyWavBuffer(11 * 1024 * 1024),
          mimeType: 'audio/wav',
        }),
      (err) => err instanceof SttServiceError && err.statusCode === 413 && err.code === 'AUDIO_TOO_LARGE'
    );
  });

  it('normalizes od-IN and or-IN consistently to or', () => {
    assert.equal(normalizeSttLanguage('od-IN'), 'or');
    assert.equal(normalizeSttLanguage('or-IN'), 'or');
    assert.equal(normalizeSttLanguage('unknown'), 'auto');
  });

  it('calls BHASHINI 2-step pipeline when BHASHINI keys are set', async () => {
    process.env.BHASHINI_USER_ID = 'test-user';
    process.env.BHASHINI_API_KEY = 'test-ulca-key';

    const calls = [];
    const mockFetch = async (url, options) => {
      calls.push({ url, options });
      if (url.includes('getModelsPipeline')) {
        return {
          ok: true,
          json: async () => ({
            pipelineResponseConfig: [
              { taskType: 'asr', config: [{ serviceId: 'ai4bharat/conformer-te' }] },
            ],
            pipelineInferenceAPIEndPoint: {
              callbackUrl: 'https://dhruva-api.bhashini.gov.in/services/inference/pipeline',
              inferenceApiKey: { name: 'Authorization', value: 'mock-inf-token' },
            },
          }),
        };
      }
      return {
        ok: true,
        json: async () => ({
          pipelineResponse: [{ taskType: 'asr', output: [{ source: 'గోదావరి పుష్కరాలు ఎప్పుడు?' }] }],
        }),
      };
    };

    const result = await transcribeSpeech({
      audioBuffer: createDummyWavBuffer(),
      mimeType: 'audio/wav',
      language: 'te',
      fetchImpl: mockFetch,
    });

    assert.equal(calls.length, 2);
    assert.equal(result.provider, 'bhashini-asr');
    assert.equal(result.isMock, false);
    assert.equal(result.transcript, 'గోదావరి పుష్కరాలు ఎప్పుడు?');
  });

  it('calls Sarvam AI multipart endpoint and maps od-IN back to or', async () => {
    process.env.SARVAM_API_KEY = 'test-sarvam-key';

    let capturedRequest = null;
    const mockFetch = async (url, options) => {
      capturedRequest = { url, options };
      return {
        ok: true,
        json: async () => ({
          request_id: 'req-123',
          transcript: 'ପିଇବା ପାଣି କେଉଁଠି ଅଛି?',
          language_code: 'od-IN',
        }),
      };
    };

    const result = await transcribeSpeech({
      audioBuffer: createDummyWavBuffer(),
      mimeType: 'audio/wav',
      language: 'or',
      fetchImpl: mockFetch,
    });

    assert.equal(capturedRequest.url, 'https://api.sarvam.ai/speech-to-text');
    assert.equal(capturedRequest.options.headers['api-subscription-key'], 'test-sarvam-key');
    assert.equal(result.provider, 'sarvam-saaras');
    assert.equal(result.language, 'or');
    assert.equal(result.transcript, 'ପିଇବା ପାଣି କେଉଁଠି ଅଛି?');
  });

  it('handles upstream provider HTTP errors cleanly without crashing', async () => {
    process.env.SARVAM_API_KEY = 'test-sarvam-key';

    const failingFetch = async () => ({ ok: false, status: 503 });

    await assert.rejects(
      () =>
        transcribeSpeech({
          audioBuffer: createDummyWavBuffer(),
          mimeType: 'audio/wav',
          language: 'te',
          fetchImpl: failingFetch,
        }),
      (err) => err instanceof SttServiceError && err.statusCode === 502 && err.provider === 'sarvam'
    );

    const graceful = await transcribeSpeech({
      audioBuffer: createDummyWavBuffer(),
      mimeType: 'audio/wav',
      language: 'te',
      fallbackOnError: true,
      fetchImpl: failingFetch,
    });
    assert.equal(graceful.isMock, true);
    assert.ok(graceful.fallbackReason.includes('503'));
  });
});
