# Repository Guidelines

## Project Structure & Module Organization

The frontend is a React 19 and TypeScript single-page application built with Vite. Application code is under `src/`: views and reusable UI live in `src/components/`, API communication in `src/services/`, shared types in `src/types.ts`, and utility functions in `src/utils/`. Static files that must be copied unchanged into the release are in `public/`; this includes the Apache SPA and uploads rules. The cPanel PHP/MySQL API and schema live in `backend-php/`. The generated `dist/` directory is a deployment artifact and must not be edited directly.

## Build, Test, and Development Commands

- `npm install` installs the locked Node dependencies.
- `npm run dev` starts Vite on port 3000 for local frontend work.
- `npm run lint` runs `tsc --noEmit` and is the required type check.
- `npm run build` creates the production bundle in `dist/`.
- `npm run preview` serves the built output for a local smoke check.

Run `npm run lint` and `npm run build` before opening a pull request. The repository has no configured automated test runner; manually verify affected flows, particularly login, contracts, payments, PDF export, and API error states.

## Coding Style & Naming Conventions

Use TypeScript for frontend changes. Match existing two-space indentation, semicolons, and single-quoted imports. Name React components in `PascalCase` (for example, `ContractWizard.tsx`), hooks and functions in `camelCase`, and utility modules with descriptive camel-case names such as `pdfExport.ts`. Keep API request behavior in `src/services/api.ts`; do not embed endpoint calls directly in UI components. Prefer existing types in `src/types.ts` instead of adding untyped data.

## PHP, Security, and Configuration

PHP endpoints in `backend-php/api/` use session authentication and role checks. Keep protected endpoints behind `require_authenticated_user()` or `require_roles()`, return generic production errors, and log detailed server errors instead. Do not commit cPanel database credentials, `.env` files, or generated uploads. Use `.env.example` for frontend configuration examples.

For cPanel releases, upload the *contents* of `dist/` to the domain document root and the selected PHP API files to `api/`. Follow `DEPLOYMENT_CPANEL.md`; do not publish `setup_database.php` or `init_database.php`.

## Commit & Pull Request Guidelines

Recent commits use short imperative subjects such as `Fix contract submission and PDF downloads`. Keep each commit focused. Pull requests should explain the user-facing change, list validation commands run, link the related issue when available, and include screenshots for visible UI changes. Call out database schema or deployment changes explicitly.
