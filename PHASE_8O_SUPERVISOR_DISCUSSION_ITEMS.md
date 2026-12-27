# Phase 8O Supervisor Discussion Items

Date: 2026-12-25
Purpose: Present major architecture, security, release-scope, and cleanup suggestions for **team/supervisor discussion before implementation**. **None of the items below was implemented in Phase 8O.** All Phase 8O code changes were narrow, backward-compatible, in-stack fixes documented in `PHASE_8O_MISSING_REQUIREMENTS_IMPLEMENTATION_REPORT.md`.

## Decision summary (one recommendation per item)

| ID | Topic | Recommendation | Owner decision needed |
|---|---|---|---|
| D1 | Auth migration (refresh rotation, HttpOnly cookie + CSRF, remove body tokens/localStorage) | Approve design + staged rollout after staging infra and mobile client gate | Yes |
| D2 | Production MongoDB index deployment | Approve runbook for the 9 new compound indexes (`autoIndex` off in production) | Yes |
| D3 | Shared rate-limit store & `TRUST_PROXY_HOPS` | Approve Redis/shared store for multi-instance; verify Render proxy hops before setting `1` | Yes |
| D4 | Search strategy (`$regex` vs text/Atlas Search) | Approve indexed search migration if catalogue grows | Yes |
| D5 | Production backup/DR | Approve Atlas backup/PITR + production restore drill; current tool is loopback/`*test`-only | Yes |
| D6 | Duplicate configs / legacy mobile tree / unused deps | Approve cleanup PR scope (no deletions in Phase 8O) | Yes |
| D7 | Frontend deduplication & server-component strategy | Approve refactor scope for catalog pages and shared UI primitives | Yes |
| D8 | Response envelope & full Zod query/params schemas | Approve contract versioning across 36 routes | Yes |
| D9 | Logging/PII policy & analytics consent | Approve structured logging standard, morgan PII rules, GA consent | Yes |
| D10 | Release scope & staging publication | Select exact files/commits to publish; approve staging provisioning | Yes |

---

## D1. Major authentication migration (highest priority discussion)

**Current state (source-verified):** `backend/src/controllers/authController.ts:75-83,139` returns a JWT in login/register JSON bodies and also sets an httpOnly cookie; `frontend/lib/api.ts:26-43` + `frontend/context/AuthContext.tsx` store the Bearer token in `localStorage`; `mobile/context/AuthContext.tsx` stores it in `expo-secure-store`; `backend/src/middleware/authMiddleware.ts` uses `tokenVersion` for revocation and (as of Phase 8O) live DB `role`/`email` authority; `JWT_EXPIRES_IN` is bounded ≤30d and `assertSigningSecret()` rejects placeholders.

**Why discuss before coding:** touching token issuance, storage, CSRF, and mobile client version compatibility is a cross-cutting breaking change affecting browser, Express, and Expo clients; requires staging + physical-device QA and a rollback plan.

**Proposed design (no implementation):**
1. Short-lived access token (15–30 min) + opaque hashed refresh token stored in a Mongo `Session` collection with rotation on every use, reuse detection, per-device revocation, and bounded lifetime.
2. Browser: HttpOnly + Secure + SameSite cookie for both access/refresh, CSRF double-submit or synchronizer token + origin check on all state-changing cookie-authenticated routes; remove JWT from login/register JSON bodies and remove `localStorage` storage in `frontend/context/AuthContext.tsx`.
3. Mobile: SecureStore refresh-token flow with explicit opt-in, no plaintext JWT in app state; handle offline session validation (`mobile/context/AuthContext.tsx:61-104`).
4. Transition: dual-read/dual-write window, feature flag, mobile minimum-version gate, staging verification, then disable body tokens; define signing-key rotation and admin revocation policy.

**Phase 8O narrow mitigations already applied (not the migration):** live DB role in `authMiddleware.ts`, dual-credential logout revocation in `authController.ts`, strict `seedAdminSchema`.

## D2. Production index deployment

`backend/src/config/db.ts:22-24` (`shouldAutoCreateIndexes`) disables `autoIndex` in production unless `APP_ENVIRONMENT=staging`. Phase 8O added 9 compound indexes in `backend/src/models/{Category,Enquiry,Product,User}.ts` supporting existing query shapes. In production these will **not** be created automatically. Decide: approved `createIndexes` migration runbook executed against staging first, with rollback/performance review, or Atlas UI index review. Existing unique/TTL indexes (`email`, `slug`, `sku`, `tokenHash`, `expiresAt`) also need explicit production confirmation.

## D3. Rate limiting and proxy trust

`backend/src/middleware/rateLimiter.ts` uses in-memory `express-rate-limit` (now with centralized `feedbackLimiter`); `backend/src/config/env.ts:38-44` bounds `TRUST_PROXY_HOPS` to `0|1|2` with default `0`. For multi-instance Render/other hosting, in-memory counters are per-instance and `req.ip` is the direct peer unless proxy hops are verified. Decide shared store (Redis/Upstash or Mongo-backed) policy, public read-route limits, and whether to rate-limit `/api/auth/logout` and `/api/auth/seed-admin`; verify actual proxy hop count on staging before changing `TRUST_PROXY_HOPS` from `0`.

## D4. Search performance

`backend/src/controllers/productController.ts:197-205` and `enquiryController.ts:210-218` use escaped case-insensitive `$regex`, which does not use the `Product.ts:166` compound text index. Current inputs are length-capped and regex-escaped (safe from operator injection), but scale is limited. Decide whether to migrate to indexed text search / Atlas Search when catalogue volume grows, including relevance and still-safe query validation.

## D5. Production backup / disaster recovery

`backend/src/scripts/databaseBackup.ts` is intentionally restricted to loopback MongoDB and local `*test` / `*restore_test` databases (`:45-66,355-371,425-445`) and creates unique indexes after bulk inserts (`:459-470`), so a duplicate can leave a partially restored DB. It is **not** an Atlas/DR client. Decide production Atlas backup tier, PITR window, restore drill cadence, target-database verification, and atomic rollback requirements before any production data exists.

## D6. Repository cleanup (not executed — preservation rule)

Source-confirmed duplicates/legacy artifacts still present:
- `frontend/tailwind.config.js` and `frontend/tailwind.config.ts` (near-identical), root `tailwind.config.js`, root `postcss.config.js` vs `frontend/postcss.config.js`.
- `mobile/App.tsx`, `mobile/index.ts`, `mobile/src/**` (13 tracked files): legacy React Navigation tree unreferenced by active `expo-router/entry` app (`mobile/app/**`, `mobile/package.json:5`).
- Unused frontend dependencies `clsx`, `tailwind-merge`, `zod` (`frontend/package.json:19,24-25`); both Expo Router and React Navigation packages in `mobile/package.json:5-26`; unusual `"retail-counter-cash-handling-supplies-monorepo": "file:.."` linkage.
- `frontend/lib/market.ts:1-7` imports `../../backend/src/config/market` (frontend→backend source coupling).
- `mobile/AGENTS.md` documents stale `src/app/` routes / `npx|bunx` commands.

**No deletions, moves, package-lock changes, or installs were performed in Phase 8O.** Decide a dedicated cleanup PR with owner approval on which config is authoritative, whether to deprecate `mobile/src/**`, and whether to introduce a shared package for `market` config.

## D7. Frontend deduplication and rendering strategy

`frontend/app/products/page.tsx` and `frontend/app/categories/[slug]/page.tsx` duplicate ~300 lines of filter/sort/pagination/drawer/grid logic; forms across auth/admin/enquiry lack shared Button/Input primitives; admin modals lack dialog semantics/focus trap; desktop category nav in `frontend/components/layout/Navbar.tsx:205-235` is a single non-wrapping row; catalog/detail/admin pages are CSR-heavy. Decide whether to extract a shared catalog component/hook first (lower risk) or also move catalog/detail pages toward server components (larger SEO/perf refactor). Phase 8O only added error banners, accessible names/labels, and removed two unused declarations.

## D8. Response envelope and full query/params validation

Backend responses are mostly `{success,message,data}` but health endpoints (`backend/src/server.ts:68-108`) and several GET controllers omit `message`; CSV header errors were normalized in Phase 8O to `{field,message}[]` matching `validate.ts`; `backend/src/middleware/validate.ts:7` currently validates `req.body` only while query/params use `queryParams.ts` + ad hoc ObjectId checks. Decide whether to standardize the full response envelope and introduce Zod schemas for `req.query`/`req.params` on all 36 routes (breaking-change risk for existing clients).

## D9. Logging, PII, and analytics policy

Phase 8O aligned error/404 JSON with `X-Request-Id` and made access logs structured JSON with `requestId` + path-only (no query strings), and redacted MongoDB URIs in errors/maintenance scripts. Decide: unify remaining plain-text logs (`backend/src/config/db.ts`, `backend/src/services/email/emailService.ts:176`, `backend/src/scripts/*`), define what request/body fields may be logged in production, and set GA4 consent/privacy policy (`frontend/app/layout.tsx` mounts `GoogleAnalytics` globally but scripts are inert until `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set).

## D10. Release scope, staging, and publication

At Phase 8O start the worktree had 154 non-ignored porcelain entries (74 modified tracked + 80 untracked path entries; 130 individual untracked files; 177 tracked repo files), growing to 159 entries after Phase 8O source edits plus 6 new Phase 8O reports. No commits, staging, pushes, deploys, or cloud provisioning were performed; ignored local sensitive files (`.env` files, `mobile/android/keystore.properties`, existing APK, `mongodb_data/`) and untracked generated `mobile/.expo-export-check/` remain untouched and must be excluded from publication.

Decide:
1. Which implementation files vs internal audit reports belong in the release commit(s).
2. Whether staging infrastructure (separate Atlas cluster `retail_cash_supplies_staging`, Render service, Vercel preview, Expo staging profile with real staging API host) may be provisioned, and who supplies secrets/hosts.
3. Explicit go/no-go on real provider activation, production deployment, and physical Android device QA.

## Required final decision

Phase 8O final decision is **B. READY FOR OWNER REVIEW OF THE RELEASE SCOPE** — local build/test regressions pass and sensitive files are excluded, but no staging infrastructure has been provisioned or verified, major architecture items above need team discussion/approval, and this is **not** a production-readiness claim.
