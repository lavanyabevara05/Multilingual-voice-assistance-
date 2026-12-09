# API Documentation — Pushkara Mitra

Base URL (local development): `http://localhost:5000/api`

## 1. Health Check

- **GET `/api/health`**
  - Returns server status, uptime, database mode (`mongodb` or `json-fallback`), and integration configuration status (without exposing secrets).

## 2. Chat & Assistant

- **POST `/api/chat`**
  - Request body:
    ```json
    {
      "message": "Where can I find drinking water?",
      "language": "en",
      "sessionId": "optional-session-id"
    }
    ```
  - Response:
    ```json
    {
      "success": true,
      "data": {
        "reply": "...",
        "matched": true,
        "confidence": 0.85,
        "source": "demo-faq",
        "needsEscalation": false,
        "language": "en",
        "isDemoData": true
      }
    }
    ```
- **GET `/api/chat/languages`**
  - Lists supported languages from `backend/data/languages.json`.

## 3. Voice (In Development / Demo Mode)

- **POST `/api/voice/transcribe`**
  - Accepts audio metadata/payload or transcript stub; returns demo/mock status when external STT credentials are not configured.
- **POST `/api/voice/synthesize`**
  - Accepts `{ text, language }`; returns audio synthesis metadata or indicates browser Web Speech API fallback.

## 4. FAQs

- **GET `/api/faqs`**
  - Query params: `?category=facilities&language=en&q=water`
  - Returns verified/demo FAQs from MongoDB (if connected) or `backend/data/faqs.json`.
- **POST `/api/faqs`**
  - Creates a new FAQ item (MongoDB mode or in-memory demo store for current session).

## 5. Emergency Information

- **GET `/api/emergency`**
  - Returns emergency contact placeholders from `backend/data/emergencyContacts.json`, explicitly tagged as `DEMO DATA — Pending Official 2027 Verification`.

## 6. Helpdesk Tickets

- **GET `/api/tickets`**
  - Lists helpdesk escalation tickets (for Admin Dashboard).
- **POST `/api/tickets`**
  - Creates a new helpdesk ticket when a pilgrim needs human assistance.
  - Body: `{ pilgrimName, phone, language, question, category }`
- **PATCH `/api/tickets/:id`**
  - Updates ticket status (`open`, `in_progress`, `resolved`) or adds admin resolution notes.
