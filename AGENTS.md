# Everygram — Project Rules & Agent Guide

## Tech Stack & Architecture

- **Frontend**: Nuxt 4 (`master` branch, root directory layout — do **not** migrate to `app/` unless explicitly asked), Vue 3 (`<script setup>`), Pinia 4 setup stores, `@nuxtjs/i18n` 10 (`en`, `zh-tw`, `ja`), Netlify hybrid SSR/SPA (`routeRules` in `nuxt.config.ts`).
- **UI Layer (under staged refactor)**: Currently PrimeVue 3 + custom SASS theme + PrimeFlex SCSS; migrating to Tailwind CSS 4 first (Stage 2), followed by a Decision Gate to adopt **Nuxt UI (Recommended)** or upgrade to **PrimeVue 4/5** (see `docs/plans/tech-stack-upgrade.md`).
- **Backend**: Firebase 13 (Auth, Firestore, Storage, App Check) + Cloud Functions in `functions/` (Node 24, separate `package.json` & `tsconfig.json`). Staying on Firebase long-term; follow the Firestore guardrails in `docs/plans/tech-stack-upgrade.md` when adding new Roadmap collections/media.

## Hard Boundaries

- **Do not modify** Firestore data schemas, `firestore.rules`, `storage.rules`, Cloud Functions (`functions/**`), Pinia store contracts, or i18n keys during UI/dependency upgrades unless explicitly requested.
- **Keep technical upgrades separate from visual redesigns**: during upgrade stages, preserve existing layout and behavior; do not restyle pages unless the task asks for design updates.
- **No unrequested extended changes without confirmation**: limit edits strictly to the scope the user asked for. If a related UI, state, or design adjustment seems worthwhile, explain the proposed change and its impact and ask for confirmation before editing. When finished, list every file and behavior changed.
- **Never commit secrets** or real Firebase Admin SDK keys (`functions/src/everygram-firebase-adminsdk.json` is git-ignored; emulators generate a throwaway key via `scripts/emulators.mjs`).
- **All PrimeVue components** use the `Prime*` prefix registered centrally in `plugins/primevue.ts` (or `@primevue/nuxt-module` with `prefix: 'Prime'` after migration).

## Commands & Verification

Run the lightest relevant checks after edits:

- Fast unit tests (<1s): `npm run test:unit`
- Full test suite (requires Java + `firebase-tools`): `npm test` (`test:unit` + `test:rules` + `test:functions`)
- Playwright public SSR smoke tests (no Java required): `npm run test:e2e:public`
- Playwright full E2E smoke tests (requires Java + `firebase-tools` + Chromium): `npm run test:e2e`
- TypeScript check: `npm run typecheck`
- Production build: `npm run build`
- Cloud Functions build & shared constants sync: `npm --prefix functions run build`
- Local dev against emulators (no real Firebase project needed): `npm run emulator` + `npm run dev:emulator`

Key SSR routes that must stay healthy on build / Netlify Deploy Preview:

- `/`, `/trip-share/**`, `/trip-og-image/**`, `/privacy/**`, `/terms/**`, `/release-notes`

## Git & Netlify Quota Rules

- `master` is the production branch and `develop` is the development/staging integration branch (with Netlify branch deploys). Create stage/feature branches from `develop`, open PRs into `develop`, and merge `develop` into `master` when releasing to production. Never commit directly to `master`.
- Include `[skip netlify]` in intermediate commit messages on refactor branches to conserve Netlify build minutes. Omit `[skip netlify]` only when a Deploy Preview is needed (e.g. stage completion or SSR/Netlify preset checks).
- **PR description format**: When opening or updating a PR, base the description on **all** commits in the PR (not just the latest ones), summarize what changed and why in **plain Traditional Chinese**, and annotate each bullet with its corresponding **short commit hash** (e.g. ``(`a23355d`)``).

## Efficiency & Collaboration Guidelines

- **Deterministic tools first**: for bulk syntax/class migrations (e.g. PrimeFlex → Tailwind), run CLI/codemod tools (`primeclt pf2tw`) first and reserve agent edits for remaining edge cases.
- **Tight scope**: work on one stage or one component group per conversation; fix issues from concrete compiler/test output rather than scanning unrelated files.
- **Skills & Plans**: consult `docs/plans/tech-stack-upgrade.md` for architecture decisions and `.agents/skills/` for phase-specific runbooks (e.g. `primevue-migration` for Stages 2–4).
