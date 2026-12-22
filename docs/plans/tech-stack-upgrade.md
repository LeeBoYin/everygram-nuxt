# Everygram Tech Stack Upgrade Plan & Architecture Decisions

> Status: Active (Updated: 2026-12-17)
> Scope: Technical architecture decisions, staged frontend/UI migration roadmap, backend guardrails, and sharing/infrastructure upgrades aligned with the Everygram Product Roadmap.

## 1. Product Positioning & Cost Constraints

Architecture decisions are anchored to Everygram's product positioning:

- **Product focus**: High-craft personal lightweight-packing tool (Flighty / Notion aesthetic) + polished public sharing designed to bridge cleanly to external social platforms (IG, Threads, Facebook, LINE, etc.).
- **Non-goals (avoid over-engineering)**: No heavy in-app social graph (comments, followers, feeds, subscriptions) and no multi-user real-time collaborative trip editing (`participant` / `co-owner` deprioritized due to high adoption friction). In-app social interactions stay lightweight (Public Profile + Bookmarks).
- **Budget**: Optimize for **$0/mo** on free tiers while user volume is small; target **≤ $25/mo** once DAU/MAU grows and modest sponsorship/donation revenue arrives.

---

## 2. Architecture Decisions Summary

| Layer                         | Decision                                                                                                                                                                                      | Rationale                                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Frontend Framework**        | **Keep Nuxt 4 + Vue 3 + Pinia 4 + `@nuxtjs/i18n`**                                                                                                                                            | Hybrid SSR/SPA (`routeRules`) fits private SPA + public SEO/OG split. Already upgraded; switching frameworks yields zero product value.                                                                                                                                                                                                                                        |
| **CSS / Utility Layer**       | **Migrate PrimeFlex → Tailwind CSS 4** (Stage 2)                                                                                                                                              | Required groundwork regardless of UI library; unlocks bespoke layouts (Trip Header redesign, Photo Tagging Lightbox, Flighty stats, Visual Redesign).                                                                                                                                                                                                                          |
| **UI Component Library**      | **Decision Gate after Stage 2: Nuxt UI (Recommended) vs. PrimeVue 4/5**                                                                                                                       | Everygram uses 29 PrimeVue components (only 7 `DataTable`s are heavy). Before spending weeks upgrading PrimeVue 3 → 4/5 and fighting `.p-*` styling during Visual Redesign, run a 0.5-day POC with **Nuxt UI (v3/v4, Reka UI + Tailwind 4 + TanStack Table)** — native Nuxt 4, consumer SaaS aesthetic, built-in `USlideover`, `UDrawer`, `USelectMenu`, Dark Mode, Zod forms. |
| **Backend & Database**        | **Stay on Firebase** (Firestore + Auth + Storage + Cloud Functions v2)                                                                                                                        | Free Blaze quota runs at $0/mo without free-tier pausing (unlike Supabase free tier). Without a heavy social graph or multi-user co-editing, Firestore handles all planned personal + light-sharing features well when paired with the guardrails in Section 4.                                                                                                                |
| **Personal Analytics Charts** | **Client-side computation**; keep Chart.js for Admin, evaluate **ECharts / Unovis / custom SVG** for Flighty-style user stats                                                                 | Zero extra Firestore reads/backend cost; higher visual polish than default Chart.js.                                                                                                                                                                                                                                                                                           |
| **OG & Share Card Pipeline**  | **Replace Puppeteer Chromium with Satori / `nuxt-og-image`** (Stage 5)                                                                                                                        | Eliminates 2 GiB RAM headless browser Function + live-site loopback; enables <200ms OG rendering and lays the foundation for future 9:16 IG Story / Annual Gear Passport cards.                                                                                                                                                                                                |
| **Hosting & Media Delivery**  | **Add `/trip-share/**` edge caching (`swr`)**; evaluate **Netlify → Cloudflare Workers/Pages**; keep Firebase Storage initially and switch to **Cloudflare R2** only if egress nears 1 GB/day | Protects Firestore free-tier reads on viral shares, removes `[skip netlify]` build-minute constraints, and keeps infra simple until traffic justifies R2.                                                                                                                                                                                                                      |

---

## 3. Staged Upgrade Roadmap

### Stage 0: Safety Net — ✅ Done

- CI, `nuxt typecheck`, Playwright public SSR & emulator E2E smoke tests, local Firebase Emulators, and `AGENTS.md` / skill setup.

### Stage 1: Core Framework & Dependency Baseline — ✅ Done

- Nuxt 4 upgrade (root directory layout retained), Pinia 4, `@nuxtjs/i18n` 10, `@nuxt/fonts`, Netlify Functions 2.0 preset (Node 24), Firebase 13 + Cloud Functions v2 upgrades.

### Stage 2: PrimeFlex → Tailwind CSS 4 — ✅ Done

- Install & configure Tailwind CSS 4.
- Run deterministic conversion (`primeclt pf2tw`) across `components/`, `pages/`, and `layouts/`, then manually migrate grid/form classes (`grid`, `col-*`, `formgrid`, `field`, etc.).
- Decouple `assets/theme/eg-custom.scss` from PrimeFlex variables and enforce `@layer` ordering.
- Remove `assets/theme/primeflex/` and verify build, typecheck, unit tests, and visual parity.
- Detailed runbook: `.agents/skills/primevue-migration/SKILL.md`.

### Decision Gate (0.5-day POC): Nuxt UI vs. PrimeVue 4/5 — ✅ Done (Selected Path A: Nuxt UI)

Right after Stage 2 (before touching PrimeVue 3):

- Build a focused 0.5-day POC of **1 representative view** (e.g., Notion-style Gear Detail Slideover + Gear List/Table) using **Nuxt UI (v3/v4)**.
- Evaluate: visual craft for earth-tone Visual Redesign + Dark Mode, mobile ergonomics, inline editing / table UX, bundle/SSR behavior, and migration effort across the 29 components in `.agents/skills/primevue-migration/references/component-inventory.md`.
- Lock in **Path A (Nuxt UI — Recommended)** or **Path B (PrimeVue 4/5 — Fallback)**.

### Stages 3–4: UI Component Library Migration & Design System Foundation — ✅ Done

- **Path A (Selected — Nuxt UI)**:
    - Install `@nuxt/ui` alongside PrimeVue 3 temporarily; migrate component families in small verifiable PRs (Overlays/Dialogs/Drawers → Form Controls/Inputs/Selects → Menus/Buttons/Tags → 7 DataTables via `UTable`/TanStack Table or responsive Tailwind list rows).
    - Define the new earth-tone design tokens & Dark Mode readiness directly in Tailwind 4 + Nuxt UI config, then remove `primevue`, `assets/theme/theme-base/`, and `assets/theme/themes/mytheme/`.
    - Optionally replace `@vuelidate/core` with Zod + Nuxt UI Form validation as forms are touched.
- **Path B (Fallback — PrimeVue 4/5)**:
    - Follow the PrimeVue 3 → 4/5 section in `.agents/skills/primevue-migration/SKILL.md` (`definePreset`, `@primevue/nuxt-module`, component renames, `:pt=` audit, DataTable QA).

### Stage 5: Shareability & Infrastructure Upgrades — ✅ Done

1. **Replace Puppeteer OG image generation** (`functions/src/callable-functions/generate-trip-og-image.ts` & `functions/src/utils/render-trip-og-image.ts`):
    - Migrated from `puppeteer-core` + `@sparticuz/chromium` (`2GiB`, `concurrency: 1`, live-site loopback) to `satori` + `@resvg/resvg-js` + `sharp` (`512MiB`, `concurrency: 4`) for fast 1200×630 JPEG OG images with a reusable variant structure for future 9:16 social share cards.
2. **Public Share Caching (`/trip-share/**`)**:
    - Configured `Netlify-CDN-Cache-Control` (`s-maxage=60, stale-while-revalidate=300, durable`), `Netlify-Vary` (locale query/cookie/language), and `no-store` for 404 responses in `nuxt.config.ts` and `pages/trip-share/[id].vue`.
3. **Hosting & Media Optimization (Evaluated & Documented)**:
    - Documented Netlify Free vs. Cloudflare Workers/Pages migration thresholds and Firebase Storage egress vs. Cloudflare R2 thresholds in `docs/plans/stage-5-hosting-media-evaluation.md`.

---

## 4. Firebase / Firestore Guardrails for Roadmap Features

Before implementing the new Product Roadmap features on Firebase, follow these 4 guardrails to avoid hitting Firestore limits or unnecessary costs:

1. **Protect the 1 MiB Document Limit (`userGears` & `trip`)**:
    - **Never** embed Trip Multi-Photos, Gear Tags, Bookmarks, or Gear Kits inside `trip/{tripId}` or `userGears/{uid}`.
    - Store Trip Photos & Gear Tags in a dedicated collection (e.g., `tripPhoto/{photoId}`) with `ownerUid`, `tripId`, and a denormalized `gearIds: string[]` array to support `array-contains` reverse lookup for "裝備被 tag 的照片總覽".
    - Add a telemetry check in `/admin` monitoring the maximum byte size of `userGears/{uid}` documents (alert threshold: **500 KB**).
2. **Use Flat `ownerUid` on Public & Indexed Collections**:
    - Dynamic map keys (`role.{uid}`) cannot be combined into static composite indexes with `orderBy('published', 'desc')`.
    - Add a flat `ownerUid: string` field to `tripShare` (with a one-time backfill) and all new collections (`tripPhoto`, etc.) to cleanly support Public Profile (`/u/[uid]`) queries.
3. **Avoid Recursive Thumbnail Triggers on New Photo Features**:
    - For new Trip Multi-Photos, compress two sizes on the client (`compressorjs` / Canvas: display max 1600px + grid thumbnail ~480px) before upload, and set `Cache-Control: public, max-age=31536000, immutable` on immutable Storage objects.
    - This avoids Cloud Function `sharp` cold starts, eliminates self-triggering Firestore loops, shows thumbnails immediately, and sharply cuts Storage bandwidth.
4. **Keep `compute-stats.ts` Simple Until Scale Requires It**:
    - The current full-collection scan in `functions/src/admin/compute-stats.ts` (manual refresh + monthly cron) is inexpensive below ~3,000–5,000 users. Defer incremental/BigQuery stats refactoring until user growth warrants it.
