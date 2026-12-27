# Phase 8L — Final Independent Regression Report

Date: 2026-12-24
Branch: `continue/mobile-phases-2-7` (all Phases 1–8K work plus Phase 8L edits remain uncommitted; nothing reset, stashed, discarded, reverted, committed, pushed, merged, or deployed)
Scope: Independent verification of Phase 8K claims against current source; narrow, justified local fixes only; full backend/frontend/mobile/browser regression on isolated local databases; no external/production access.

> **No production readiness claim.** All evidence below comes from isolated local MongoDB databases (`retail_cash_phase8l_test`, `retail_cash_phase8l_e2e`, both dropped after testing), synthetic `@example.test` fixtures, mocked email/image/analytics providers, and isolated build copies. No production DB, cloud service, real provider, signing credential rotation, or production APK replacement was touched.

## 1. Independent verification of Phase 8K claims

| Area | Phase 8K claim | Independent Phase 8L result | Evidence |
|---|---|---|---|
| Backend JWT expiry / HS256 / secret | `JWT_EXPIRES_IN` wired, HS256 pinned, ≥32-char secret guard | **Confirmed**, with two gaps found and fixed: `parseJwtExpiresIn` accepted unbounded values such as `31d` / `9999999999999999999999d`, and `assertSigningSecret()` was undefined during earlier audit wording while direct `utils/jwt.ts` imports could bypass `startServer()` secret check | `backend/src/config/env.ts:46-61`, `backend/src/utils/jwt.ts:19-49`, `backend/src/server.ts:125`; API suite assertions |
| Logout revocation / password reset | Bearer+cookie logout increments `tokenVersion`; reset revokes sessions | **Confirmed** in API suite and browser E2E; `logout` still prefers `req.cookies?.token` over a valid Bearer when a stale cookie is present and silently swallows DB errors (`authController.ts:267-281`) — documented, not changed | `backend/src/controllers/authController.ts:267-281`; `testApi.ts` revocation/reset assertions |
| RBAC / admin gate | Server-side `/admin/*` middleware + `/api/auth/me`, fail closed | **Confirmed**: 28/28 browser E2E PASS including customer redirect to `/login?next=%2Fadmin`, customer 403 on admin APIs, unauthenticated 401, forged/invalid token 401, admin login/dashboard/logout re-block. Note: Phase 8I's stale expectation of client-side "Administrator Access Required" was updated to assert the Phase 8K server-side redirect | `frontend/middleware.ts:15-25`, `frontend/lib/adminSession.ts`, `frontend/app/api/auth/session/route.ts`, `phase8l-results.json` |
| Query / regex / operator injection | Scalar helpers + `escapeRegex`; bracketed operator params 400 | **Confirmed with nuance**: `express` extended query parser is required — switching to the flat parser caused 4 Phase 8K operator-rejection tests to fail with 200 instead of 400 (scalar helpers already reject with 400). Retained extended parser and added an explicit API assertion documenting the pairing (`testApi.ts:239-242`). Non-uniform 400 on unknown boolean params remains documented | `backend/src/server.ts`, `backend/src/utils/queryParams.ts`, `testApi.ts:228-247,972-1063` |
| Body / query limits | Length/page/limit/price caps | **Confirmed** in API suite; added malformed-JSON-body 400 assertion (`testApi.ts:1050-1063`) | `testApi.ts` |
| Rate limits / proxy / URI redaction / prod safeguards | Bounded `TRUST_PROXY_HOPS`; URI redaction; no prod auto-index | **Confirmed**; corrected `documentation/STAGING_ENVIRONMENT.md` from `TRUST_PROXY_HOPS=1` to `0` with explicit "verify single Render hop first" gate so staged docs do not pre-enable proxy trust. In-memory per-instance limiter store and unverified Render hop remain owner items | `backend/src/config/env.ts:36-44`, `backend/src/server.ts:27,142`, `backend/src/config/db.ts`, `documentation/STAGING_ENVIRONMENT.md` |
| Staging DB name guard | `APP_ENVIRONMENT=staging` requires `retail_cash_supplies_staging` | **Confirmed** in API suite (mismatch blocked, correct name allowed) | `testApi.ts:394-416` |
| Frontend session / fail-closed / no prod API fallback / GA4 / SEO / feedback / admin | 9/9 unit tests, build, PII scrubbing, robots/sitemap, admin workflow | **Confirmed**. New runtime defect found and fixed in browser E2E: an in-flight bootstrap `/auth/me` could clear a just-completed login (`AuthContext` startup race); fixed with a `sessionGeneration` ref guard | `frontend/context/AuthContext.tsx:30-96`, `frontend/lib/analytics.ts`, `frontend/app/robots.ts`, `frontend/app/sitemap.ts` |
| Mobile API separation / EAS / IDs / schemes / signing / no secrets | Staging isolation, distinct scheme, debug-fallback guard | **Confirmed** via `expo config --json` with and without `APP_ENVIRONMENT=staging`, Android export, typecheck/tests/lint, and git/secret checks. Native `mobile/android/` remains generated/gitignored and was not hand-edited; Gradle signing guard verified by source inspection/config test only (not executed) | `mobile/eas.json`, `mobile/app.config.ts`, `mobile/android/app/build.gradle`, `mobile/tests/unit.test.ts` |

## 2. Safe fixes applied in Phase 8L

| File | Change | Justification |
|---|---|---|
| `backend/src/config/env.ts` | Added `parseJwtExpiresIn` accepting only positive durations up to `30d` (`^([1-9]\d*)([smhd])$`), default `7d` | Prevents absurd/near-infinite token lifetimes via env misconfiguration |
| `backend/src/utils/jwt.ts` | Exported `assertSigningSecret()` rejecting secrets `<32` chars or containing placeholder patterns (`replace`, `change-me`, `placeholder`, `example`, `your_secret`, `dummy`, `<...>`); used by `signToken` and `verifyToken` | Closes direct-module-import bypass and long placeholder secrets that previously passed the length check |
| `backend/src/server.ts` | Calls `assertSigningSecret()` at startup; reuses exported `redactMongoUris()` in startup catch | Fail-closed startup and no MongoDB URI credentials in startup error output |
| `backend/src/config/db.ts` | Exported `redactMongoUris` | Share redaction with startup error path without duplicating regex |
| `backend/src/middleware/rateLimiter.ts` | Comment corrected 10 → 15 minutes | Documentation accuracy; no limit change |
| `frontend/lib/adminSession.ts` | Comment corrected to match actual fail-closed middleware behavior | Documentation accuracy |
| `frontend/context/AuthContext.tsx` | Added `sessionGeneration` `useRef` guard so an in-flight bootstrap `refreshUser()` cannot clear a newer `login`/`register` result or flip `isLoading` stale; incremented on `login`, `register`, `logout` | Fixes real intermittent E2E login race observed at S01/A01/A02/A10 |
| `backend/src/scripts/testApi.ts` | Added 4 assertions (138 → 142): bounded JWT expiry + proxy-hop parsing, placeholder-secret rejection, expired/forged/`alg:none` JWT rejection, malformed JSON 400 + expired/forged Bearer 401, and extended-parser pairing note | Locks in independently identified security properties |
| `documentation/STAGING_ENVIRONMENT.md` | `TRUST_PROXY_HOPS=0` with explicit verification gate before setting `1` | Prevents premature proxy trust on staging |

No major auth migration, no signing credential handling, no cloud/deployment changes, and no generated gitignored `mobile/android/` hand edits were made.

## 3. Full regression evidence (exact commands and results)

All commands were executed from the workspace root with `npm --prefix "E:\Ricoz\Retail Counter & Cash Handling  Supplies\<app>" ...` (required because the path contains `&`).

### Backend
- `NODE_ENV=test APP_ENVIRONMENT=test MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_phase8l_test JWT_SECRET=<48×'a'> CLIENT_URL=http://localhost:3000 npm --prefix "...\backend" run build` → **PASS** (`tsc`, 0 errors).
- `... npm --prefix "...\backend" run test:api` → **142 PASSED, 0 FAILED** on isolated `retail_cash_phase8l_test`. Covers JWT HS256/expiry/secret/forged/unsigned/expired, cookie + Bearer auth, logout `tokenVersion` revocation, password reset revocation/hashing/one-time use, admin RBAC, query scalar/enum/pagination/price caps, operator-object rejection, regex escaping/ReDoS safety, malformed JSON 400, rate limits (incl. 429), health/live/ready, staging DB guard, index rules, and production/test safeguards.
- `npm --prefix "...\backend" audit --omit=dev` → **0 vulnerabilities**.

### Frontend
- `npm --prefix "...\frontend" test` → **3 + 4 + 2 = 9/9 PASS** (admin product payload, analytics PII scrubbing/GA gating, admin-session fail-closed/next-path sanitization).
- `npm --prefix "...\frontend" run build` → **PASS** (20 routes + Middleware 34.3 kB).
- `npm --prefix "...\frontend" audit --omit=dev` → **0 vulnerabilities**.

### Mobile
- `npm --prefix "...\mobile" run typecheck` (`tsc --noEmit`) → **PASS**.
- `npm --prefix "...\mobile" test` → **8 PASSED, 0 FAILED** (incl. EAS preview/staging API isolation and staging scheme/signing-guard config tests).
- `npm --prefix "...\mobile" run lint` → **0 errors / 14 pre-existing warnings**.
- `npm --prefix "...\mobile" audit --omit=dev` → **0 vulnerabilities**.
- `APP_ENVIRONMENT=staging node ./node_modules/expo/bin/cli config --json` and without `APP_ENVIRONMENT` → **PASS**: staging `Retail Cash Supplies (Staging)` / `retail-cash-supplies-staging` / `retailcashsupplies-staging` / `com.retailcashsupplies.mobile.staging`; production `Retail Cash Supplies` / `retail-cash-supplies` / `retailcashsupplies` / `com.retailcashsupplies.mobile`.
- `npx expo export --platform android` → **PASS** to `C:\Users\IRAM\AppData\Local\Temp\opencode\phase8l-expo-export` (outside repo). No new APK/AAB built; existing production APK `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` and Phase 8I debug APK at `C:\b\android\app\build\outputs\apk\debug\app-debug.apk` untouched.

### Isolated Render build verification
- Fresh copy `C:\Users\IRAM\AppData\Local\Temp\opencode\render-build-check-8l` (`package.json`, `package-lock.json`, `tsconfig.json`, `src/`), `NODE_ENV=production npm run build:render` → **PASS**: 44 compiled `dist` files, `node_modules/typescript` absent after prune, `node_modules/express` present, no env secrets printed.

### Browser E2E + responsive QA (isolated `retail_cash_phase8l_e2e`)
- Backend `NODE_ENV=test APP_ENVIRONMENT=test MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_phase8l_e2e PORT=5055 JWT_SECRET=<48×'a'> CLIENT_URL=http://localhost:3000 EMAIL_PROVIDER=mock PRODUCT_IMAGE_PROVIDER=local npm --prefix "...\backend" start`.
- Frontend `NODE_ENV=development NEXT_PUBLIC_API_URL=http://localhost:5055/api NEXT_PUBLIC_SITE_URL=http://localhost:3000 PORT=3000 npm --prefix "...\frontend" run dev` (explicit override of gitignored `frontend/.env.local`, which otherwise targets the production API).
- `PLAYWRIGHT_BROWSERS_PATH='C:\Users\IRAM\AppData\Local\Temp\opencode\pw-browsers' node ./phase8l-fixtures.js && node ./phase8l-e2e.js` → **28 PASS, 0 FAIL** (1 INFO note for expected 401/403 console responses during negative auth tests). Scripts live outside the repo in `C:\Users\IRAM\AppData\Local\Temp\opencode\pwtest\`; results in `phase8l-results.json`.
  - Customer C01–C12: homepage, catalogue, keyword search, category/price filter + empty state/reset, product detail, compare/clear, synthetic registration, login/logout, mock-transport recovery UI, enquiry, feedback, loading/empty/error states.
  - Security S01–S04: customer redirected server-side from `/admin` to `/login?next=%2Fadmin`; customer 403×3 on admin APIs; unauthenticated 401×3; invalid token 401.
  - Admin A01–A10: admin login (session established + `/admin` loaded), dashboard KPIs + acquisition/enquiry reports, product/category management modals, enquiry status update, monthly/stock reports, daily acquisition + rolling windows, feedback listing, `reviewed`→`resolved` persisted + API resolved filter, admin logout with server-side re-block.
  - Responsive R01–R02: **39 route/viewport checks** (13 routes × 375/768/1440px), **0 horizontal overflow**; mobile nav, filter drawer, and admin feedback table usable at 375px.
- Both local servers were stopped afterward (ports 5055 and 3000 have 0 listeners) and isolated databases `retail_cash_phase8l_test` and `retail_cash_phase8l_e2e` were dropped (`{ ok: 1, dropped: ... }`).

### Worktree / secret checks
- Branch `continue/mobile-phases-2-7`; **0 staged files**; all Phases 1–8K + 8L changes preserved uncommitted.
- `git ls-files` → only 3 tracked `.env.example` templates; **0** tracked non-example `.env`, keystore, `.apk`, or `.aab` files.
- `git check-ignore -v mobile/android/keystore.properties` → `mobile/.gitignore:47:/android` (ignored; file untouched).
- `git grep` secret/private-key scan → only placeholder documentation lines and variable assignments in code; no actual secret values; no secret values printed in this report.

## 4. Unresolved / known issues (documented, not silently "fixed")

| Item | Exact location | Status / risk |
|---|---|---|
| Role read from JWT claim, not live DB role | `backend/src/middleware/authMiddleware.ts:39-41,79-81,95-96` | A valid JWT with stale `role` remains admin until expiry/`tokenVersion` bump; addressed structurally only by the proposed short-lived-token migration |
| Logout prefers stale cookie over valid Bearer and swallows DB errors | `backend/src/controllers/authController.ts:267-281` | Can fail to revoke the presented Bearer if a stale cookie exists; DB errors are ignored; safe-but-broad `tokenVersion` revocation |
| Extended query parser + non-uniform 400 on unknown boolean params | `backend/src/server.ts`, `backend/src/utils/queryParams.ts`, `testApi.ts:239-242` | Extended parser intentionally retained (flat parser broke 4 operator-rejection assertions); controllers reject all tested operator/array/oversized inputs with 400 |
| Residual raw error logging in maintenance scripts | `backend/src/scripts/testApi.ts:1916`, `seed.ts:350`, `migrateLegacyProductPrices.ts:62` | Local scripts only; server `errorMiddleware.ts` already redacts in production; log-aggregation redaction recommended |
| Login page ignores sanitized `next` query param | `frontend/app/login/page.tsx:24-29` | Redirects admin to `/admin` and customer to `/` instead of the sanitized `next`; middleware still enforces the real gate; UX gap only |
| GA script included in root layout on private pages | `frontend/app/layout.tsx:11,50`, `frontend/components/analytics/GoogleAnalytics.tsx` | `getGaMeasurementId()` gates injection and `AnalyticsPageView` rejects private paths, but `<GoogleAnalytics />` mounts layout-wide; confirm consent/live behavior before real GA4 |
| `AuthContext` bootstrap race | `frontend/context/AuthContext.tsx:30-96` | **Fixed in Phase 8L** with `sessionGeneration` guard; defense-in-depth still warranted in the proposed auth migration |
| Release-signing debug fallback guard not executed | `mobile/android/app/build.gradle:131` | Guard present in generated gitignored native file and asserted by config test, but no Android release/Gradle task was run; 0 tracked `mobile/android` files; must be exercised on next approved build |
| EAS `preview`/`staging` fail-closed placeholders | `mobile/eas.json:14-33` | Both profiles reject `<SET_STAGING_API_HOST>` until owner supplies approved staging API host; checked-in native `AndroidManifest.xml` still declares production scheme |
| Local frontend `.env.local` points to production API | `frontend/.env.local` (gitignored) | Next dev/build in this worktree uses production unless `NEXT_PUBLIC_API_URL` is explicitly overridden; staging handover must set env values explicitly |
| In-memory rate-limit store + unverified Render proxy hop | `backend/src/middleware/rateLimiter.ts`, `documentation/STAGING_ENVIRONMENT.md` | Multi-instance counters are not shared; `TRUST_PROXY_HOPS=0` until single Render hop is verified |

## 5. Final decision (one of A/B/C/D)

**B. CONDITIONALLY READY FOR OWNER-APPROVED STAGING.**

Local code, builds, API suite, frontend tests, mobile config/tests, isolated Render build, and full browser E2E + responsive QA pass with no unresolved local regression. Owner approvals, staging env/host provisioning, and external setup listed in `PHASE_8L_RELEASE_BLOCKERS_AND_OWNER_ACTIONS.md` remain mandatory before any staging deployment. **Not ready for production deployment or public release.**
