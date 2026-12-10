import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import app from '../../backend/app.js';
import { generateMockToneWavBuffer } from '../../backend/services/textToSpeechService.js';

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, '127.0.0.1', () => {
      const address = server.address();
      baseUrl = `http://127.0.0.1:${address.port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe('PHASE 9 & 10 — Voice HTTP API Integration Tests (Mock Mode)', () => {
  it('POST /api/voice/transcribe accepts multipart WAV audio upload and JSON fallback', async () => {
    const wav = generateMockToneWavBuffer({ durationSec: 0.1 });
    const form = new FormData();
    form.append('audio', new Blob([wav], { type: 'audio/wav' }), 'pilgrim.wav');
    form.append('language', 'te');

    const uploadRes = await fetch(`${baseUrl}/api/voice/transcribe`, {
      method: 'POST',
      body: form,
    });
    assert.equal(uploadRes.status, 200);
    const uploadJson = await uploadRes.json();
    assert.equal(uploadJson.success, true);
    assert.equal(uploadJson.data.language, 'te');
    assert.equal(uploadJson.data.provider, 'mock-stt');

    const jsonRes = await fetch(`${baseUrl}/api/voice/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ transcript: 'Where is drinking water?', language: 'en' }),
    });
    assert.equal(jsonRes.status, 200);
    const jsonBody = await jsonRes.json();
    assert.equal(jsonBody.data.transcript, 'Where is drinking water?');
  });

  it('POST /api/voice/transcribe rejects missing payload and unsupported audio format', async () => {
    const missingRes = await fetch(`${baseUrl}/api/voice/transcribe`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(missingRes.status, 400);

    const form = new FormData();
    form.append('audio', new Blob(['not-audio'], { type: 'text/plain' }), 'notes.txt');
    const badMimeRes = await fetch(`${baseUrl}/api/voice/transcribe`, {
      method: 'POST',
      body: form,
    });
    assert.equal(badMimeRes.status, 400);
    const errBody = await badMimeRes.json();
    assert.equal(errBody.success, false);
  });

  it('POST /api/voice/detect-language detects Telugu and rejects non-string input', async () => {
    const res = await fetch(`${baseUrl}/api/voice/detect-language`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'తాగునీరు ఎక్కడ దొరుకుతుంది?' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.language, 'te');

    const badRes = await fetch(`${baseUrl}/api/voice/detect-language`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({}),
    });
    assert.equal(badRes.status, 400);
  });

  it('POST /api/voice/translate translates and rejects unsupported languages', async () => {
    const res = await fetch(`${baseUrl}/api/voice/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        text: 'Where can pilgrims find drinking water?',
        sourceLanguage: 'en',
        targetLanguage: 'or',
      }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.data.targetLanguage, 'or');
    assert.equal(body.data.isMock, true);

    const badRes = await fetch(`${baseUrl}/api/voice/translate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Hello', sourceLanguage: 'en', targetLanguage: 'fr' }),
    });
    assert.equal(badRes.status, 400);
  });

  it('POST /api/voice/synthesize returns playable JSON & binary audio, and GET/DELETE /api/voice/audio/:id work', async () => {
    const res = await fetch(`${baseUrl}/api/voice/synthesize`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'యాత్రికులకు స్వాగతం', language: 'te' }),
    });
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.ok(body.data.audioUrl.startsWith('data:audio/wav;base64,'));
    const audioId = body.data.audioId;

    const streamRes = await fetch(`${baseUrl}/api/voice/audio/${audioId}`);
    assert.equal(streamRes.status, 200);
    assert.equal(streamRes.headers.get('content-type'), 'audio/wav');
    const wavBytes = Buffer.from(await streamRes.arrayBuffer());
    assert.equal(wavBytes.subarray(0, 4).toString('ascii'), 'RIFF');

    const delRes = await fetch(`${baseUrl}/api/voice/audio/${audioId}`, { method: 'DELETE' });
    assert.equal(delRes.status, 200);

    const afterDel = await fetch(`${baseUrl}/api/voice/audio/${audioId}`);
    assert.equal(afterDel.status, 404);

    // Direct binary synthesis mode
    const binaryRes = await fetch(`${baseUrl}/api/voice/synthesize?format=audio`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: 'Welcome', language: 'en' }),
    });
    assert.equal(binaryRes.status, 200);
    assert.equal(binaryRes.headers.get('content-type'), 'audio/wav');
  });

  it('POST /api/voice/pipeline processes multipart WAV uploads for all 5 languages', async () => {
    const wav = generateMockToneWavBuffer({ durationSec: 0.1 });
    for (const lang of ['te', 'hi', 'ta', 'or', 'en']) {
      const form = new FormData();
      form.append('audio', new Blob([wav], { type: 'audio/wav' }), `query-${lang}.wav`);
      form.append('language', lang);

      const res = await fetch(`${baseUrl}/api/voice/pipeline`, {
        method: 'POST',
        body: form,
      });
      assert.equal(res.status, 200);
      const body = await res.json();
      assert.equal(body.success, true);
      assert.equal(body.data.detectedLanguage, lang);
      assert.equal(body.data.aiMetadata.matched, true);
      assert.ok(body.data.audio.audioUrl.startsWith('data:audio/wav;base64,'));

      // Clean up temporary audio entry
      await fetch(`${baseUrl}/api/voice/audio/${body.data.audio.audioId}`, { method: 'DELETE' });
    }
  });

  it('rejects oversized uploads with 413', async () => {
    const big = Buffer.alloc(10 * 1024 * 1024 + 512);
    const form = new FormData();
    form.append('audio', new Blob([big], { type: 'audio/wav' }), 'too-big.wav');

    const res = await fetch(`${baseUrl}/api/voice/transcribe`, {
      method: 'POST',
      body: form,
    });
    assert.equal(res.status, 413);
    const body = await res.json();
    assert.equal(body.success, false);
  });

  it('enforces per-IP rate limiting with 429 when limit is exceeded', async () => {
    const prevLimit = process.env.VOICE_RATE_LIMIT_MAX;
    process.env.VOICE_RATE_LIMIT_MAX = '1';
    try {
      const res = await fetch(`${baseUrl}/api/voice/detect-language`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: 'Hello' }),
      });
      assert.equal(res.status, 429);
      const body = await res.json();
      assert.equal(body.success, false);
      assert.ok(body.error.includes('Too many voice requests'));
    } finally {
      if (prevLimit === undefined) {
        delete process.env.VOICE_RATE_LIMIT_MAX;
      } else {
        process.env.VOICE_RATE_LIMIT_MAX = prevLimit;
      }
    }
  });
});
