# Contributing to Pushkara Mitra

Thank you for contributing to **Pushkara Mitra – Every Pilgrim. Every Language. One Assistant.**

Please follow this workflow so all five team members can collaborate cleanly without overwriting each other's work.

## Branch Strategy

- `main` — Stable integration branch. **Never commit directly to `main`.**
- `feature/backend` — Backend core, MongoDB models, controllers, routes (Owner: **Hajarabee**)
- `feature/voice-ai` — AI, speech recognition, translation, multilingual voice services (Owner: **Sudhiksha**)
- `feature/frontend` — React + Vite UI, components, pages, services (Owner: **Lavanya**)
- `feature/communication` — WhatsApp & telephony integrations (Owner: **Keerthi**)
- `feature/helpdesk` — FAQ data management, helpdesk escalation, admin dashboard (Owner: **Samatha**)

## Step-by-Step Workflow

1. **Clone the repository**
   ```bash
   git clone https://github.com/lavanyabevara05/Multilingual-voice-assistance-.git
   cd Multilingual-voice-assistance-
   ```

2. **Switch to your assigned feature branch**
   ```bash
   git fetch origin
   git checkout <your-feature-branch>
   # If the branch does not exist locally yet:
   # git checkout -b <your-feature-branch> origin/main
   ```

3. **Pull the latest changes**
   ```bash
   git pull origin main
   ```

4. **Work on your assigned module**
   - Keep edits within your module's directories whenever possible.
   - Coordinate with the module owner before editing shared files (`backend/app.js`, `frontend/src/App.jsx`, `package.json`).

5. **Commit changes with meaningful messages**
   ```bash
   git status
   git add <files>
   git commit -m "feat(module): concise summary of change"
   ```
   Never stage `.env` files, API keys, or `node_modules/`.

6. **Push the feature branch**
   ```bash
   git push -u origin <your-feature-branch>
   ```

7. **Create a Pull Request into `main`**
   - Open a PR on GitHub targeting `main`.
   - Complete the Pull Request template checklist.

8. **Wait for review and testing before merging**
   - Ensure `npm run build` (frontend) and backend health/tests pass before merging.
   - Never force-push or rewrite Git history on shared branches.
