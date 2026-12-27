# Phase 8O Authentication and Security Review

Date: 2026-12-25
Scope: Independent source-level review of authentication, authorization, input validation, error handling, observability/redaction, and secret hygiene in the existing app; safe in-stack hardening applied; major auth redesign **proposed only, not implemented**.

## 1. Current authentication model (source-verified)

| Component | Source | Behavior |
|---|---|---|
| Token signing | `backend/src/utils/jwt.ts:20-32` | `assertSigningSecret()` rejects placeholders (`replace`, `change-me`, `placeholder`, `example`, `your_secret`, `dummy`, `<...>`) and secrets <32 chars; `JWT_EXPIRES_IN` parsed in `backend/src/config/env.ts:46-56` and bounded to ≤30d; HS256 verification. |
| Credentials | `backend/src/controllers/authController.ts:75-83,139` | Login/register return JWT **in JSON body** (mobile/API clients) and set an httpOnly cookie (`clearAuthCookie`, `setAuthCookie`) for browser sessions. |
| Token revocation | `backend/src/models/User.ts` (`tokenVersion`, `select:false`), `authController.ts:233-265`, `authController.ts:267-291` | Password reset `$inc tokenVersion`; logout increments `tokenVersion` for matched token(s). Phase 8O `logout` revokes distinct Bearer **and** cookie tokens when both supplied, always clears cookie, returns idempotent 200. |
| Request auth | `backend/src/middleware/authMiddleware.ts` (Phase 8O dedup) | `authenticateRequest(required)` checks cookie first then `extractBearerToken`, verifies JWT, loads `User.findById(decoded.userId).select('+tokenVersion')`, checks `tokenVersion`, and now sets `req.user = { ...decoded, role: user.role, email: user.email }`. |
| Admin authorization | `backend/src/middleware/authMiddleware.ts` `requireAdmin`, `adminQueryAuth.ts` | Checks `req.user.role === 'admin'`; with live DB role now authoritative, manual DB demotion immediately revokes admin access without waiting for JWT expiry or a `tokenVersion` bump. |
| Admin profile update | `backend/src/controllers/authController.ts:330-390` | Allowlist prevents role/email escalation; `updateProfileSchema` `.strict()`. |
| Frontend gate | `frontend/middleware.ts:11-37`, `frontend/app/api/auth/session/route.ts:22-50`, `frontend/context/AuthContext.tsx` | Server-side `/admin*` gate verifies cookie via Express; `sessionGeneration` guard prevents stale login race; frontend still stores Bearer token in `localStorage` for `fetchApi` (`frontend/lib/api.ts:26-43`). |
| Mobile session | `mobile/context/AuthContext.tsx`, `mobile/services/api/client.ts`, `mobile/constants/market.ts:81-86` | Token in `expo-secure-store` (`rcchs_auth_token`), global 401 unauthorized handler, offline-aware `pendingSessionValidation`, GET-only bounded retries. |
| Admin bootstrap | `backend/src/controllers/authController.ts:393-441`, `backend/src/validators/authValidator.ts:43-51` | `ADMIN_SETUP_SECRET` ≥32 chars + `timingSafeEqual`, single-admin 409 guard; Phase 8O added `.strict()` + length bounds to `seedAdminSchema`. |

## 2. Phase 8O security fixes applied

1. **Live DB role authority (`backend/src/middleware/authMiddleware.ts`)**: closes the Phase 8N/8L residual risk where an admin JWT's `role: 'admin'` claim remained authoritative until expiry after manual DB demotion. Uses the existing `User.findById(...).select('+tokenVersion')` query — no additional DB roundtrip, no API contract change, no new auth flow. Regression assertion added in `backend/src/scripts/testApi.ts` (demote → `/api/admin/stats` and `/api/enquiries` 403 → promote → 200).
2. **Dual-credential logout revocation (`backend/src/controllers/authController.ts`)**: previously `extractBearerToken(...) || req.cookies?.token` revoked only one credential; now both distinct tokens are revoked, while expired/malformed tokens and DB failures never block logout (idempotent 200, static server-side error logs, no client detail leakage). Regression assertion covers two distinct accounts' Bearer + cookie credentials in one logout.
3. **Error/access redaction and correlation (`backend/src/middleware/errorMiddleware.ts`, `backend/src/server.ts`)**: `redactMongoUris` applied to error messages and stacks before logging/responding; `requestId` added to error/404 JSON matching `X-Request-Id`; structured JSON access logs include `requestId` and `path` only (no query strings that could carry tokens/PII); `notFoundHandler` returns static `'Resource not found.'`.
4. **Maintenance-script URI redaction**: `seed.ts`, `migrateLegacyProductPrices.ts`, `databaseBackup.ts`, `testDatabaseBackup.ts` now log `JSON.stringify(redactConnectionError(error))` so Mongo/Mongoose errors echoing credentials cannot leak.
5. **Input validation**: `seedAdminSchema` strict + bounded; explicit ObjectId regex guards on `GET /api/enquiries/:id` and `PATCH /api/enquiries/:id/status` (`backend/src/controllers/enquiryController.ts`).
6. **Observability/lifecycle**: 9 compound indexes added for hot query filters; graceful `SIGTERM`/`SIGINT` shutdown (`backend/src/server.ts`); centralized `feedbackLimiter`.

## 3. Validation and error-handling posture

- **Body validation:** `backend/src/middleware/validate.ts:4-25` Zod `parseAsync(req.body)` → 400 `{success:false,message:'Validation failed',errors:[{field,message}]}`; strict schemas in `authValidator.ts`, `categoryValidator.ts`, `productValidator.ts`, `feedbackValidator.ts`, partial update schemas; `enquiryValidator.ts` phone/PIN/GSTIN validation.
- **Query/params validation:** `backend/src/utils/queryParams.ts:9-124` scalar-only `getScalarQueryParam` rejects arrays/operator objects (paired with Express extended query parser intentionally enabled and asserted in `backend/src/scripts/testApi.ts:239-242,1019-1090,1571-1581`); enum/CSV whitelists, bounded pagination, escaped `$regex`; Phase 8O added explicit ObjectId guards on two enquiry routes.
- **Centralized error handling:** `backend/src/middleware/errorMiddleware.ts` maps duplicate key `11000`→409, `CastError`→400, Mongoose `ValidationError`→400, production 5xx masked; malformed JSON → 400 via `http-errors`; 404 static message + `requestId`.
- **Upload safety:** `backend/src/middleware/fileUpload.ts` (multer memoryStorage, 5 MB single image / 1 MB CSV, 413 on oversize, 400 on bad form), `backend/src/services/images/productImageService.ts:43-66` magic-byte detection, 415 unsupported type.
- **Frontend/mobile UX:** `frontend/app/products/page.tsx` and `frontend/app/categories/[slug]/page.tsx` Phase 8O error banners with Retry; `mobile/components/common/StateViews.tsx` + `mobile/services/api/client.ts` normalized `ApiError` kinds.

## 4. Secret hygiene (fresh Phase 8O check)

- Tracked-file secret scan (`git grep` across `.ts/.tsx/.js/.mjs/.json/.md`, excluding lockfiles) found **0 real secrets**; the single match is a documented placeholder URI in `DEPLOYMENT_GUIDE.md:109` (`mongodb+srv://<user>:<password>@<host>/<database>...`).
- `.gitignore:21-25` and `mobile/.gitignore:35-39` ignore `.env`, `.env.*` (except `.env.example`/`.env.staging.example`), `*.pem`, keystores, APKs, uploads and local DB dirs. Local sensitive files (`backend/.env`, `frontend/.env.local`, `mobile/.env`, `mobile/android/keystore.properties`, `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk`, `mongodb_data/storage.bson`, untracked generated `mobile/.expo-export-check/`) remain untouched and excluded from publication.
- Production dependency audits (`npm --prefix {backend,frontend,mobile} audit --omit=dev`): **0 vulnerabilities each (0/0/0)**.

## 5. Major auth migration — design only (NOT implemented)

Deferred pending supervisor/owner approval (see `PHASE_8O_SUPERVISOR_DISCUSSION_ITEMS.md` and prior `PHASE_8L_AUTHENTICATION_MIGRATION_PROPOSAL.md`, `PHASE_8N_AUTHENTICATION_MIGRATION_DECISIONS.md`):

1. **Refresh-token rotation + session records:** Mongo `Session` collection with hashed refresh tokens, rotation on every refresh, reuse detection, per-device revocation, bounded expiry; short-lived access tokens (e.g. 15–30 min).
2. **HttpOnly cookie migration + CSRF:** move browser authentication exclusively to `HttpOnly; Secure; SameSite=Lax/Strict` cookies; remove JWT from login/register JSON bodies and frontend `localStorage`; add CSRF token / origin checks for state-changing cookie-authenticated requests; mobile uses SecureStore refresh-token flow with explicit opt-in.
3. **Consistent credential semantics:** separate cookie and Bearer credential selection in `authMiddleware` with explicit precedence policy; rate-limit `/api/auth/logout` and `/api/auth/seed-admin` appropriately.
4. **Rollout/rollback:** dual-read/dual-write transition window, mobile client version gate (staging + physical-device QA before disabling body tokens), owner-approved staging verification, and signing-key/rotation policy.

**No part of this migration was implemented in Phase 8O.** The live-DB role fix and dual-credential logout are narrow backward-compatible mitigations inside the existing `tokenVersion` design.

## 6. Residual risks (honest)

- Access tokens remain long-lived (≤30d) until rotation migration is approved; `tokenVersion` only changes on logout, password reset, or explicit admin action.
- Browser frontend still holds a Bearer token in `localStorage` (`frontend/lib/api.ts`, `frontend/context/AuthContext.tsx`) and relies on server-side `/admin/*` middleware gate; XSS exposure remains until HttpOnly-only migration.
- In-memory rate limiters are not shared across instances; `TRUST_PROXY_HOPS=0` remains until Render proxy topology is verified.
- `autoIndex` is disabled in production; new compound indexes require an approved production index rollout step.
- No physical Android device QA; Android release-signing guard not execution-tested; no staging or production resources provisioned/verified.

## 7. Fresh Phase 8O security-relevant verification

Backend build 0, API **145 PASS/0 FAIL** (including 3 new Phase 8O assertions), backup test PASS (redaction path exercised), frontend 9/0 + build 0, mobile 8/0 + typecheck/lint 0 errors, Expo staging export 0, isolated Render `build:render` 0, audits 0/0/0, tracked secret scan clean. Full commands in `PHASE_8O_TESTING_AND_REGRESSION_REPORT.md`. **No production-readiness claim.**
