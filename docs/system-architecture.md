# System Architecture — Pushkara Mitra

## High-Level Flow

```text
Pilgrim (Web UI / Voice / Optional WhatsApp or Phone)
        │
        ▼
Frontend (React + Vite + Tailwind CSS)
  - LanguageSelector, ChatWindow, VoiceRecorder, AudioPlayer
  - Emergency Directory & Admin Dashboard
        │  REST API (Axios -> VITE_API_BASE_URL)
        ▼
Backend (Node.js + Express)
  ├── /api/health      -> Service & DB status
  ├── /api/chat        -> Language detection -> Translation -> FAQ Retrieval -> Safe Fallback / Escalation
  ├── /api/voice       -> STT -> Chat Pipeline -> TTS (Browser fallback supported)
  ├── /api/faqs        -> Verified FAQ CRUD / Demo JSON fallback
  ├── /api/emergency   -> Emergency contacts (Demo placeholders until verified)
  └── /api/tickets     -> Human helpdesk escalation & admin triage
        │
        ├── Services Layer (backend/services/)
        │     ├── knowledgeService.js   (Primary retrieval-based FAQ matching)
        │     ├── languageService.js    (Language metadata & detection stub)
        │     ├── translationService.js (BHASHINI / mock fallback)
        │     ├── speechToTextService.js
        │     ├── textToSpeechService.js
        │     ├── aiService.js          (Optional Gemini helper, strictly grounded)
        │     └── escalationService.js  (Helpdesk ticket routing)
        │
        ├── Data & Persistence
        │     ├── MongoDB + Mongoose (User, FAQ, Conversation, HelpdeskTicket)
        │     └── Local JSON Fallback (backend/data/faqs.json, languages.json, emergencyContacts.json)
        │
        └── Optional Integrations (backend/integrations/)
              ├── whatsapp/whatsappService.js (Twilio WhatsApp Sandbox stub)
              └── telephony/callService.js    (Twilio Voice / IVR stub)
```

## Safety & Grounding Guardrail

1. Incoming questions are normalized and matched against **verified FAQ entries** (`knowledgeService.js`).
2. If an answer meets the confidence threshold, the backend returns the verified FAQ response (marked as `DEMO DATA` while sample data is active).
3. If no verified FAQ matches, the system **does not** let an LLM invent factual festival details; instead, it returns a transparent "information unavailable" response and offers **Human Helpdesk Escalation** (`POST /api/tickets`).
