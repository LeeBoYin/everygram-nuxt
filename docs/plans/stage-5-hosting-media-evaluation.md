# Stage 5: Hosting & Media Optimization Evaluation

> Status: Completed Assessment (2026-12-17)
> Scope: Current Netlify hosting & Firebase Storage egress baseline, optimization implemented in Stage 5, and concrete trigger thresholds for migrating to Cloudflare Workers/Pages or Cloudflare R2. (No DNS/hosting migration executed in Stage 5.)

---

## 1. Netlify Hosting Baseline & Limitations

| Metric / Capability      | Netlify Free (Starter) Tier                                                       | Current Everygram Impact                                                                                                                                                                                                        |
| :----------------------- | :-------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **Build Minutes**        | 300 min / month                                                                   | Mitigated by `[skip netlify]` on intermediate commits; full Nuxt 4 + Nitro build takes ~2–3 min per deploy.                                                                                                                     |
| **Bandwidth**            | 100 GB / month                                                                    | Low risk at current traffic; static assets are cached on Netlify Edge PoPs.                                                                                                                                                     |
| **Function Invocations** | 125k / month                                                                      | Mitigated for `/trip-share/**` by Stage 5 CDN SWR caching.                                                                                                                                                                      |
| **SSR Function Region**  | Fixed to US East (`us-east-2` / Ohio); custom `nrt` (Tokyo) requires **Pro** plan | **Low–Medium impact**: authenticated routes (`/gears`, `/trips`, `/trip/**`) are `ssr: false` (SPA) and Cloud Functions run in `asia-northeast1` (Tokyo). Public `/trip-share/**` hits US-East only on cache miss/revalidation. |

### Stage 5 Mitigation Implemented

- `/trip-share/**` now sets:
    - `Cache-Control: public, max-age=0, must-revalidate`
    - `Netlify-CDN-Cache-Control: public, s-maxage=60, stale-while-revalidate=300, durable`
    - `Netlify-Vary: query=lang,cookie=i18n_redirected,language`
    - `404` responses return `Cache-Control: no-store` and `Netlify-CDN-Cache-Control: no-store` so newly published trips are never stuck behind a cached 404.
- Warm share links are served directly from nearby Asia PoPs (Tokyo / Taipei) in < 50ms without invoking the US-East SSR function or hitting Firestore.

---

## 2. Cloudflare Workers / Pages Migration Triggers & Checklist

**When to migrate off Netlify Free:**

1. Monthly build minutes consistently exceed **200 / 300 min** (even with `[skip netlify]`).
2. Monthly SSR Function invocations approach **100k / 125k**, or Netlify bandwidth approaches **75 / 100 GB**.
3. Uncached SSR TTFB for first-time visitors in TW/JP becomes a measurable conversion bottleneck on `/` or cold `/trip-share/**` routes.

**Migration Checklist (when triggered):**

- Switch Nitro preset in `nuxt.config.ts` from `netlify` to `cloudflare-module` (Cloudflare Workers with Assets) or `cloudflare-pages`.
- Replace `Netlify-CDN-Cache-Control` / `Netlify-Vary` headers in `pages/trip-share/[id].vue` with Cloudflare Cache Rules (cache key varying on `lang` query param, `i18n_redirected` cookie, and `Accept-Language` or Worker Cache API).
- Verify all SSR routes (`/`, `/trip-share/**`, `/privacy/**`, `/release-notes`) under `wrangler dev` + `npm run test:e2e:public`.
- Update DNS in Cloudflare and remove `[skip netlify]` commit convention.

---

## 3. Firebase Storage Egress & Cloudflare R2 Evaluation

### Current Baseline

- **Firebase Storage Free Tier (Blaze no-cost quota)**: **1 GB / day** (~30 GB / month) download egress, 5 GB stored.
- **Current Gap**: `composables/use-storage.ts` uploads user-generated images (gear photos, trip banners, user avatars) via `uploadBytes(fileRef, file)` without `cacheControl` metadata. New OG images generated in `functions/src/callable-functions/generate-trip-og-image.ts` now set `cacheControl: 'public, max-age=86400'`.
- **Recommended Quick Win (pre-R2)**: When next modifying image upload flows (e.g. Trip Multi-Photos in Product Roadmap), add `cacheControl: 'public, max-age=31536000, immutable'` in `composables/use-storage.ts` for UUID-named immutable uploads so browsers & CDNs do not re-download unchanged images.

### When to Introduce Cloudflare R2 ($0 Egress)

1. Sustained Firebase Storage download egress exceeds **600–700 MB / day** (approaching the 1 GB/day free limit).
2. Before launching high-density photo features (e.g., **Trip Multi-Photos + Gear Tagging Lightbox**), if projected MAU × photo views would exceed 1 GB/day.

**R2 Integration Notes:**

- Keep Firebase Auth + Firestore as the source of truth; issue short-lived presigned PUT URLs from a Cloud Function in `asia-northeast1`, and serve public images via a custom R2 domain behind Cloudflare CDN with immutable caching.

---

## 4. Deprecated Cleanup Follow-Up

- `pages/trip-og-image/[id].vue` (and its `routeRules['/trip-og-image/**']` entry + `tests/e2e/core-flows.spec.ts` check) is **retained temporarily** as a safe fallback while the new Satori-based `generateTripOgImageAndUpdateMeta` is verified in production.
- Once verified in production, remove `pages/trip-og-image/[id].vue`, its `routeRules` entry, and the corresponding E2E check in a small follow-up cleanup PR.
