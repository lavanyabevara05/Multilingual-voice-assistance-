# Multilingual Voice Engine Guide — Pushkara Mitra

This document describes the AI & Multilingual Voice Engine implemented on the `communication` branch for **Telugu (`te`), Hindi (`hi`), Tamil (`ta`), Odia (`or`), and English (`en`)**.

## 1. Architecture Diagram

```text
Pilgrim Audio (WAV / MP3 / WebM / OGG / FLAC / M4A / AAC, max 10 MB)
        │
        ▼  POST /api/voice/pipeline  (or /api/voice/query)
[voiceRoutes.js]  ──►  multer.memoryStorage() + per-IP rate limiter
        │
        ▼
[voiceController.js]
        │
        ▼
[voicePipeline.js]
  1. speechToTextService.js   ──► BHASHINI ASR / Sarvam Saaras / Mock STT
  2. languageService.js       ──► Unicode Script + Optional Sarvam/BHASHINI LID
  3. translationService.js    ──► Translate non-English input -> 'en' (skipped if 'en')
  4. aiService.js             ──► Retrieval-first FAQ QA + safe escalation
  5. translationService.js    ──► Translate 'en' reply -> user language (skipped if 'en')
  6. textToSpeechService.js   ──► BHASHINI TTS / Sarvam Bulbul / Mock WAV tone
        │
        ▼
JSON Response: { originalTranscription, detectedLanguage, translatedInput,
                 originalAiResponse, finalTranslatedResponse, audio, providers, errors, warnings }
```

## 2. API Endpoints & Contracts (`/api/voice`)

All endpoints return `{ success: true, data: ... }` on success and `{ success: false, error: "..." }` on error.
No authentication header is currently enforced on public pilgrim voice routes (consistent with `/api/chat`; admin auth remains in `authMiddleware.js`).

### A. `POST /api/voice/transcribe`
- **Request:** `multipart/form-data` (`audio` or `file` binary + optional `language`, `samplingRate`) **OR** `application/json` (`{ audioBase64, mimeType, language }` or `{ transcript, language }`).
- **Limits:** 10 MB max (`413` if exceeded), validated MIME types (`400` if unsupported).
- **Response (`200`):** `{ success: true, data: { transcript, language, speechCode, provider, isMock, audioFormat, bytesReceived } }`

### B. `POST /api/voice/detect-language`
- **Request (`application/json`):** `{ "text": "తాగునీరు ఎక్కడ దొరుకుతుంది?", "preferredLanguage": "en" }`
- **Response (`200`):** `{ success: true, data: { language, speechCode, name, script, confidence, uncertain, supported, provider, isMock, reason } }`

### C. `POST /api/voice/translate`
- **Request (`application/json`):** `{ "text": "...", "sourceLanguage": "en", "targetLanguage": "te" }`
- **Response (`200`):** `{ success: true, data: { translatedText, sourceLanguage, targetLanguage, translated, skipped, provider, mode, isMock } }`
- **Errors:** `400` (empty text / unsupported language), `429` (rate limit), `502` (upstream error), `504` (timeout).

### D. `POST /api/voice/synthesize`
- **Request (`application/json`):** `{ "text": "...", "language": "te", "gender": "female", "speaker": "shubh" }`
- **Query param:** Optional `?format=audio` returns raw binary `audio/wav` directly.
- **Response (`200` JSON):** `{ success: true, data: { text, language, speechCode, mimeType, byteLength, audioBase64, audioUrl, temporaryAudioPath, audioId, provider, isMock, isRealSpeech } }`

### E. `POST /api/voice/pipeline` (alias: `POST /api/voice/query`)
- **Request:** `multipart/form-data` (`audio` or `file` + optional `language`, `gender`, `speaker`) **OR** `application/json` (`{ audioBase64, mimeType, language }` or `{ transcript, language }`).
- **Response (`200`):** Full structured pipeline output including `originalTranscription`, `detectedLanguage`, `translatedInput`, `originalAiResponse`, `finalTranslatedResponse`, `aiMetadata`, `audio`, `processingMetadata`, `providers`, `errors`, `warnings`.

### F. `GET /api/voice/audio/:audioId` & `DELETE /api/voice/audio/:audioId`
- Streams temporary in-memory synthesized audio (`audio/wav`, `Cache-Control: no-store`, 5-minute TTL) or revokes it immediately.

## 3. Environment Configuration

Copy `backend/.env.example` to `backend/.env`:
- **Mock Mode (Default when keys are empty):** Works immediately offline with zero external API keys.
- **Sarvam AI Live Mode:** Set `SARVAM_API_KEY=<your-key>` (instant starter credits; supports `te-IN`, `hi-IN`, `ta-IN`, `od-IN`, `en-IN` across STT, Translation, and TTS).
- **BHASHINI Live Mode:** Set `BHASHINI_USER_ID=<your-id>` and `BHASHINI_API_KEY=<your-ulca-key>`.
- **Force Mock Override:** Set `VOICE_PROVIDER=mock`.

## 4. Running & Demo Script (Telugu First)

```bash
# Terminal 1: Start backend
cd backend
npm install
npm run dev

# Terminal 2: Run automated tests (57 tests in suite)
cd backend
npm test
```

Quick `curl` demo checks against `http://localhost:5000`:
1. **Telugu (Priority):** `curl -X POST http://localhost:5000/api/voice/pipeline -H "Content-Type: application/json" -d '{"transcript":"తాగునీరు ఎక్కడ దొరుకుతుంది?","language":"te"}'`
2. **Hindi:** `curl -X POST http://localhost:5000/api/voice/pipeline -H "Content-Type: application/json" -d '{"transcript":"पीने का पानी कहाँ मिलेगा?","language":"hi"}'`
3. **Tamil:** `curl -X POST http://localhost:5000/api/voice/pipeline -H "Content-Type: application/json" -d '{"transcript":"குடிநீர் எங்கே கிடைக்கும்?","language":"ta"}'`
4. **Odia:** `curl -X POST http://localhost:5000/api/voice/pipeline -H "Content-Type: application/json" -d '{"transcript":"ପିଇବା ପାଣି କେଉଁଠି ମିଳିବ?","language":"or"}'`
5. **English:** `curl -X POST http://localhost:5000/api/voice/pipeline -H "Content-Type: application/json" -d '{"transcript":"Where can pilgrims find drinking water?","language":"en"}'`
