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

Getting a change into `develop` should be quick; a release to `master` is where everything is checked.

**Before a PR into `develop`** (aim for about a minute):

- Run `npm run test:unit`, plus only the test files that cover what you changed (one file, not the suite).
- Do **not** run `npm test`, the whole `npm run test:functions`, `npm run test:e2e` or a production build "to be safe". CI does that.
- Don't run again what already passed when no file it covers changed.
- For a risky change (Firestore rules, triggers, offline sync, sign-in), also run the matching slow or signed-in test files, and name them in the PR.

**What CI runs** (`.github/workflows/ci.yml`):

| When                                      | Checks                                                                                                                               |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| PR into `develop` (quick)                 | Unit tests, build, JS size, typecheck, public E2E. Rules and fast functions tests only if the PR touches backend or shared code      |
| Push to `develop` (full)                  | Everything, including slow functions tests, a11y, offline start and signed-in E2E. Doesn't block work; fix a failure before new work |
| PR into `master`, push to `master` (full) | The same. `CI result` must be green before merging                                                                                   |

**Before merging `develop` into `master`**: `CI result` is green on the release PR (never merge past a failure or a run in progress), the SSR routes below and the changed features work on the `develop` site, and anything the release deploys (functions, rules) is listed in the PR.

Commands:

- Fast unit tests (<1s): `npm run test:unit`
- Full test suite (requires Java + `firebase-tools`): `npm test` (`test:unit` + `test:rules` + `test:functions`)
- Fast functions tests (about 1 min, requires Java + `firebase-tools`): `npm run test:functions:fast`. One file: `node scripts/emulators.mjs "node --test tests/functions/<file>.mjs"`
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
- **`develop` Netlify deploys are opt-in** (`[context.develop]` `ignore` in `netlify.toml` skips builds by default). Before pushing or merging a change into `develop` that may need a live check, **ask the developer** whether they want to trigger a Netlify build on `develop`. Only include `[deploy netlify]` in the commit message when the developer explicitly chooses yes; never add it automatically.
- Include `[skip netlify]` in intermediate commit messages on refactor branches to conserve Netlify build minutes. Omit `[skip netlify]` only when a Deploy Preview is needed (e.g. stage completion or SSR/Netlify preset checks).
- **PR description format**: When opening or updating a PR, base the description on **all** commits in the PR (not just the latest ones), summarize what changed and why in **plain Traditional Chinese**, and annotate each bullet with its corresponding **short commit hash** (e.g. ``(`a23355d`)``).

### Release to production (`/release`)

Follow this when the developer asks to release `develop` to `master` (`/release` in Claude Code, `.claude/skills/release/SKILL.md`). Netlify's automatic deploy is the normal path; the local upload is only for when the team's build minutes are used up (the legacy Free plan keeps the live site up but stops new builds until the monthly reset).

1. Run the release checks under **Commands & Verification** on the release PR (`develop` into `master`). If the `develop` site cannot build because the minutes are used up, check on a draft deploy instead (steps under **Local build and upload**, from `origin/develop`).
2. **Confirm with the developer before merging**: list what goes live, including functions and rules, and wait for a clear yes. Merging publishes.
3. Merge, then wait for Netlify's production deploy of the merge commit (`netlify api listSiteDeploys`). When it is `ready`, check the SSR routes on `https://everygram.app` and finish.
4. Use the local path **only** when Netlify did not build because the build minutes are used up. A failed build, a deploy still running, or a reason you cannot confirm means stop and report: never upload around a real failure. We have not yet seen how Netlify records a build refused for minutes; the first time, show the developer what you found and add it here.
5. Report which path was used and what was released.

#### Local build and upload

It needs `netlify-cli`, Node 24 and access to the `everygram` Netlify site. Check with `netlify status`. If you are not logged in or have no access, stop and ask the developer; `netlify login` is their step, and tokens never go into the chat. Functions and rules deploy through GitHub Actions at merge time, so do this right away or the live frontend lags behind the backend.

1. Build from a clean checkout of `origin/master`, never from your working folder (it may hold another branch, local changes or a `.env` that would be built in):

    ```bash
    git fetch origin master
    git worktree add --detach ../everygram-release origin/master
    cd ../everygram-release && npm ci
    ```

2. Make a draft deploy (the live site does not change), then check the SSR routes and that real data loads on the draft URL. It uses production data, so only read:

    ```bash
    netlify deploy --build --context production --skip-functions-cache --site everygram
    ```

3. **Confirm with the developer again**, with the draft URL and the check results. Then publish and check the SSR routes on `https://everygram.app`:

    ```bash
    netlify deploy --build --prod --context production --skip-functions-cache --site everygram
    ```

4. Remove the checkout (`git worktree remove --force ../everygram-release`).

## Efficiency & Collaboration Guidelines

- **Deterministic tools first**: for bulk syntax/class migrations (e.g. PrimeFlex → Tailwind), run CLI/codemod tools (`primeclt pf2tw`) first and reserve agent edits for remaining edge cases.
- **Tight scope**: work on one stage or one component group per conversation; fix issues from concrete compiler/test output rather than scanning unrelated files.
- **Skills & Plans**: consult `docs/plans/tech-stack-upgrade.md` for architecture decisions and `.agents/skills/` for phase-specific runbooks (e.g. `primevue-migration` for Stages 2–4).
