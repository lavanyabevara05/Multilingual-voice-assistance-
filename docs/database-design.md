# Database Design — Pushkara Mitra

Pushkara Mitra uses **MongoDB with Mongoose** when `MONGODB_URI` is configured, and gracefully falls back to local JSON/in-memory stores for rapid local development when MongoDB is unavailable.

## Collections & Schemas (`backend/models/`)

### 1. `User` (`User.js`)
- `name`: String (required)
- `email`: String (required, unique)
- `passwordHash`: String (required)
- `role`: Enum `['admin', 'volunteer', 'operator']` (default `'volunteer'`)
- `preferredLanguage`: String (default `'en'`)
- `isActive`: Boolean (default `true`)
- `timestamps`: `createdAt`, `updatedAt`

### 2. `FAQ` (`FAQ.js`)
- `question`: String (required)
- `answer`: String (required)
- `category`: Enum `['ghats', 'transport', 'parking', 'facilities', 'medical', 'emergency', 'general']`
- `language`: String (default `'en'`)
- `keywords`: `[String]`
- `translations`: Map of language code -> `{ question, answer }`
- `verified`: Boolean (default `false`)
- `isDemoData`: Boolean (default `true`)
- `sourceNote`: String
- `timestamps`

### 3. `Conversation` (`Conversation.js`)
- `sessionId`: String (required, indexed)
- `language`: String (default `'en'`)
- `channel`: Enum `['web', 'voice', 'whatsapp', 'telephony']` (default `'web'`)
- `messages`: Array of `{ sender: 'pilgrim'|'assistant'|'system', text, translatedText, matchedFaqId, confidence, timestamp }`
- `escalated`: Boolean (default `false`)
- `timestamps`

### 4. `HelpdeskTicket` (`HelpdeskTicket.js`)
- `ticketCode`: String (unique)
- `pilgrimName`: String (default `'Anonymous Pilgrim'`)
- `contactInfo`: String
- `language`: String (default `'en'`)
- `question`: String (required)
- `category`: String (default `'general'`)
- `status`: Enum `['open', 'in_progress', 'resolved']` (default `'open'`)
- `assignedTo`: ObjectId ref `'User'` (optional)
- `resolutionNotes`: String
- `channel`: Enum `['web', 'voice', 'whatsapp', 'telephony']`
- `timestamps`
