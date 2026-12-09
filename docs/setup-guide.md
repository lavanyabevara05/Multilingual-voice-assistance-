# Setup Guide — Pushkara Mitra

## Prerequisites

- **Node.js** v18+ (tested with v24.14.0) and **npm**
- **Git**
- Optional: **MongoDB** (local instance or MongoDB Atlas URI). The backend starts and serves demo FAQs even without MongoDB.

## 1. Clone the Repository

```bash
git clone https://github.com/lavanyabevara05/Multilingual-voice-assistance-.git
cd Multilingual-voice-assistance-
```

## 2. Backend Setup

```bash
cd backend
cp .env.example .env
npm install
npm run dev
```

On Windows PowerShell, use `Copy-Item .env.example .env` instead of `cp`.

The backend runs on `http://localhost:5000` by default.
Verify health: open `http://localhost:5000/api/health`.

## 3. Frontend Setup

Open a second terminal from the repository root:

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

The Vite dev server runs on `http://localhost:5173` by default.

## 4. Environment Variables

- Never commit `.env` files.
- If `MONGODB_URI` is omitted, the backend runs in **JSON/In-Memory Demo Mode**.
- If `GEMINI_API_KEY`, `BHASHINI_API_KEY`, or `TWILIO_*` keys are omitted, those services stay in **Mock / Demo Mode** without crashing the server.
