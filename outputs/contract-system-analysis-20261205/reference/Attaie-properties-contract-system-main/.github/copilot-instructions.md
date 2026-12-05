# Copilot instructions for Attaie Properties Contract Manager

## Repository overview

This project is a Vite + React SPA for managing pre-sale apartment contracts, project inventory, payments, and audit workflows. The app is intentionally split between:

- Frontend: `src/` (React + TypeScript)
- Backend: `backend-php/api/` (PHP REST endpoints backed by MySQL)
- Deployment target: standard cPanel hosting, with the React build served from the web root and PHP endpoints under `/api`

The app is not a single-state, single-file project. The important flow is: `src/App.tsx` loads records from the API, keeps them in React state, and passes the selected project/contract/property data to components under `src/components/`.

## Build, lint, and local run commands

From the repository root:

- Install dependencies: `npm install`
- Start the dev server: `npm run dev`
- Build the production bundle: `npm run build`
- Preview the production build locally: `npm run preview`
- Type-check/lint equivalent: `npm run lint` (this runs `tsc --noEmit`)

Test status:

- There is no automated test runner configured in `package.json` (`npm test` is not defined).
- Do not assume a hidden Vitest/Jest setup exists unless it is added explicitly; validate changes with the project’s TypeScript/lint/build checks instead.

## High-level architecture

### Frontend structure

- `src/App.tsx` is the central orchestration layer. It owns main app state for users, contracts, projects, properties, selected tabs, payment modal state, and the core database refresh flow.
- `src/types.ts` defines the canonical domain models: `AuthUser`, `Project`, `Property`, `Contract`, `Payment`, `AuditLog`, and related types. Keep model shapes aligned with this file and the PHP backend.
- `src/services/api.ts` is the shared API layer. It centralizes:
  - base URL resolution via `VITE_API_BASE_URL`, browser override `localStorage['attaie_api_base_url']`, `/api` in production, or `/backend-php/api` in local development
  - safe JSON parsing via `safeFetchJson()`
  - HTML/PHP error detection and user-friendly toast notifications
  - CRUD calls for users/contracts/projects/properties/payments
- `src/components/` holds the feature views. The most important ones are the contract list, wizard, print view, payment workflow, audit trail, project/apartment manager, and login/user-management flows.
- `src/data/initialData.ts` is seed data; use it only for local bootstrapping and fixtures, not as the main runtime source of truth.

### Backend structure

- `backend-php/api/` contains the PHP endpoints used by the frontend (`contracts.php`, `projects.php`, `properties.php`, `payments.php`, `users.php`, `upload.php`, `health.php`, `setup_database.php`, etc.).
- `backend-php/schema.sql` and `backend-php/database_schema.sql` are the canonical database schema files.
- The deployment docs in `BACKEND_SETUP.md` and `DEPLOYMENT_CPANEL.md` describe the intended cPanel layout: the React frontend is served from the document root, while PHP API files live under `/api` and uploaded files are stored under `/uploads`.
- The app expects MySQL-backed persistence; if backend endpoints fail, the frontend shows friendly error notifications instead of crashing.

### Data flow

- The app loads users, contracts, projects, and properties directly from the backend on startup via `refreshFromDatabase()` in `src/App.tsx`.
- State updates typically go through existing API service functions rather than ad hoc fetch calls in components.
- `Contract` and `Property` data are rich domain objects; changes normally require preserving their existing fields and relationships rather than flattening or rewriting them.

## Key conventions specific to this repo

- Prefer the existing `src/services/api.ts` API layer for all fetch logic. This repo intentionally wraps even basic fetch calls in `safeFetchJson()` and trigger-friendly error handling.
- Respect the role model in `src/types.ts`: `admin`, `finance`, and `user`. Permission-sensitive UI is enforced in `src/App.tsx` and should stay aligned with the backend and user roles.
- The app is bilingual (Dari/Persian and English). Keep user-facing strings consistent with the translation layer (`src/i18n.ts` and `src/locales/`). Reuse the existing translation pattern rather than inserting raw text directly in new UI.
- The backend is a PHP/MySQL API, not Firebase or a Node API. If a change touches data access, maintain compatibility with the current PHP endpoint/response shapes.
- cPanel deployment assumptions matter: deployed backend endpoints are under `/api`, and upload storage is under `/uploads`. When debugging local vs hosted behavior, check the API base URL override before assuming the backend is broken.
- Keep `src/types.ts` and the PHP schema in sync when adding or renaming fields. This project’s front-end and backend share strongly typed domain models and database columns.
- Avoid introducing new state management libraries or app-wide patterns that bypass the existing `App.tsx` + service-layer architecture unless the task explicitly requires it.

## Working safely in this repo

- If you need to change API behavior, check both the frontend callsite and the matching PHP endpoint together.
- For UI changes, follow the existing feature organization under `src/components/` instead of creating parallel one-off screens.
- Errors from PHP are expected to be surfaced as structured JSON or HTML; the application intentionally handles HTML/PHP source responses without crashing.
- Local development typically depends on a live PHP backend endpoint; do not assume the UI can run fully offline without the backend configuration described in `BACKEND_SETUP.md`.
