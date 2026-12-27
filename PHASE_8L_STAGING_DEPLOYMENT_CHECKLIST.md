# Phase 8L — Staging Deployment Dry-Run Checklist (4 Services)

Date: 2026-12-24
Status: **DRY-RUN / PREPARATION ONLY — NO STAGING RESOURCE CREATED OR DEPLOYED.**
Scope: exact preconditions, configuration, verification steps, and stop/rollback conditions for MongoDB Atlas, Render, Vercel, and Expo/Android staging. All placeholders (`<...>`) must be supplied by the owner; no credentials, hosts, or production data are included.

> **Supersession notice:** `PHASE_8J_STAGING_HANDOVER_GUIDE.md` §2 and §6 predate Phase 8K/8L fixes. Use **this** checklist and `PHASE_8K_STAGING_CONFIGURATION_REPORT.md` for the current Render build command (`npm run build:render`), `TRUST_PROXY_HOPS`, EAS `preview`/`staging` fail-closed placeholders, staging deep-link scheme, and release-signing guard. There is no `render.yaml`, `render.yml`, or `vercel.json` in the repo; deployment is dashboard-configured.

## Global preconditions (before any of the 4 services)
1. Owner approves publishing the current uncommitted branch/commit to a staging service (no commit/push was made in Phase 8L).
2. Owner supplies an approved dedicated staging API host and staging frontend origin; never reuse production URLs, Atlas users, provider keys, or data.
3. All local Phase 8L regression gates are green: backend `142 PASSED, 0 FAILED`, frontend `9/9` + build, mobile `8/8` + typecheck + lint, browser E2E `28 PASS, 0 FAIL` + 39 responsive checks, isolated Render `build:render` PASS, `npm audit --omit=dev` 0 vulnerabilities in all three apps.
4. `frontend/.env.local` in this worktree points at the production API; all staging builds must set `NEXT_PUBLIC_API_URL` explicitly (and `NEXT_PUBLIC_SITE_URL`).
5. Use only synthetic `@example.test` data on staging; no real customer/vendor data.

---

## 1) MongoDB Atlas (separate staging cluster/project)
- [ ] Create a **new** staging Atlas cluster/project or database user; least-privilege user scoped to `retail_cash_supplies_staging`. Never copy production data or reuse the production URI/user.
- [ ] Verify exact DB name in the connection URI path: `mongodb+srv://<staging-user>:<staging-password>@<staging-cluster>/retail_cash_supplies_staging`. Backend `assertStagingDatabaseTarget()` (`backend/src/config/db.ts`) refuses `APP_ENVIRONMENT=staging` with any other DB name.
- [ ] Configure Atlas Network Access for the **staging Render service egress IPs** only (never `0.0.0.0/0`).
- [ ] Confirm staging auto-index creation: `shouldAutoCreateIndexes('production','staging')` is true; verify unique email/slug/SKU/`tokenHash` and TTL indexes after first connect. Production auto-index remains disabled.
- [ ] Owner decides staging backup/PITR retention and reviews production Atlas backup/PITR/network/index separately (local `databaseBackup.ts` is a loopback rehearsal tool, **not** an Atlas backup client).
- **Stop condition:** any production URI, wrong DB name, or production data appears in staging logs/Atlas.
- **Dry-run status:** NOT EXECUTED (no Atlas access).

## 2) Render (new staging Web Service, e.g. `retail-cash-api-staging`)
- [ ] Root Directory: `backend`; Node `>=20.19.0`; Health Check Path: `/api/health/ready`; Start Command: `npm start` (`node dist/server.js`).
- [ ] **Build Command: `npm run build:render`** (Phase 8K fix; do **not** use `npm install && npm run build` under `NODE_ENV=production` — `typescript` is a devDependency and `tsc` would be missing). Explicit equivalent: `npm install --include=dev --no-audit --no-fund && npm run build && npm prune --omit=dev --no-audit --no-fund`.
  - Local isolated proof: `C:\Users\IRAM\AppData\Local\Temp\opencode\render-build-check-8l` with `NODE_ENV=production npm run build:render` → 44 `dist` files, `typescript` absent post-prune, `express` present, no secrets printed.
- [ ] Env vars (staging-only, values supplied by owner):
  - `NODE_ENV=production`, `APP_ENVIRONMENT=staging`
  - `TRUST_PROXY_HOPS=0` initially; set to `1` **only after verifying Render's single reverse-proxy hop** on staging (never `true`/unbounded; `parseTrustProxyHops` rejects `'true'` and values outside `0|1|2`).
  - `MONGODB_URI=<staging Atlas URI with DB retail_cash_supplies_staging>`
  - `JWT_SECRET=<unique ≥32-char random secret, no placeholders; assertSigningSecret() rejects short/placeholder values>`
  - `CLIENT_URL=<exact Vercel Preview origin>` (no `*`, no production origin)
  - `ADMIN_SETUP_SECRET=<separate staging-only ≥32-char secret>`
  - `EMAIL_PROVIDER=disabled`, `PRODUCT_IMAGE_PROVIDER=disabled`; provider keys blank until separately approved.
  - `PORT` supplied by Render; `JWT_EXPIRES_IN` optional (bounded ≤`30d`, default `7d`).
- [ ] Verify `GET /api/health/ready` → 200 `{"database":"connected"}` and startup log shows `database: retail_cash_supplies_staging`; startup must fail closed if `JWT_SECRET`, `MONGODB_URI`, or `CLIENT_URL` is missing/unsafe.
- [ ] Verify CORS: exact staging Preview origin allowed; production/unapproved origins rejected.
- [ ] Verify rate limits with verified proxy hop; note in-memory per-instance store (shared store needed before horizontal scaling).
- [ ] Optional: create one disposable staging admin via `/api/auth/seed-admin` with `ADMIN_SETUP_SECRET` and synthetic users only.
- **Stop condition:** wrong DB name, production origin in `CLIENT_URL`, unbounded proxy trust, secret printed in logs, or build falling back to `npm install && npm run build`.
- **Dry-run status:** NOT EXECUTED (no Render service configured).

## 3) Vercel (Preview deployment for the reviewed branch/commit)
- [ ] Root Directory: `frontend`; Build Command: `npm run build`; enable monorepo root file inclusion if required (`outputFileTracingRoot` in `frontend/next.config.mjs:9-13`).
- [ ] Env vars on the Preview deployment only:
  - `NEXT_PUBLIC_API_URL=https://<approved-staging-render-host>/api` (must be set at **build time**; baked into middleware and client bundles; changing requires a Preview rebuild)
  - `NEXT_PUBLIC_SITE_URL=https://<approved-staging-frontend-origin>` (prevents `http://localhost:3000` fallback in `robots.txt`/`sitemap.xml`/canonical URLs)
  - `NEXT_PUBLIC_APP_NAME` optional; **omit** `NEXT_PUBLIC_GA_MEASUREMENT_ID` unless a separate staging GA4 property + consent flow exists.
  - **Never** set `JWT_SECRET` or any private provider key in Vercel (no `NEXT_PUBLIC_` server secrets); `/admin/*` middleware validates via server-to-server `/api/auth/me`.
- [ ] Verify `/admin` and `/admin/products` without a session redirect to `/login?next=%2Fadmin`; customer token denied; forged token denied; admin token allowed; logout revokes and re-blocks `/admin` (Phase 8K live 15/15 gate check model; Phase 8L browser E2E S01–S04/A01–A10).
- [ ] Verify `/robots.txt` disallows `/admin`, `/sitemap.xml` uses staging origin, no production API URL or localhost fallback in HTML/bundles.
- [ ] Verify catalog/search/filter/compare/enquiry/feedback and admin flows against the staging backend; with `EMAIL_PROVIDER=disabled` and `PRODUCT_IMAGE_PROVIDER=disabled`, expect the documented unavailable responses.
- **Stop condition:** staging frontend built with production `NEXT_PUBLIC_API_URL`, `JWT_SECRET` present in Vercel, or admin gate bypassed.
- **Dry-run status:** NOT EXECUTED (no Vercel deployment).

## 4) Expo / Android (separate staging build, not an APK production replacement)
- [ ] Set **both** `APP_ENVIRONMENT=staging` and `EXPO_PUBLIC_API_URL=https://<approved-staging-render-host>/api` in the EAS `staging` profile (`mobile/eas.json:24-33`) or local staging env. `preview` and `staging` currently fail closed on `<SET_STAGING_API_HOST>` until the owner supplies the host; never point them at the production Render API.
- [ ] Verify `APP_ENVIRONMENT=staging node ./node_modules/expo/bin/cli config --json` shows `Retail Cash Supplies (Staging)`, `retail-cash-supplies-staging`, `retailcashsupplies-staging`, `com.retailcashsupplies.mobile.staging` (local Phase 8L dry-run PASS; production config unchanged).
- [ ] Build staging APK via EAS `staging` (`android.buildType: apk`, `distribution: internal`) or an approved local prebuild/Gradle staging build. Verify `aapt dump badging` package = `com.retailcashsupplies.mobile.staging` and that the bundle contains **only** the staging HTTPS API URL (no production URL, no secrets).
- [ ] Deep-link caveat: `mobile/app.config.ts` now separates staging scheme `retailcashsupplies-staging` vs production `retailcashsupplies`, but the checked-in generated gitignored `mobile/android/app/src/main/AndroidManifest.xml` still declares the production scheme; a staging build must be generated through Expo prebuild/EAS managed config for the new scheme to reach the manifest. Verify deep links on device before email/reset QA.
- [ ] Signing caveat: `mobile/android/app/build.gradle:131` debug fallback is guarded by a `gradle.taskGraph.whenReady` check requiring `keystore.properties` or explicit `RCS_ALLOW_DEBUG_SIGNED_RELEASE=true`; local guard was verified by inspection/config test only — **exercise it on the next approved Gradle build** and confirm no debug-signed release is produced inadvertently. Do not print, rotate, or delete signing credentials.
- [ ] Physical device QA: `adb devices` returned no devices; owner must provide a physical Android device. Install the **staging** package alongside production (distinct package ID) and run login/catalogue/search/compare/enquiry/profile/auth/deep-link flows against the staging API only. Record device model, Android version, network type, pass/fail (no tokens/passwords in notes).
- [ ] Leave `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` and `C:\b\android\app\build\outputs\apk\debug\app-debug.apk` **untouched**.
- **Stop condition:** staging package ID equals production, production API URL or production signing identity appears in the staging artifact, or no physical device is available.
- **Dry-run status:** local config validation + Expo Android export PASS to temp path; no staging APK built, no device QA.

---

## Post-deploy verification (owner-executed, after all 4 services are live)
| # | Check | Expected |
|---|---|---|
| 1 | Staging backend connected DB name | `retail_cash_supplies_staging` in `/api/health/ready` + Atlas |
| 2 | Staging frontend origin + API URL | Preview origin in CORS/sitemap; no production API/localhost fallback |
| 3 | Auth/admin gate | Server-side `/admin/*` fail-closed; customer 403 / unauthenticated 401 |
| 4 | Synthetic customer + admin flows | Catalogue, search/filter, compare, enquiry, feedback, admin reports/status updates |
| 5 | Isolation audit | All created records in staging DB; no production URL/secret in bundles or logs |
| 6 | Staging APK on physical device | `com.retailcashsupplies.mobile.staging`, staging scheme, staging API only |
| 7 | Proxy hop + rate limits | Single verified Render hop before `TRUST_PROXY_HOPS=1`; limiters behave per-client |
| 8 | Record results | Service logs, health, quotas/costs, pass/fail per step; only then mark staging verified |

**Rollback posture:** no production resource or data is modified during staging setup; disable/delete the staging Render service, Vercel Preview, staging Atlas DB/user, and staging EAS build if verification fails. Do not roll back by reverting or discarding local work.
