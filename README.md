# Pushkara Mitra

**Every Pilgrim. Every Language. One Assistant.**

A multilingual, voice-enabled pilgrim assistance platform built for **Godavari Pushkaralu 2027**.

---

## Problem Being Addressed

Godavari Pushkaralu attracts millions of visitors speaking diverse regional languages. Pilgrims frequently face language barriers and fragmented information when trying to locate ghats, drinking water, toilets, transport, parking, medical camps, or emergency help.

## Project Objective

Build an accessible, trustworthy assistant that answers pilgrim questions in their preferred language via text or voice, strictly grounded in verified FAQ data—and seamlessly escalates unanswered queries to a human helpdesk instead of fabricating festival details.

> **Important Notice on Data Accuracy:** All festival FAQs and emergency contacts currently included in this repository are clearly labeled **`DEMO DATA`**. Official 2027 schedules, ghat locations, and emergency numbers will only be added from verified government and festival sources.

---

## Main Features

- **Multilingual UI & Language Selector:** Supports English, Telugu, Hindi, Tamil, Kannada, Marathi, and Odia (`frontend/src/utils/languages.js`).
- **Pilgrim Chat Assistant:** Retrieval-first FAQ answering with safe "information unavailable" fallback.
- **Voice Input & Spoken Playback:** Browser Web Speech API integration (`VoiceRecorder.jsx`, `AudioPlayer.jsx`) with graceful fallback when unsupported, plus modular server-side BHASHINI STT/TTS stubs.
- **Human Helpdesk Escalation:** Unmatched questions offer one-click escalation to create a `HelpdeskTicket`.
- **Emergency Information Directory:** Displays structured emergency placeholders labeled `DEMO DATA`.
- **Admin Login & Helpdesk Dashboard (Placeholder / In Development):** Live view of helpdesk tickets and demo FAQs, with JWT authentication marked as in development.
- **Omnichannel Stubs (In Development):** Modular placeholders for Twilio WhatsApp Sandbox and Twilio Voice / IVR.

---

## Technology Stack

- **Frontend:** React 18, Vite, Tailwind CSS, React Router, Axios, Lucide React
- **Backend:** Node.js, Express.js, REST APIs, MongoDB + Mongoose (with zero-config JSON/in-memory demo fallback)
- **AI & Multilingual Services:** Retrieval-based FAQ matching (MVP), modular adapters for BHASHINI (STT/NMT/TTS) and Gemini API
- **Optional Integrations:** Twilio WhatsApp Sandbox, Twilio Voice / IVR

---

## Architecture Overview

```text
Pilgrim (Web / Voice)
   │
   ▼
React + Vite Frontend (frontend/)
   │  Axios -> VITE_API_BASE_URL
   ▼
Express REST API (backend/)
   ├── /api/health      -> Server, DB & integration status
   ├── /api/chat        -> Language fallback -> Knowledge retrieval -> Safe escalation
   ├── /api/voice       -> STT / TTS modular stubs
   ├── /api/faqs        -> Verified / Demo FAQs
   ├── /api/emergency   -> Emergency contact placeholders
   └── /api/tickets     -> Helpdesk escalation queue
   │
   ├── MongoDB (Mongoose) OR JSON / In-Memory Fallback (backend/data/)
   └── Optional Integrations (backend/integrations/whatsapp, telephony)
```

See [docs/system-architecture.md](docs/system-architecture.md) for details.

---

## Folder Structure

```text
.
├── .github/
│   ├── ISSUE_TEMPLATE/
│   │   ├── bug_report.md
│   │   └── feature_request.md
│   └── pull_request_template.md
├── backend/
│   ├── config/          # database.js, cors.js
│   ├── controllers/     # chat, voice, faq, emergency, ticket controllers
│   ├── data/            # faqs.json, languages.json, emergencyContacts.json (DEMO DATA)
│   ├── integrations/    # whatsapp/whatsappService.js, telephony/callService.js
│   ├── middleware/      # errorMiddleware.js, authMiddleware.js
│   ├── models/          # User.js, FAQ.js, Conversation.js, HelpdeskTicket.js
│   ├── routes/          # Express route definitions
│   ├── services/        # aiService, knowledgeService, language/STT/TTS/translation/escalation
│   ├── utils/           # textUtils.js
│   ├── .env.example
│   ├── app.js
│   ├── package.json
│   └── server.js
├── docs/                # Overview, architecture, API, DB, setup, team guide, presentation
├── frontend/
│   ├── public/          # images/, icons/
│   ├── src/
│   │   ├── assets/      # brandTheme.js
│   │   ├── components/  # Navbar, Footer, LanguageSelector, ChatWindow, VoiceRecorder, AudioPlayer...
│   │   ├── context/     # LanguageContext.jsx
│   │   ├── hooks/       # useLanguage.js, useSpeechRecognition.js
│   │   ├── pages/       # Home, Assistant, About, Emergency, AdminLogin, Dashboard
│   │   ├── services/    # api.js, chatService.js, voiceService.js
│   │   ├── utils/       # languages.js
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   ├── index.html
│   ├── package.json
│   ├── postcss.config.js
│   ├── tailwind.config.js
│   └── vite.config.js
├── tests/
│   ├── backend/         # healthAndFaq.test.js
│   └── frontend/        # README.md
├── .gitignore
├── CONTRIBUTING.md
├── LICENSE
└── README.md
```

---

## Installation & Local Execution

### 1. Clone the Repository

```bash
git clone https://github.com/lavanyabevara05/Multilingual-voice-assistance-.git
cd Multilingual-voice-assistance-
```

### 2. Environment Configuration

Copy the `.env.example` templates into local `.env` files (never commit `.env`):

```bash
# Backend
cd backend
cp .env.example .env

# Frontend
cd ../frontend
cp .env.example .env
```

*(On Windows PowerShell, use `Copy-Item .env.example .env`.)*

Key variables:
- **Backend (`backend/.env`):** `PORT`, `MONGODB_URI`, `GEMINI_API_KEY`, `BHASHINI_API_KEY`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_WHATSAPP_NUMBER`
- **Frontend (`frontend/.env`):** `VITE_API_BASE_URL` (default `http://localhost:5000/api`)

> **Zero-Config Demo Mode:** Both `backend` and `frontend` start and run cleanly even if `MONGODB_URI`, `GEMINI_API_KEY`, `BHASHINI_API_KEY`, and `TWILIO_*` are left blank.

### 3. Backend Setup & Run

```bash
cd backend
npm install
npm run dev
```

Verify health endpoint: `GET http://localhost:5000/api/health`

### 4. Frontend Setup & Run

Open a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

### 5. Run Backend Tests

```bash
cd backend
npm test
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server, database mode, and integration status |
| `POST` | `/api/chat` | Retrieval-first FAQ response or safe escalation fallback |
| `GET` | `/api/chat/languages` | Supported languages list |
| `POST` | `/api/voice/transcribe` | Speech-to-text stub (BHASHINI / browser fallback) |
| `POST` | `/api/voice/synthesize` | Text-to-speech stub (BHASHINI / browser fallback) |
| `GET` | `/api/faqs` | List demo/verified FAQs (`?category=&language=&q=`) |
| `POST` | `/api/faqs` | Create FAQ entry (demo/in-memory or MongoDB) |
| `GET` | `/api/emergency` | Emergency contact placeholders (`DEMO DATA`) |
| `GET` | `/api/tickets` | List helpdesk escalation tickets |
| `POST` | `/api/tickets` | Create a new helpdesk escalation ticket |
| `PATCH` | `/api/tickets/:id` | Update ticket status / resolution notes |

---

## Team Responsibilities

| Member | Branch | Responsibility | Primary Directories |
| :--- | :--- | :--- | :--- |
| **Hajarabee** | `feature/backend` | Backend & MongoDB | `backend/config/`, `backend/models/`, `backend/controllers/`, `backend/routes/` |
| **Sudhiksha** | `feature/voice-ai` | AI, Speech & Translation | `backend/services/` |
| **Lavanya** | `feature/frontend` | Frontend & UI | `frontend/` |
| **Keerthi** | `feature/communication` | WhatsApp & Telephony | `backend/integrations/` |
| **Samatha** | `feature/helpdesk` | FAQ Data, Helpdesk & Admin Dashboard | `backend/data/`, helpdesk services, `frontend/src/pages/Dashboard.jsx` |

See [docs/team-contribution-guide.md](docs/team-contribution-guide.md) for onboarding commands.

---

## Git Branching Strategy

- **`main`** — Stable integration branch (protected; do not commit directly).
- **`feature/backend`** — Hajarabee
- **`feature/voice-ai`** — Sudhiksha
- **`feature/frontend`** — Lavanya
- **`feature/communication`** — Keerthi
- **`feature/helpdesk`** — Samatha

See [CONTRIBUTING.md](CONTRIBUTING.md) for the Pull Request workflow.

---

## Current Development Status

- **Working MVP Foundation:** Express backend (`GET /api/health`, retrieval-first FAQ matching, safe fallback & escalation tickets, JSON/in-memory fallback) and React + Vite + Tailwind frontend (`Home`, `Assistant`, `Emergency`, `About`, `AdminLogin` placeholder, `Dashboard` placeholder).
- **In Development / Stubbed:** Live BHASHINI ASR/NMT/TTS integration, Gemini-assisted phrasing, JWT admin authentication, Twilio WhatsApp Sandbox webhook, and Twilio Voice IVR.
- **Pending Official Data:** All 2027 ghat, facility, schedule, and emergency data entries are currently `DEMO DATA` placeholders.
