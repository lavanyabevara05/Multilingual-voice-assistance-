# Team Contribution Guide — Pushkara Mitra

These responsibilities are initial module assignments for the 5-member team and can be adjusted by team consensus.

## Team Roster & Module Ownership

| Team Member | Assigned Branch | Primary Responsibility | Primary Folders / Files |
| :--- | :--- | :--- | :--- |
| **Hajarabee** | `feature/backend` | Backend core & MongoDB | `backend/config/`, `backend/models/`, `backend/controllers/`, `backend/routes/` |
| **Sudhiksha** | `feature/voice-ai` | AI, speech recognition, translation, multilingual voice | `backend/services/` |
| **Lavanya** | `feature/frontend` | Frontend & UI | `frontend/` |
| **Keerthi** | `feature/communication` | WhatsApp & telephone integrations | `backend/integrations/` |
| **Samatha** | `feature/helpdesk` | FAQ management, helpdesk & admin dashboard | `backend/data/`, helpdesk services (`escalationService.js`, `knowledgeService.js`), `frontend/src/pages/Dashboard.jsx` |

## Collaboration Rules

1. **Stay in Your Module:** Avoid editing files owned by another teammate without discussing it first.
2. **Shared Files Need Coordination:** Coordinate in team chat before editing `backend/app.js`, `backend/server.js`, `frontend/src/App.jsx`, or `package.json`.
3. **Never Commit Directly to `main`:** Always work on your assigned `feature/*` branch and open a Pull Request into `main`.
4. **Never Commit Secrets:** Keep `.env` local; only update `.env.example` if new environment variables are introduced.

## Quick Commands for Every Team Member

```bash
# 1. Clone (first time)
git clone https://github.com/lavanyabevara05/Multilingual-voice-assistance-.git
cd Multilingual-voice-assistance-

# 2. Install dependencies
cd backend && npm install && cd ..
cd frontend && npm install && cd ..

# 3. Create or switch to your feature branch
git fetch origin
git checkout -b <your-feature-branch> origin/main
# (If the branch already exists on remote: git checkout <your-feature-branch>)

# 4. Run backend (Terminal 1)
cd backend
npm run dev

# 5. Run frontend (Terminal 2)
cd frontend
npm run dev

# 6. Push changes & open a Pull Request
git add .
git commit -m "feat(scope): describe your change"
git push -u origin <your-feature-branch>
```
