import { describe, it, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { runVoicePipeline, VoicePipelineError } from '../../backend/services/voicePipeline.js';
import {
  generateMockToneWavBuffer,
  revokeTemporaryAudio,
} from '../../backend/services/textToSpeechService.js';

const ENV_KEYS = [
  'VOICE_PROVIDER',
  'STT_PROVIDER',
  'LID_PROVIDER',
  'TRANSLATION_PROVIDER',
  'TTS_PROVIDER',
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

describe('Voice Pipeline Service (Phase 7)', () => {
  it('MOCK: runs full Telugu pipeline (STT -> LID -> Translate -> AI -> Translate -> TTS)', async () => {
    const audio = generateMockToneWavBuffer({ durationSec: 0.1 });
    const result = await runVoicePipeline({
      audioBuffer: audio,
      mimeType: 'audio/wav',
      preferredLanguage: 'te',
    });

    assert.equal(result.detectedLanguage, 'te');
    assert.equal(result.aiInputLanguage, 'en');
    assert.ok(result.originalTranscription.includes('తాగునీరు'));
    assert.ok(result.translatedInput.toLowerCase().includes('drinking water'));
    assert.equal(result.aiMetadata.matched, true);
    assert.ok(result.originalAiResponse.includes('Drinking water'));
    assert.ok(result.finalTranslatedResponse.includes('తాగునీటి') || result.finalTranslatedResponse.includes('డెమో'));
    assert.equal(result.processingMetadata.skippedForwardTranslation, false);
    assert.equal(result.processingMetadata.skippedReverseTranslation, false);
    assert.equal(result.audio.mimeType, 'audio/wav');
    assert.equal(result.audio.isMock, true);
    assert.equal(result.errors.length, 0);

    revokeTemporaryAudio(result.audio.audioId);
  });

  it('MOCK: skips translation on same-language English pipeline', async () => {
    const audio = generateMockToneWavBuffer({ durationSec: 0.1 });
    const result = await runVoicePipeline({
      audioBuffer: audio,
      mimeType: 'audio/wav',
      preferredLanguage: 'en',
    });

    assert.equal(result.detectedLanguage, 'en');
    assert.equal(result.processingMetadata.skippedForwardTranslation, true);
    assert.equal(result.processingMetadata.skippedReverseTranslation, true);
    assert.equal(result.providers.forwardTranslation, 'none-same-language');
    assert.equal(result.providers.reverseTranslation, 'none-same-language');
    assert.equal(result.translatedInput, result.originalTranscription);
    assert.equal(result.finalTranslatedResponse, result.originalAiResponse);
    assert.equal(result.audio.mimeType, 'audio/wav');

    revokeTemporaryAudio(result.audio.audioId);
  });

  it('aborts on critical STT or AI failures without fabricating responses', async () => {
    await assert.rejects(
      () =>
        runVoicePipeline({
          audioBuffer: generateMockToneWavBuffer({ durationSec: 0.05 }),
          mimeType: 'audio/wav',
          services: {
            transcribeSpeech: async () => ({ transcript: '   ', language: 'te', provider: 'mock' }),
          },
        }),
      (err) => err instanceof VoicePipelineError && err.stage === 'stt' && err.code === 'EMPTY_TRANSCRIPTION'
    );

    await assert.rejects(
      () =>
        runVoicePipeline({
          audioBuffer: generateMockToneWavBuffer({ durationSec: 0.05 }),
          mimeType: 'audio/wav',
          preferredLanguage: 'en',
          services: {
            answerPilgrimQuestion: async () => {
              throw new Error('Database unreachable');
            },
          },
        }),
      (err) => err instanceof VoicePipelineError && err.stage === 'aiService'
    );
  });

  it('handles partial TTS failure gracefully while preserving final text response', async () => {
    const result = await runVoicePipeline({
      audioBuffer: generateMockToneWavBuffer({ durationSec: 0.05 }),
      mimeType: 'audio/wav',
      preferredLanguage: 'te',
      allowPartialFailure: true,
      services: {
        synthesizeSpeech: async () => {
          throw new Error('TTS service unavailable');
        },
      },
    });

    assert.equal(result.processingMetadata.partialFailure, true);
    assert.equal(result.audio, null);
    assert.equal(result.errors.length, 1);
    assert.equal(result.errors[0].stage, 'tts');
    assert.ok(result.finalTranslatedResponse.length > 0);
  });
});
