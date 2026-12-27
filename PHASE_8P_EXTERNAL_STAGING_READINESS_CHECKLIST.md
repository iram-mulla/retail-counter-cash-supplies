# Phase 8P — External Staging Readiness Checklist

Date: 2026-12-25
Status: **PREPARATION ONLY. No external resource was provisioned, configured, connected, or verified in Phase 8P.**

## 0. Global preconditions (must be true before touching any external service)

- [ ] **Owner decision D13 recorded:** exact release scope selected from 165 non-ignored porcelain entries (79 modified tracked + 86 untracked path entries / 136 individual untracked files). Ignored sensitive files must remain excluded: `backend/.env` (300 B), `frontend/.env.local` (128 B), `mobile/.env` (45 B), `mobile/android/keystore.properties` (161 B), `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` (29,815,299 B), `mongodb_data/storage.bson` (114 B). Untracked generated `mobile/.expo-export-check/` (47 files) excluded.
- [ ] **Supervisor decisions D1–D4 recorded** (auth migration path). If D1 is not implemented before staging, owner accepts interim local-only-auth risk and limits staging to synthetic users with no real data.
- [ ] **Owner supplies all hosts/secrets only via provider dashboards/env UIs**, never in chat, tickets, or committed files.
- [ ] **Local baseline (historical Phase 8O, 2026-12-25 — not rerun in 8P):** backend build 0; API 145/0 on isolated `retail_cash_phase8o_test` (dropped); backup rehearsal 11/0 after explicit loopback URI (default 27018 attempt failed exit 1); frontend 9/0 + build 0; mobile typecheck 0 + 8/0 + lint 0 errors/14 warnings; Expo staging Android export 0; isolated Render `build:render` 0; prod audits 0/0/0.
- [ ] **No production data, no production URLs, no production credentials reused.**

## 1. MongoDB Atlas (separate staging cluster/project)

| Area | Exact action | Source evidence | Free vs paid / notes |
|---|---|---|---|
| Cluster + DB | Create **new** staging cluster/project. Database name in URI path must be exactly `retail_cash_supplies_staging`. | `backend/src/config/db.ts:4-20` `assertStagingDatabaseTarget()` refuses any other staging DB name; `backend/.env.staging.example` shows `MONGODB_URI` | **Free:** M0 shared cluster can be used for isolated staging (limits: storage/throughput/connections/backups). **Paid:** M2/M10+ for higher limits; **PITR/continuous backup and stronger DR require paid tiers** — do not assume M0 is production-suitable. |
| DB user | Create dedicated least-privilege staging user (readWrite on staging DB only). Never reuse production user. | `backend/src/config/env.ts:84-86`, `backend/src/config/db.ts` | Free/paid account both; user design is an owner/operator action. |
| Network access | Allow only staging Render service egress IPs (or approved VPC peering/private endpoint on paid plans). Never `0.0.0.0/0`. | `documentation/STAGING_ENVIRONMENT.md`, `PHASE_8L_STAGING_DEPLOYMENT_CHECKLIST.md` | IP allowlist available on all tiers; private networking depends on tier. |
| Connection string | Set `MONGODB_URI` in Render staging only: `mongodb+srv://<staging-user>:<staging-password>@<staging-cluster>/retail_cash_supplies_staging`. | `backend/src/config/env.ts:84-86`; startup fails closed if missing in production mode | Secret — dashboard only. |
| Indexes | Confirm unique email/slug/SKU/tokenHash + TTL indexes after first connect. Review 9 Phase 8O compound indexes for staging/production rollout (`shouldAutoCreateIndexes` is true for production+staging). | `backend/src/config/db.ts:22-24`; models `Category/Enquiry/Product/User.ts` | Auto-index allowed in staging; production rollout requires D5 decision. |
| Backup/DR | Decide staging retention; **separately** approve production Atlas backup/PITR/restore drill. | `backend/src/scripts/databaseBackup.ts` is loopback/`*test` only (not an Atlas client) | **M0 backup (if enabled) is limited** (documented prior: $0.10/day up to $3/month with payment method, not a production DR strategy). Paid PITR/retention varies. Owner must review Atlas pricing before enabling. |
| Stop condition | Wrong DB name, production URI, or production data in staging Atlas/logs. | `assertStagingDatabaseTarget` | — |

## 2. Render (new staging Web Service)

| Area | Exact action | Source evidence | Free vs paid / notes |
|---|---|---|---|
| Service | Create a **new** Render Web Service (e.g. `retail-cash-api-staging`), never reuse production. Root Directory `backend`. | `backend/package.json:6-19`; no `render.yaml` in repo | **Free:** instance can sleep/spin down (cold starts, not suitable for uptime-sensitive production). **Paid:** always-on, faster scaling, more predictable health checks. |
| Build/start | Build Command: `npm run build:render`. Start Command: `npm start` (`node dist/server.js`). Node `>=20.19.0`. | `backend/package.json:7,12-13` (`build:render` installs devDeps, builds, prunes) | Do **not** use `npm install && npm run build` when `NODE_ENV=production` omits devDependencies. |
| Health checks | Health Check Path: `/api/health/ready` (liveness `/api/health/live`). | `backend/src/server.ts:68-120` | Requires Render plan/config that supports health checks. |
| Environment variables | `NODE_ENV=production`, `APP_ENVIRONMENT=staging`, `TRUST_PROXY_HOPS=0` initially (set to `1` only after verifying single Render proxy hop; never `true`), `MONGODB_URI=<staging Atlas URI>`, `JWT_SECRET=<unique >=32 chars, non-placeholder>`, `CLIENT_URL=<exact Vercel Preview origin(s), no *>`, `ADMIN_SETUP_SECRET=<separate staging-only >=32 chars, only if bootstrap needed>`, `EMAIL_PROVIDER=disabled`, `PRODUCT_IMAGE_PROVIDER=disabled`, provider keys blank. `PORT` supplied by Render. Optional `JWT_EXPIRES_IN` bounded ≤30d. | `backend/src/config/env.ts:38-99`, `backend/src/server.ts:23-28,123-150`, `backend/.env.staging.example` | Secrets dashboard-only. No production origin in `CLIENT_URL`. |
| Proxy/logging | Keep `TRUST_PROXY_HOPS=0` until verified; in-memory rate limits are per instance. | `backend/src/config/env.ts:38-44`, `middleware/rateLimiter.ts` | Free instances still behind Render proxy; verify hop count before changing. Shared rate store is P1/P3 decision (D6). |
| Logs/monitoring | Confirm startup log shows staging DB name; no secret/URI printed (redaction in place). | `backend/src/config/db.ts:26-44`, `server.ts` structured logs | Render log retention/alerts vary by plan. External uptime monitor is separate (item 18). |
| Stop condition | Wrong DB name, production origin, unbounded proxy trust, secret in logs, or build command fallback. | — | — |

## 3. Vercel (Preview deployment for reviewed branch/commit)

| Area | Exact action | Source evidence | Free vs paid / notes |
|---|---|---|---|
| Project | Create/use Vercel project with Root Directory `frontend`; deploy **Preview** for the reviewed branch/commit only. No production domain change. | `frontend/package.json` scripts, `frontend/next.config.mjs:9-16` (`outputFileTracingRoot`), no `vercel.json` | **Free/Hobby:** suitable for previews; commercial use/production SLAs may require paid plan. **Paid:** team controls, higher limits, analytics options. Owner must confirm plan/commercial terms. |
| Build | Build `npm run build`; output Next.js. | `frontend/package.json` | — |
| Environment variables | `NEXT_PUBLIC_API_URL=https://<approved-staging-render-host>/api` (set at **build time**; rebuild required on change), `NEXT_PUBLIC_SITE_URL=https://<approved-staging-frontend-origin>`, `NEXT_PUBLIC_APP_NAME` optional. **Omit** `NEXT_PUBLIC_GA_MEASUREMENT_ID` unless separate staging GA4 property + consent approved. **Never** set `JWT_SECRET` or private provider keys in Vercel. | `frontend/lib/api.ts:1-5`, `frontend/middleware.ts`, `frontend/app/sitemap.ts`, `frontend/app/robots.ts` | Public `NEXT_PUBLIC_*` values are embedded in client bundles. |
| CORS/admin gate | Confirm `CLIENT_URL` on Render exactly matches Preview origin. Verify `/admin` redirects to `/login?next=...` without session; customer denied; admin allowed. | `frontend/middleware.ts:11-37`, `frontend/lib/adminSession.ts`, `backend/src/server.ts:30-40` | Requires staging backend reachable. |
| Domain/HTTPS | Use Vercel Preview HTTPS URL for staging. Production custom domain/DNS/SSL verification is separate (item 20). | `SIR_21_POINT_REQUIREMENT_AUDIT.md:45` | Vercel-managed HTTPS on platform domains; custom domain cert verification is an external step. |
| Stop condition | Staging frontend points at production API, `JWT_SECRET` in Vercel, admin gate bypassed, or `localhost` sitemap/canonical. | — | — |

## 4. Mobile staging (Expo/Android)

| Area | Exact action | Source evidence | Free vs paid / notes |
|---|---|---|---|
| Staging config | Set **both** `APP_ENVIRONMENT=staging` and `EXPO_PUBLIC_API_URL=https://<approved-staging-render-host>/api` (replace guarded `<SET_STAGING_API_HOST>` only after backend verified). | `mobile/.env.staging.example` (`APP_ENVIRONMENT`, `EXPO_PUBLIC_API_URL`), `mobile/eas.json:24-33`, `mobile/app.config.ts` | Missing `APP_ENVIRONMENT=staging` risks production package identity/scheme. |
| Build profile | Use EAS `staging` (internal APK) or approved local prebuild/Gradle staging build. Do **not** use production profile for staging QA. | `mobile/eas.json` (`staging` profile, Android apk, internal) | **EAS free tier** has limited build quota/concurrency; **paid** plans increase build capacity. Owner must confirm Expo account/plan. |
| Identity isolation | Verify `aapt dump badging` shows package `com.retailcashsupplies.mobile.staging`, scheme `retailcashsupplies-staging`, name `Retail Cash Supplies (Staging)`. | `mobile/app.config.ts:8-26` | Prevents overwrite of production install. |
| API URL validation | Bundle must contain only staging HTTPS API URL and no production URL/secrets. `mobile/config/env.ts` rejects placeholders and non-HTTPS/private URLs in non-dev. | `mobile/config/env.ts:3-60` | — |
| Signing | Do not print/rotate/delete `mobile/android/keystore.properties` or keystore. Release-signing guard (`mobile/android/app/build.gradle:131`) requires `keystore.properties` or explicit `RCS_ALLOW_DEBUG_SIGNED_RELEASE=true`; exercise guard on the next approved Gradle build. | `mobile/android/app/build.gradle:131`, Phase 8J/8M notes | Debug-signed APK is not a production release artifact. |
| Deep links | Staging deep-link scheme is `retailcashsupplies-staging`; checked-in generated Android manifest may still contain production scheme — build via Expo prebuild/EAS managed config and verify on device. | `mobile/app.config.ts`, `mobile/constants/market.ts` | Device QA required. |
| Physical device QA | Owner provides approved Android device; `adb devices` was empty in prior phases. Install staging package alongside production and test login/catalogue/search/compare/enquiry/profile/auth/deep-link flows against staging API only. Record model/Android version/network/pass-fail (no secrets/tokens). | `FINAL_SIR_21_POINT_STATUS.md:64-68` | Device access is owner responsibility. |
| Artifacts to leave untouched | `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk`, any debug APK outside release scope. | Phase 8I/8J evidence | — |
| Stop condition | Staging package equals production, production API URL present, signing identity ambiguous, or no physical device. | — | — |

## 5. Post-staging verification sequence (owner/operator executed only after provisioning)

1. Atlas: confirm `retail_cash_supplies_staging` in `/api/health/ready` and Atlas console; only synthetic records exist.
2. Render: health 200, CORS allows only staging Preview origin, startup has no secret/URI leak.
3. Vercel: Preview uses staging API URL; `/robots.txt` + `/sitemap.xml` use staging origin; no localhost fallback.
4. Web flows (synthetic): register/login/logout, catalogue/search/filter/compare, enquiry submit, feedback submit, admin gate, admin CRUD/reports/status updates.
5. Mobile: staging package installed on physical device, staging API only, deep links verified.
6. Record pass/fail evidence, service URLs used (no secrets), and costs/quotas observed. Do not call staging "verified" without this record.

## 6. Explicit "do not" list

- Do not create accounts, provision resources, enter credentials, configure dashboards, or connect to production in Phase 8P.
- Do not enable real email/image/analytics/monitoring providers without separate owner approval.
- Do not assume a free tier is suitable for production (Render sleep, M0 limits/no real DR, Vercel plan terms, EAS build quotas).
- Do not copy or expose any value from ignored `.env`/keystore/APK files.
