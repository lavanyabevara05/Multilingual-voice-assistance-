# Presentation Notes — Pushkara Mitra

## 1. Title & Tagline
- **Pushkara Mitra** — *Every Pilgrim. Every Language. One Assistant.*
- Built for **Godavari Pushkaralu 2027**

## 2. Why It Matters
- Millions of pilgrims travel across state and linguistic boundaries.
- Essential queries (ghats, water, toilets, medical aid, transport, emergencies) must be answered in a pilgrim's native language—via text, voice, or phone.

## 3. Architecture Highlights
- **Frontend:** React + Vite + Tailwind CSS with language selector, voice recorder (Web Speech API + graceful fallback), audio player, emergency page, and admin dashboard.
- **Backend:** Modular Express REST API with MongoDB/Mongoose and zero-config JSON demo fallback.
- **Truthfulness & Safety:** Retrieval-first FAQ answering; zero AI hallucination on festival facts; immediate human helpdesk escalation when verified answers are unavailable.
- **Extensibility:** Modular slots for BHASHINI speech/translation, Gemini grounding helper, Twilio WhatsApp Sandbox, and Twilio Voice IVR.

## 4. Team Ownership
- **Hajarabee:** Backend & MongoDB
- **Sudhiksha:** AI, Speech & Translation
- **Lavanya:** Frontend & UI
- **Keerthi:** WhatsApp & Telephony
- **Samatha:** FAQ Data, Helpdesk & Admin Dashboard
