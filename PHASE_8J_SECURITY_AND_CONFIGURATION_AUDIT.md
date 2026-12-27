# Phase 8J Security and Configuration Audit

Date: 2026-12-24
Branch: `continue/mobile-phases-2-7` (dirty/pre-existing work preserved)
Method: independent static source/config inspection plus local isolated verification. No production DB, hosting service, external API, or deployment touched; no security guard weakened; no secrets printed.

## Scope and evidence basis
- Backend: `backend/src/**`, `backend/package.json`, `.env.example`, `.env.staging.example`.
- Frontend: `frontend/app/**`, `frontend/middleware.ts`, `frontend/lib/**`, `frontend/context/**`, `frontend/components/analytics/**`, `frontend/next.config.mjs`, env examples.
- Mobile: `mobile/config/env.ts`, `mobile/app.config.ts`, `mobile/app.json`, `mobile/eas.json`, `mobile/android/**`, `mobile/services/**`, `mobile/context/**`, docs.
- Local regression on isolated DB `retail_cash_phase8j_test`: backend build PASS, API suite `124 PASSED, 0 FAILED`; frontend 6/6 + build PASS; mobile typecheck + 6/6 tests + lint (0 errors/14 warnings) PASS; `npm audit --omit=dev` 0 vulnerabilities in backend/frontend/mobile.

---

## 1. Backend security

### Confirmed protections
| Area | Evidence |
|---|---|
| Password hashing | `backend/src/models/User.ts:97-111` bcryptjs salt rounds 10; `password` `select: false` (`:45-50`); reset hashes before update (`authController.ts:245-250`). |
| JWT secret / cookie | `server.ts:119-121` refuses startup if `JWT_SECRET.length < 32`; `utils/jwt.ts:22-31` sets `httpOnly`, `secure`, `sameSite: 'strict'` in production, 7-day maxAge; `config/env.ts:43` fails closed on empty secret. |
| Token revocation | `middleware/authMiddleware.ts:38-51,78-92` checks hidden `tokenVersion`; `authController.ts:246-249` increments `tokenVersion` on password reset (invalidates prior JWTs). |
| One-time email action tokens | `models/EmailActionToken.ts:27-37,46` stores only SHA-256 `tokenHash` (`unique`, `select: false`) with TTL `expires: 0`; `services/email/emailService.ts:40-41,50-62,79` generates 256-bit tokens, 30-min expiry, invalidates prior unused tokens, puts token in URL fragment; `authController.ts:18-32` atomic consumption; generic `202` responses prevent enumeration (`:189-231`). |
| Authorization / admin-only | `middleware/authMiddleware.ts:95-104`, `middleware/adminQueryAuth.ts:4-15`; `routes/adminRoutes.ts:10-26`, `feedbackRoutes.ts:19-20`, `productRoutes.ts:24-26`, `categoryRoutes.ts:18-20`, `enquiryRoutes.ts:20-22`; public product detail forces `status: 'active'` (`productController.ts:187,190`); `vendorReference` hidden from public (`models/Product.ts:72-77`); customer enquiries ownership-filtered (`enquiryController.ts:99,140-146`). |
| Admin bootstrap | `authController.ts:374-421` requires `ADMIN_SETUP_SECRET` ≥32 chars, `timingSafeEqual`, refuses if any admin exists. |
| Validation & safe errors | `middleware/validate.ts:4-25` Zod body validation; `validators/*` include Indian phone/PIN/GSTIN/state checks; `authController.ts:318-336` strict `updateMe` whitelist blocks role/email escalation; `errorMiddleware.ts:11-72` hides 5xx details/stack in production, maps duplicate keys to generic 409, logs `X-Request-Id`. |
| Rate limiting | `middleware/rateLimiter.ts:4-58` (auth 20/15min, email requests 5/15min, token consume 10/15min, admin uploads 20/15min, enquiries 15/15min); `feedbackRoutes.ts:10-16` (10/15min). |
| Transport / uploads | `helmet()` (`server.ts:23`); CORS allow-list from `CLIENT_URL` (`:30-40`); `multer` memory storage, 5 MB image / 1 MB CSV, single file/field (`fileUpload.ts:4-35`); magic-byte image sniffing and UUID filenames (`productImageService.ts:43-66,87-95`); Cloudinary URL host validated (`:163-176`); path traversal regex (`:179-189`); local upload serving disabled in production (`server.ts:46-57`). |

### Backend findings (not fixed in this audit phase)
| Severity | Finding | Evidence / impact | Recommended action (owner-approved change) |
|---|---|---|---|
| **Medium–High** | `NODE_ENV=production` causes npm to omit devDependencies, but `npm run build` calls local `typescript` (a devDependency). `DEPLOYMENT_GUIDE.md:26,55` sets `NODE_ENV=production` and builds with `npm install && npm run build`. Verified locally: `NODE_ENV=production` → `npm config get omit` = `dev`, `typescript` only in `devDependencies`. | Render build may fail with missing `tsc` if `NODE_ENV` is set at install/build time. Staging/production deployment readiness blocked until confirmed/fixed. | Either move `typescript` to `dependencies` in `backend/package.json`, or configure Render build with `NODE_ENV` unset/development during install/build and production only at runtime; verify with a staging deploy. |
| **Medium** | JWT returned in JSON body on register/login in addition to httpOnly cookie. | `authController.ts:83,139`; XSS can read 7-day token via `localStorage` (frontend). | Consider response-body token removal for browser clients while preserving Bearer auth for native mobile; requires coordinated frontend/mobile test. |
| **Medium** | `trust proxy` not configured while IP-based in-memory rate limiters are used; no multi-instance store. | `server.ts:20-44`; `rateLimiter.ts:4-58`. Behind Render proxy, `req.ip` may be proxy IP (shared buckets or ineffective per-client limits) and `express-rate-limit` v7 warns on `X-Forwarded-For`. | Set appropriate `app.set('trust proxy', 1)` for Render, review distributed rate limiting before scaling. |
| **Medium** | Query parameters are not Zod-validated; public `search` interpolated into `$regex` without escaping/length cap; `brand`/`stockStatus` `.split()` on cast values can 500 on array params; `Number()` without finiteness checks. | `validate.ts:4-25`; `productController.ts:66-81,92-102,116-124`; `enquiryController.ts:167-175`. | Add query validation/escaping and length caps; regression-test malformed query strings. |
| **Low–Medium** | 10 MB JSON/urlencoded body limit (`server.ts:42-43`). | Broad for a JSON API whose fields have Zod caps; uploads have tighter limits. | Lower to an explicit small limit (e.g. 1 MB) if compatible with CSV import flow. |
| **Low** | `JWT_EXPIRES_IN` configured but unused (`config/env.ts:44`, `utils/jwt.ts:14,28`); logout clears cookie only, Bearer JWT stays valid until expiry (`authController.ts:267-273`); `JWT_SECRET` length enforced only in `startServer` (`server.ts:119-121`). | Predictable 7-day lifetime; token revocation only on password reset; direct `app` import bypasses length check. | Wire `JWT_EXPIRES_IN` consistently, add explicit revocation strategy for native logout if required, move secret check into config parsing. |
| **Low** | Admin bootstrap endpoint `/api/auth/seed-admin` strength relies on `ADMIN_SETUP_SECRET` at call time, not startup (`authController.ts:378-400`, `config/env.ts:46`); inconsistent password minimums (6 vs 8 chars: `authValidator.ts:7,39`, `User.ts:48`); arbitrary HTTP(S) image URLs allowed by admin validators (`productValidator.ts:3-15`, `categoryValidator.ts:7-15`); mock email prints one-time tokens to dev/test console (`emailService.ts:169-177`); `connectDB` logs raw error object (`config/db.ts:33-35`); one synthetic Feedback row left in dedicated test DB (`testApi.ts:1586-1593,1681-1689`). | Lower-severity hygiene items; no production secrets printed; no live email sent. | Address in scheduled hardening; never enable mock email in production (already guarded). |

---

## 2. Frontend security

### Confirmed protections
- Client admin guard: `frontend/app/admin/layout.tsx:1,23-54` (client component) renders only when `user && isAdmin`; `frontend/context/AuthContext.tsx:111` defines `isAdmin = user?.role === 'admin'`.
- Backend enforces admin on all sensitive APIs (see §1), so the UI shell is not a data leak.
- `fetchApi` uses `credentials: 'include'` (`frontend/lib/api.ts:41-48`).
- SEO privacy: `middleware.ts:4-13` injects `x-pathname`, `app/layout.tsx:20-39` emits `noindex,nofollow` for private paths (`:24-30`), `app/robots.ts:9-20` disallows `/admin/`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`, `app/sitemap.ts:26-56` includes only public routes plus active products/categories.
- Analytics: `lib/analytics.ts:3-37` env-gated on `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `anonymize_ip: true`, `trackEvent` strips PII-like keys/values; `next.config.mjs:9` sets `poweredByHeader: false`.
- No secret credentials in `frontend/.env.local` (only `NEXT_PUBLIC_*` public config; Git-ignored per `.gitignore:22-25`).

### Frontend findings
| Severity | Finding | Evidence / impact | Recommended action |
|---|---|---|---|
| **Medium** | No server-side auth check on `/admin/*`; HTML/JS shell is served to all visitors and gated client-side only. | `middleware.ts:4-13`, `app/admin/layout.tsx:1`, `AuthContext.tsx:34-54`. Defense-in-depth gap; backend still blocks admin data. | Add middleware redirect based on signed cookie/JWT verification or server-side session check, while keeping API guards. |
| **Medium** | JWT duplicated in `localStorage` and attached as Bearer alongside httpOnly cookie; no CSP. | `AuthContext.tsx:62-64,91-93`, `lib/api.ts:25-29,37-43`, `next.config.mjs:8-14`. XSS can read the token; with cross-origin frontend/backend and `sameSite: 'strict'` cookie, Bearer path is the effective auth mechanism. | Adopt same-site proxy or relax cookie `sameSite` for documented cross-site usage, remove `localStorage` token where feasible, add CSP. |
| **Medium (conditional on GA4)** | `AnalyticsPageView.tsx:11-16` builds `page_path` from `useSearchParams()` without scrubbing; `verify-email`/`reset-password` strip token via `history.replaceState` but `useSearchParams()` may still see query tokens. `lib/analytics.ts:39-45` does not scrub `page_path`. | Token leakage to GA only if `NEXT_PUBLIC_GA_MEASUREMENT_ID` is later enabled; GA4 is currently disabled. | Scrub `token`/query strings before `trackPageView`, and define consent handling before enabling GA4. |
| **Low** | `robots.ts:15` disallows `/admin/` (not literal `/admin`); SEO/site URLs fall back to `http://localhost:3000` and API fallback `http://localhost:5000/api` when env vars are unset; `frontend/.env.staging.example` is blank with no `NEXT_PUBLIC_SITE_URL` guidance. | `layout.tsx:15-18`, `sitemap.ts:3-8`, `robots.ts:3-7`, `.env.staging.example:1`. | Set `NEXT_PUBLIC_SITE_URL` and `NEXT_PUBLIC_API_URL` explicitly on every deployed environment; add `/admin` to robots disallow. |

---

## 3. Mobile security

### Confirmed protections
- `mobile/config/env.ts:3-61` gates all API requests; rejects empty/placeholder URL; in production (`__DEV__ === false`) requires `https://` and rejects localhost, `127.0.0.1`, `10.x`, `192.168.x`, `172.16-31.x`; unit-tested (`mobile/tests/unit.test.ts:61-74`).
- Identity separation: `mobile/app.config.ts:7-24` with `APP_ENVIRONMENT=staging` produces distinct name/slug/package (`com.retailcashsupplies.mobile.staging`) and iOS bundle ID.
- Token in `expo-secure-store` (`rcchs_auth_token`, `constants/market.ts:81-86`), not `AsyncStorage`; 401 clears token, network failures preserve it, logout calls `/auth/logout` and deletes token (`services/api/client.ts:1,32-38,94-96,110-115`, `context/AuthContext.tsx:36-50,95-100,112-134,146-152`).
- Minimal Android permissions (`INTERNET`, `ACCESS_NETWORK_STATE`), cleartext only in debug/debugOptimized manifests, OTA disabled (`AndroidManifest.xml:2-7,15-19`, `app.json:18-27`, `src/debug/AndroidManifest.xml:4-6`, `src/debugOptimized/AndroidManifest.xml:4-6`).
- Custom deep-link scheme `retailcashsupplies://` (`app.json:5`, `AndroidManifest.xml:20-30`, `MainActivity` `singleTask`).
- No hardcoded secrets in mobile source; `.env`, `keystore.properties`, `*.keystore`, `/android`, `/releases/` Git-ignored (`mobile/.gitignore:15-21,35-38,44-49`).

### Mobile findings
| Severity | Finding | Evidence / impact | Recommended action |
|---|---|---|---|
| **High (secret hygiene)** | Plaintext release signing credentials exist in Git-ignored working-tree file `mobile/android/keystore.properties` (store file path under `C:/Users/IRAM/rcs-release/`, store password, alias, key password). It is **not tracked by Git**, and the Phase 8I debug APK is signed with the Android Debug certificate, **not** this release key. Copies in temp workspaces `C:\b`, `C:\rcs-build\mobile`, `C:\rcs-build\src\mobile` were removed during Phase 8J. | `mobile/.gitignore:46`; `mobile/android/app/build.gradle:7-12`; `apksigner` debug cert `CN=Android Debug`. Local plaintext credential exposure; not an APK leak. | Move release signing material to OS credential vault/CI secret storage, rotate the keystore passwords, and never keep `keystore.properties` on disk outside controlled release builds. |
| **Medium** | `eas.json` `preview` profile targets the production Render API with production package ID; `staging` profile has placeholder host rejected by `config/env.ts`; `mobile/.env.staging.example` omits `APP_ENVIRONMENT=staging`. | `eas.json:14-32`, `.env.staging.example:1`, `app.config.ts:7-24`, `ANDROID_RELEASE_GUIDE.md:202-224`. Preview testers can write to production; staging build cannot work until host replaced; following `.env.staging.example` without `APP_ENVIRONMENT=staging` can reuse production package ID. | Update staging env example to include `APP_ENVIRONMENT=staging`; never use `preview` for staging writes; configure staging host explicitly. |
| **Medium** | Staging and production share deep-link scheme `retailcashsupplies://` with scheme-only exported intent filter, so one-time token links can be delivered ambiguously when both apps are installed. | `app.json:5`, `app.config.ts:9-24`, `AndroidManifest.xml:20-30`, `app/auth/reset-password.tsx:11-13`, `app/auth/verify-email.tsx:11-12`. | Use distinct scheme/host for staging (e.g. `retailcashsupplies-staging://`) before side-by-side staging device QA. |
| **Medium** | Release builds silently fall back to public debug signing if `keystore.properties` is absent after prebuild. | `android/app/build.gradle:107-122,131`. A release artifact may be debug-signed without build failure. | Fail the build if `ANDROID_RELEASE` / release profile has no configured signing properties. |
| **Low** | `android:allowBackup="true"` without explicit backup rules; legacy unused `mobile/src/*` and `App.tsx` contain emulator fallback URL and different token key; `mobile/.env` contains emulator HTTP URL (Git-ignored). | `AndroidManifest.xml:15`, `mobile/src/lib/api.ts:5,13`, `mobile/src/context/AuthContext.tsx:27,33,50`, `mobile/.env:1`. | Review backup rules before store release; do not copy `.env` into release environments; keep legacy tree unused/cleaned in a separate maintenance change. |

---

## 4. Database safety

### Confirmed protections
- **Production / staging / local config separation:** `backend/.env.example` → `127.0.0.1`, `backend/.env.staging.example` → blank `MONGODB_URI`/`CLIENT_URL` and `APP_ENVIRONMENT=staging`, `backend/.env` → loopback `127.0.0.1`, `frontend/.env.local` → existing public Render API URL only (public `NEXT_PUBLIC_*`), `mobile/.env` → emulator URL.
- **Staging URI enforcement:** `config/db.ts:4-20` requires `APP_ENVIRONMENT=staging` URI database exactly `retail_cash_supplies_staging`.
- **No startup migration or seeding:** `server.ts:117-128` only validates env and calls `connectDB()`. Legacy price migration is a separate command restricted to `NODE_ENV=test`, loopback and `_test` suffix (`scripts/migrateLegacyProductPrices.ts:6-26`); asserted in API suite.
- **Auto-index behavior:** `config/db.ts:22-31` sets `autoIndex` true for dev/test/staging (`NODE_ENV=production && APP_ENVIRONMENT=staging` allowed) and **false for production**. Unique email/slug/SKU/`tokenHash` and TTL indexes are asserted in isolated test DB (`scripts/testApi.ts:424-443,473-478`).
- **Demo seed protections:** `scripts/seed.ts:244-262` requires `development`/`test`, `mongodb:` scheme, loopback host; refuses to overwrite non-demo products (`:264-277,300-309`); verified by API tests (`testApi.ts:302-318`).
- **Test isolation:** `testApi.ts:100-123,154-178` requires `NODE_ENV=test`, loopback host, DB name matching `/(?:^|[_-])test(?:$|[_-])/i`; no production URI can be used.
- **Local encrypted backup/restore rehearsal:** `scripts/databaseBackup.ts:45-65,73-93,219-321,360-445` loopback-only, `_test` source / `_restore_test` target, passphrase ≥20 bytes with scrypt + AES-256-GCM, refuses non-empty target; 11-assertion rehearsal in `scripts/testDatabaseBackup.ts:13-169` uses disposable DBs.

### Database findings / boundaries
- **High (operational, external):** No MongoDB Atlas production backup/PITR, retention, restore drill, IP allowlist, or least-privilege user review has been performed. Local encrypted backup rehearsal is **not** an Atlas backup client (`documentation/DATABASE_BACKUP_RECOVERY.md:5-22,60-100`).
- **Medium:** Production indexes are not auto-created (`config/db.ts:22-31`); must be reviewed and applied deliberately after an approved production backup.
- **Low:** One synthetic `Feedback` document remains in the dedicated test DB after `testApi.ts` cleanup (`:1586-1593` vs `:1681-1689`).
- No connection to production Atlas was made or attempted in Phase 8J.

---

## 5. Hosting and deployment readiness

| Area | Prepared in code | Missing / risk |
|---|---|---|
| Backend (Render) | `engines.node >=20.19.0`; build `node ./node_modules/typescript/bin/tsc`; start `node dist/server.js`; `/api/health/live` and `/api/health/ready` (`server.ts:61-102`); CORS from `CLIENT_URL`; production startup fails closed on missing `JWT_SECRET`, `MONGODB_URI`, `CLIENT_URL` (`server.ts:119-127`); provider adapters disabled by default. | No `render.yaml`; manual dashboard setup required. `NODE_ENV=production` at install time can omit `typescript` and break build. `trust proxy` unset. Production indexes not auto-created. Render egress IPs must be added to Atlas Network Access. |
| Frontend (Vercel / AWS Amplify) | `next build` / `next start -p 3000`; `outputFileTracingRoot` for monorepo (`next.config.mjs:9-13`); dynamic `sitemap.xml` and `robots.txt`; env-gated GA4; `NEXT_PUBLIC_API_URL` must end in `/api` (`lib/api.ts:1-5`). No `vercel.json` or `amplify.yml` (dashboard-configured). | No deployed verification; `NEXT_PUBLIC_SITE_URL` not in staging example; Amplify multi-lockfile install ambiguity documented in `AWS_AMPLIFY_READINESS_REPORT.md:29`; `frontend/.env.local` currently points at production Render and must be overridden for staging builds. |
| Mobile (EAS / Android) | `eas.json` profiles (`development`, `preview`, `staging`, `production`), distinct staging package via `app.config.ts`, HTTPS + private-IP rejection in `config/env.ts`, deep link `retailcashsupplies://`, signed release guidance in `documentation/ANDROID_RELEASE_GUIDE.md`. | Staging host placeholder; preview points at production; shared deep-link scheme; debug-signed release fallback; physical device QA, release signing vault and Play Console approval outstanding. |

---

## 6. Consolidated risk register (Phase 8J)

| Severity | Risk | Category |
|---|---|---|
| High (operational) | No production Atlas backup/PITR/restore verification | External |
| High (secret hygiene) | Plaintext release keystore credentials in ignored `mobile/android/keystore.properties` (not tracked, not in APK; temp copies removed) | Local configuration |
| Medium–High | `NODE_ENV=production` at install omits `typescript`, breaking `backend` build | Deployment configuration |
| Medium | JWT in JSON body + frontend `localStorage` Bearer; no CSP | Security |
| Medium | `trust proxy` unset with in-memory per-IP rate limiting | Security/deployment |
| Medium | Query params unvalidated; unescaped public `$regex` search | Security |
| Medium | No server-side `/admin/*` guard; conditional GA4 `page_path` token leak | Frontend security |
| Medium | EAS preview targets production; staging deep-link/scheme/env-example gaps; debug-signed release fallback | Mobile configuration |
| Medium | Production indexes not auto-created | DB operations |
| Low | `JWT_EXPIRES_IN` unused; logout Bearer revocation; admin bootstrap strength check; body-limit; backup rules; legacy mobile code; test Feedback residue | Hardening |

**Conclusion:** No change was made to application code in Phase 8J. The identified issues require owner-approved fixes and/or external provisioning; none were bypassed. See `PHASE_8J_STAGING_HANDOVER_GUIDE.md` and `PHASE_8J_FINAL_RELEASE_READINESS_REPORT.md`.
