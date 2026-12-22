---
name: primevue-migration
description: >-
    Runbook for migrating Everygram from PrimeFlex to Tailwind CSS 4 (Stage 2)
    and transitioning off PrimeVue 3 (Stages 3-4: Nuxt UI decision gate vs.
    PrimeVue 4/5 with design tokens). Use this skill when replacing PrimeFlex
    utility classes, refactoring eg-custom.scss, evaluating Nuxt UI vs.
    PrimeVue 4/5, upgrading/replacing PrimeVue components/themes/pass-through
    props, or replacing deprecated PrimeChart and PrimeImage components.
---

# Everygram UI Layer Migration Runbook (Stages 2–4)

Follow this runbook alongside `docs/plans/tech-stack-upgrade.md` during Stages 2–4 of the Everygram upgrade plan. Keep Stage 2 visually close to the current UI; decide the target component library at the post-Stage-2 Decision Gate before starting Stages 3–4.

## Ground Rules

- Do not change Firestore schemas, Pinia store logic, Cloud Functions, or i18n keys.
- Use deterministic tools first; do not manually rewrite hundreds of files by hand when a CLI codemod applies.
- Work in small, verifiable batches (one component family or layout concern at a time).
- See [component-inventory.md](./references/component-inventory.md) for the exact file-by-file inventory of affected components, DataTables, and `:pt=` usages.

---

## Stage 2: PrimeFlex → Tailwind CSS 4

1. **Install & configure Tailwind CSS 4** (and `tailwindcss-primeui` once ready for PrimeVue 4/5).
2. **Run automated conversion first**:
    - Run PrimeTek's `primeclt pf2tw` across `components/`, `pages/`, and `layouts/` to convert standard PrimeFlex utilities automatically.
3. **Handle remaining non-mapped classes manually**:
    - Audit and replace PrimeFlex grid/form classes that `pf2tw` cannot auto-map (`grid`, `col`, `col-*`, `formgrid`, `field`, etc.).
4. **Decouple `assets/theme/eg-custom.scss`**:
    - Remove `@import '~/assets/theme/primeflex/core/_variables.scss';` and replace `$lg` media queries with standard breakpoints / CSS custom properties.
    - Ensure custom resets (`body`, `h1..p`) respect CSS `@layer` ordering so Tailwind utilities are not overridden.
5. **Remove PrimeFlex**:
    - Delete `assets/theme/primeflex/` and remove its entry from `nuxt.config.ts` `css`.
6. **Verify**:
    - `npm run build`, `npm run typecheck`, `npm run test:unit`.
    - Spot-check mobile & desktop layouts on `/`, `/gears`, `/trips`, `/trip-share/**` via `npm run dev:emulator`.

---

## Decision Gate (Between Stage 2 and Stages 3–4): Nuxt UI vs. PrimeVue 4/5

Before committing to a PrimeVue 3 → 4/5 upgrade, run a **0.5-day POC** (see `docs/plans/tech-stack-upgrade.md`):

- Build 1 representative view (e.g., Notion-style Gear Detail Slideover + Gear List/Table) using **Nuxt UI (v3/v4, Reka UI + Tailwind 4 + TanStack Table)**.
- Compare against PrimeVue 4/5 on: consumer-grade Visual Redesign fit (Flighty/Notion aesthetic, Dark Mode), mobile ergonomics, DataTable/inline-edit ergonomics, SSR behavior, and total migration effort across the 29 components in [component-inventory.md](./references/component-inventory.md).

---

## Stages 3–4 — Option A (Recommended): PrimeVue 3 → Nuxt UI

If the POC confirms Nuxt UI:

1. **Install `@nuxt/ui`** alongside PrimeVue 3 temporarily so migration stays incremental and shippable.
2. **Define Design Tokens**: Map the earth-tone palette (`assets/theme/_eg-colors.scss`) and Dark Mode tokens in Tailwind 4 / `app.config.ts`.
3. **Incremental Component Family Swap** (1 focused batch per PR, referencing [component-inventory.md](./references/component-inventory.md)):
    - Overlays & navigation: `PrimeDialog` → `UModal`, `PrimeSidebar` → `UDrawer`/`USlideover`, `PrimeOverlayPanel` → `UPopover`, `PrimeMenu` → `UDropdownMenu`, `PrimeToast` → `UToast`, `PrimeConfirmDialog` → composable `UModal`.
    - Form controls: `PrimeInputText`, `PrimeTextarea`, `PrimeInputNumber`, `PrimeCheckbox`, `PrimeDropdown` / `PrimeAutoComplete` → `USelect` / `USelectMenu`, `PrimeCalendar` → Reka/Nuxt UI date picker (verify local `YYYY-MM-DD` & timezone).
    - Feedback & misc: `PrimeButton`, `PrimeTag`, `PrimeSkeleton`, `PrimePanel`, `PrimeSelectButton`, `PrimeStepper`, `PrimeImage` → native `<img>`, `PrimeChart` → thin `chart.js` wrapper (or ECharts/SVG for personal stats).
    - Data tables (last, highest risk): migrate the 7 `PrimeDataTable` views to `UTable` (TanStack Table) or responsive Tailwind list rows where better suited on mobile.
4. **Cleanup**: Remove `primevue`, `plugins/primevue.ts`, `assets/theme/theme-base/`, and `assets/theme/themes/mytheme/`.

---

## Stages 3–4 — Option B (Fallback): PrimeVue 3 → 4 / 5

Prefer upgrading straight to PrimeVue 5 (using the 14px compat preset initially if needed) or finishing 3→4→5 on one long-lived branch to avoid double manual QA of all DataTables and locales.

### 1. Theme & CSS Layers

- Convert the earth-tone palette in `assets/theme/_eg-colors.scss` (brown primary `#7e6e58` / `#9d8b73`, blue secondary `#5e7087`, gray text/surface) into a PrimeVue design token preset (`definePreset`).
- Configure `cssLayer` ordering (`tailwind-base, primevue, tailwind-utilities` / Tailwind v4 `@layer`) so Tailwind utilities cleanly override PrimeVue component defaults.
- Remove `@import '~/assets/theme/themes/mytheme/_variables.scss';` from `assets/theme/eg-custom.scss` and delete legacy `assets/theme/theme-base/` & `assets/theme/themes/mytheme/`.
- Evaluate switching `plugins/primevue.ts` to `@primevue/nuxt-module` with `components: { prefix: 'Prime' }` so SSR style injection is handled automatically.

### 2. Batch Component Replacements

Read [component-inventory.md](./references/component-inventory.md) and migrate one component group per focused batch:

1. `PrimeCalendar` → `PrimeDatePicker` (7 usages in 3 files) — verify timezone & date format handling.
2. `PrimeDropdown` → `PrimeSelect` (10 usages in 8 files).
3. `PrimeSidebar` → `PrimeDrawer` (2 usages in 2 files).
4. `PrimeOverlayPanel` → `PrimePopover` (1 usage).
5. `PrimeStepper` → v4/v5 Stepper syntax (`StepList`, `StepPanels`, `Step`, `StepPanel`) (1 file).
6. `PrimeChart` → thin custom `chart.js` Vue component (2 admin chart files).
7. `PrimeImage` → native `<img>` or small wrapper (1 file).

### 3. Pass-Through (`:pt=`) & Custom Overrides

- Audit all 6 `:pt=` usages listed in [component-inventory.md](./references/component-inventory.md) against v4/v5 PT keys (watch for `pc*` nested component keys).
- Check PrimeVue-specific overrides in `assets/theme/eg-custom.scss` (`.p-datatable-hide-thead`, `.p-datatable-left-no-padding`, `.p-selectbutton--stretch`, `.p-inputnumber.text-right`, `.p-tag-primary-light`).

### 4. Mandatory Verification Checklist

- [ ] `npm run typecheck` passes (or shows zero new errors).
- [ ] `npm run build` succeeds cleanly.
- [ ] `npm run test:unit` passes.
- [ ] Manual / browser check on `npm run dev:emulator`:
    - All 7 `PrimeDataTable` views (inline edit, sort, selection, row actions).
    - DatePicker in Trip editor, Trip clone, and Gear editor (check local YYYY-MM-DD & timezone).
    - Locale switching across `en`, `zh-tw`, `ja` (including PrimeVue built-in labels).
    - SSR routes (`/`, `/trip-share/**`, `/trip-og-image/**`) render without hydration or style errors.
