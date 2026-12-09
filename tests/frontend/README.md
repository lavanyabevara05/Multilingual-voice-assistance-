# Frontend Tests

Frontend test runner (e.g. Vitest + React Testing Library) is planned for future sprints.

Current verification checks for `frontend/`:
1. `npm run build` — validates Vite bundling, Tailwind CSS compilation, and JSX imports.
2. Manual smoke test of routes (`/`, `/assistant`, `/emergency`, `/about`, `/admin/login`, `/dashboard`).
