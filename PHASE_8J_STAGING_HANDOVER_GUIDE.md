# Phase 8J Staging Handover Guide

Date: 2026-12-24
Branch: `continue/mobile-phases-2-7` (dirty/pre-existing work preserved; no commit, push, merge, or deploy)
Audience: project owner / appointed staging operator

## 0) Handover status and safety boundary

**The project is ready for an owner-approved staging handover, not for production deployment.**
All local code, builds, automated tests, browser E2E, and the independent debug APK build pass as recorded in Phase 8I and re-verified in Phase 8J. No external staging resource has been created, configured, or verified from this workspace. No production service, production database, real customer/vendor data, or real email provider was touched.

Non-negotiable rules for the staging operator:
1. Create **new** staging-only resources; never modify the existing production Render service, Vercel production domain, or production MongoDB Atlas database/user/network settings.
2. Never copy production records into staging. Staging starts empty and receives only deliberate synthetic/staging records.
3. Never paste secrets into chat, tickets, `.env` files committed to Git, or frontend/mobile public env vars.
4. Do not call staging "verified" until the sequence in §7 has actually been executed and recorded on the deployed services.
5. Do not use the existing production-URL APK (`mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk`) for staging write tests.

---

## 1) Local baseline being handed over

| Area | Evidence (Phase 8J re-verification, isolated local scope) |
|---|---|
| Backend | `npm --prefix backend run build` PASS; `npm --prefix backend run test:api` **124 PASSED, 0 FAILED** on `mongodb://127.0.0.1:27017/retail_cash_phase8j_test` with `NODE_ENV=test`, `APP_ENVIRONMENT=test` |
| Frontend | `npm --prefix frontend test` **6/6 PASS**; `npm --prefix frontend run build` PASS (19 routes + `sitemap.xml` + `robots.txt`) |
| Mobile | `typecheck` PASS; `npm --prefix mobile test` **6 PASSED, 0 FAILED**; lint 0 errors / 14 warnings; production audit 0 vulnerabilities |
| Dependencies | `npm audit --omit=dev`: **0 vulnerabilities** in backend, frontend, mobile |
| Browser E2E (Phase 8I) | Playwright Chromium **28 PASS, 0 FAIL** (12 customer, 4 security, 10 admin, 2 responsive; 39 route/viewport combos at 375/768/1440px, 0 horizontal overflow) |
| Android debug APK (Phase 8I) | `C:\b\android\app\build\outputs\apk\debug\app-debug.apk`, `com.retailcashsupplies.mobile`, `debug`, `1.0.0` / versionCode `1`, 181,277,848 bytes, SHA-256 `1745F118B35965209FAC905912169F1E7B68CEAF981326812CEFD5C5B635461D`, signed with `CN=Android Debug`; no physical device attached |
| Production APK | `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` untouched; signed with the company release certificate (`CN=Retail Counter & Cash Handling Supplies`) |

Local source/env config (not for staging/production): `backend/.env` points at loopback `127.0.0.1/retail_cash_supplies`; `frontend/.env.local` points at the existing public Render API and is Git-ignored; `mobile/.env` points at the emulator URL `http://10.0.2.2:5000/api`. All three must be overridden in staging build/deploy environments.

---

## 2) Staging architecture (all values to be supplied by the owner)

There is **no `render.yaml`, `vercel.json`, or `amplify.yml`** in the repository. Deployment is dashboard-configured. Suggested isolated naming (owner may choose alternatives):

| Component | Staging resource (create new) | Must NOT reuse |
|---|---|---|
| Backend | New Render Web Service, e.g. `retail-cash-api-staging`, Root Directory `backend` | Production Render service |
| Frontend | Vercel Preview deployment for the reviewed branch/commit, Root Directory `frontend` | Production custom domain and production Vercel env vars |
| Database | Separate Atlas staging cluster/project + separate DB user, DB name exactly `retail_cash_supplies_staging` | Production Atlas URI, user, or data |
| Email | `EMAIL_PROVIDER=disabled` initially; isolated staging sender only after separate approval | Production provider credentials / domain |
| Images | `PRODUCT_IMAGE_PROVIDER=disabled` initially; isolated staging media only after separate approval | Production Cloudinary credentials |
| Mobile | Separate staging build with `APP_ENVIRONMENT=staging` → package `com.retailcashsupplies.mobile.staging` | Production APK or production package ID |

### Build and start settings (from `DEPLOYMENT_GUIDE.md`, `frontend/package.json`, `backend/package.json`)
- **Render backend:** Root Directory `backend`; Build `npm run build:render` (equivalent: `npm install --include=dev --no-audit --no-fund && npm run build && npm prune --omit=dev --no-audit --no-fund`); Start `npm start`; Node `>=20.19.0` (`engines.node`); health check `/api/health/ready` (`/api/health` also reports readiness).
- **Vercel frontend:** Root Directory `frontend`; Build `npm run build`; default Vercel Node install; enable inclusion of files outside the root directory if required by the monorepo install layout (`outputFileTracingRoot` is set in `frontend/next.config.mjs:9-13`); Start via Next.js (`next start -p 3000` equivalent).
- **Build note (Phase 8L correction):** `typescript` is a `devDependency` in `backend/package.json`. `backend/package.json` now provides `build:render`, which installs devDependencies for compile, builds, then prunes devDependencies for runtime. Do not use plain `npm install && npm run build` when `NODE_ENV=production` omits devDependencies.

> **Phase 8L/8M correction:** For the authoritative staging dry-run sequence and gates, use `PHASE_8L_STAGING_DEPLOYMENT_CHECKLIST.md` and `documentation/STAGING_ENVIRONMENT.md`. Sections below retain historical Phase 8J context but stale items were corrected where source-confirmed.

---

## 3) Exact staging backend environment variables

Configure only in the new staging Render service. Names and safe values below; **no secret values are provided here**.

| Variable | Staging value / rule | Source |
|---|---|---|
| `NODE_ENV` | `production` (enables production provider gates) | `backend/.env.staging.example:1` |
| `APP_ENVIRONMENT` | `staging` (enables auto-index in staging and enforces DB name) | `backend/.env.staging.example:2`, `backend/src/config/db.ts:4-20` |
| `MONGODB_URI` | Staging-only Atlas URI whose **database name is exactly** `retail_cash_supplies_staging`; include the database name in the URI path; never a `mongodb://127.0.0.1` loopback URI | `backend/.env.staging.example:3`, `backend/src/config/db.ts:4-20` |
| `JWT_SECRET` | Unique staging secret, **at least 32 characters**, different from production and local | `backend/src/server.ts:119-121` |
| `CLIENT_URL` | Exact staging frontend origin(s) (e.g. the Vercel Preview URL), no trailing slash, comma-separated if multiple; never `*`, never the production domain; first origin is used for email action links | `backend/src/server.ts:30-40,125-127` |
| `ADMIN_SETUP_SECRET` | Separate staging-only secret, at least 32 characters, required only for `/api/auth/seed-admin` bootstrap | `backend/src/controllers/authController.ts:374-421` |
| `EMAIL_PROVIDER` | `disabled` (mock transport is blocked outside development/test) | `backend/.env.staging.example:7` |
| `PRODUCT_IMAGE_PROVIDER` | `disabled` | `backend/.env.staging.example:11` |
| `EMAIL_FROM`, `RESEND_API_KEY`, `BREVO_API_KEY` | Leave blank until a staging provider is separately approved | `backend/.env.staging.example:8-10` |
| `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `CLOUDINARY_FOLDER` | Leave blank except optional isolated staging folder; no production credentials | `backend/.env.staging.example:12-15` |
| `TRUST_PROXY_HOPS` | `0` by default. Set to `1` only after verifying the single trusted reverse-proxy hop on Render staging (check Render proxy/runtime behavior). Never set `true`/unbounded. | `backend/.env.staging.example`, `backend/src/config/env.ts:52-60`, `backend/src/server.ts:23-28` |
| `PORT` | Supplied by Render; do not hardcode | `DEPLOYMENT_GUIDE.md:60` |

Startup fail-closed checks: `JWT_SECRET >= 32`, `MONGODB_URI` in production, `CLIENT_URL` in production (`backend/src/server.ts:119-127`); staging additionally refuses a URI whose DB name is not `retail_cash_supplies_staging` (`backend/src/config/db.ts:4-20`).

Atlas Network Access must allow the **staging** Render service egress IPs; use a dedicated least-privilege DB user for staging.

---

## 4) Exact staging frontend environment variables

Set only on the staging Preview deployment (never in the committed `.env.local`, which targets the production Render API):

| Variable | Staging value / rule |
|---|---|
| `NEXT_PUBLIC_API_URL` | Exact staging backend HTTPS URL ending in `/api` (e.g. `https://<staging-render-host>/api`); **no invented host** — supply the verified staging service URL. Embedded at build time, so changing it requires a Preview rebuild. |
| `NEXT_PUBLIC_APP_NAME` | `"Retail Counter & Cash Handling Supplies"` (optional display name) |
| `NEXT_PUBLIC_SITE_URL` | Exact staging frontend origin (recommended so `sitemap.xml`, `robots.txt`, and canonical URLs do not fall back to `http://localhost:3000`; currently not present in `frontend/.env.staging.example`) |
| `NEXT_PUBLIC_GA_MEASUREMENT_ID` | **Omit** in staging unless a separate approved staging property + consent flow exists; GA4 is env-gated off by default |

`frontend/lib/api.ts:1-5,19-21` constructs the API base from `NEXT_PUBLIC_API_URL` and expects the `/api` suffix. `frontend/lib/analytics.ts:3-37` keeps analytics off when the measurement ID is unset.

---

## 5) Database, backup, and index handover

1. **Isolation:** staging DB `retail_cash_supplies_staging` on a separate staging Atlas cluster/project. Never point staging env vars at production, and never copy production data.
2. **No startup mutations:** `backend/src/server.ts:117-128` runs no migrations and no seeding. The demo seeder (`scripts/seed.ts:244-262`) and legacy price migration (`scripts/migrateLegacyProductPrices.ts:6-26`) are loopback + non-production/test only and cannot target Atlas.
3. **Indexes:** `backend/src/config/db.ts:22-31` enables auto-index creation in staging (`NODE_ENV=production` + `APP_ENVIRONMENT=staging`) and disables it in production. Confirm unique email/slug/SKU/`tokenHash` and TTL indexes exist in staging; production indexes require a separate approved backup + deliberate application afterwards.
4. **Backups / PITR:** no production Atlas backup/PITR has been verified. `backend/src/scripts/databaseBackup.ts` is a local loopback-only encrypted rehearsal tool (`_test` → `_restore_test`) and is **not** an Atlas backup client. Owner must inspect Atlas tier/Backups page and choose retention/PITR before any production launch (`documentation/DATABASE_BACKUP_RECOVERY.md`, `documentation/STAGING_ENVIRONMENT.md:125-140`).

---

## 6) Mobile staging handover

1. Use the EAS `staging` profile in `mobile/eas.json:23-32` (`APP_ENVIRONMENT=staging`, `android.buildType: apk`, `distribution: internal`). Replace the placeholder `https://<SET_STAGING_API_HOST>/api` with the verified staging HTTPS `/api` URL only after §7 step 1 passes.
2. For a local Gradle staging build, set **both** `APP_ENVIRONMENT=staging` and `EXPO_PUBLIC_API_URL=<staging HTTPS /api>` before prebuild/bundling. **Note:** `mobile/.env.staging.example` currently contains only a blank `EXPO_PUBLIC_API_URL` and omits `APP_ENVIRONMENT=staging`; setting only the URL can keep the production package ID and risk replacing the installed production app. Always set both.
3. Verify the resulting package is `com.retailcashsupplies.mobile.staging` via `aapt dump badging`, and confirm the bundle contains only the staging HTTPS API URL before installing on any device.
4. **EAS profile caveat (Phase 8M):** `mobile/eas.json` `preview`/`staging` now both set `APP_ENVIRONMENT=staging` and use guarded placeholder `https://<SET_STAGING_API_HOST>/api` (fail closed). Replace the host only after staging backend is verified; do not use the `production` profile for staging QA.
5. **Deep-link scheme (Phase 8K/8M):** `mobile/app.config.ts` gives staging distinct scheme/IDs (`retailcashsupplies-staging`, `com.retailcashsupplies.mobile.staging`) while production keeps `retailcashsupplies` / `com.retailcashsupplies.mobile`. Confirm the built artifact's scheme/package before device QA.
6. **Signing caveat:** `mobile/android/app/build.gradle` uses `keystore.properties` when present and fails closed for release tasks when missing unless `RCS_ALLOW_DEBUG_SIGNED_RELEASE=true` is explicitly set for an approved local debug-signed test. Keep release signing material in controlled storage; never commit it or temp copies.
7. **Physical device QA:** no device is attached (`adb devices` empty). Provide an approved physical Android device; do not perform staging write actions with the Phase 5 production-URL APK.

---

## 7) Staging verification sequence (execute only after approval)

| Step | Action | Expected evidence / stop condition |
|---|---|---|
| 1 | Deploy new staging backend; confirm connected DB name is `retail_cash_supplies_staging` | `GET /api/health/ready` → 200 `{"database":"connected"}`; logs/staging Atlas confirm DB name. **Stop** if production DB or wrong DB name appears. |
| 2 | Deploy staging Preview frontend with staging `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` | Preview loads; `/sitemap.xml`, `/robots.txt` use staging origin; no localhost fallback. |
| 3 | Verify CORS | Browser origin is the exact staging Preview origin; unapproved origins are rejected. **Stop** if production origin is allowed. |
| 4 | Create a disposable staging admin via `/api/auth/seed-admin` (only if `ADMIN_SETUP_SECRET` configured) and synthetic test users | Single admin bootstrap succeeds; second bootstrap refused. No real customer/vendor data. |
| 5 | Exercise customer/admin flows on staging | Catalogue, search/filter, compare, enquiry, feedback, auth, admin products/categories, CSV import, reports. With email disabled, verification/recovery return the documented unavailable response; with images disabled, upload returns the documented unavailable response. |
| 6 | Check isolation | Every created record is in `retail_cash_supplies_staging`; no production URL or secret in frontend/mobile bundles or logs. |
| 7 | Build and install staging APK on an approved physical device | Package `com.retailcashsupplies.mobile.staging`, staging HTTPS URL only; run read + write flows on staging API only; record device model, Android version, network type, issues (no tokens/passwords in report). |
| 8 | Record observations | Service logs, health status, errors, quotas, costs, and pass/fail per step. Only then mark staging verified. |

Reference: `documentation/STAGING_ENVIRONMENT.md:106-123` and `documentation/ANDROID_RELEASE_GUIDE.md:243-273`.

---

## 8) Phase 6 external 12-item checklist (why / prepared / missing / cost / approval / who)

Costs below are **not quoted as fixed prices**; they depend on provider tier, region, and current pricing. Owner must check dashboards before creating any paid resource. No paid service was activated in this project.

| # | External item | Why required | Prepared in code | Missing | Cost | Access / approval | Who should perform |
|---|---|---|---|---|---|---|---|
| 1 | Domain & DNS | Stable public addresses for web/API and email domain alignment | `CLIENT_URL` allow-list, `NEXT_PUBLIC_SITE_URL`/sitemap/robots/canonical support (`frontend/app/layout.tsx`, `sitemap.ts`, `robots.ts`) | Domain purchase/ownership decision, DNS records, exact staging/production hostnames | Domain registration/renewal (variable) | Owner approval + registrar/DNS account access | Owner / domain administrator |
| 2 | Hosting approval & provisioning | Code alone cannot run or serve users | Monorepo layout, package scripts, health endpoints `/api/health/live` and `/api/health/ready`, env examples; no IaC files | Approval to deploy; separate staging Render service + Vercel Preview (or approved host); manual dashboard config | Render/Vercel plan-dependent; staging resources may incur charge | Explicit owner approval + hosting account access; production deploy separately approved | Owner / DevOps operator |
| 3 | HTTPS / SSL | Encrypt traffic, enable secure cookies, browser trust | `secure` cookie in production (`backend/src/utils/jwt.ts:22-31`), mobile HTTPS-only validator (`mobile/config/env.ts:3-49`) | Provisioned TLS certs on real domains and live HTTPS/CORS/mixed-content verification | Usually included with hosting; custom cert/domain may vary | Owner approval + host/DNS access | Owner / hosting operator |
| 4 | MongoDB Atlas backup / PITR | Protect business data and define recovery objective | Local encrypted rehearsal tool (`scripts/databaseBackup.ts`, `testDatabaseBackup.ts`) + docs; **not** an Atlas backup client | Production cluster tier/backup/PITR/retention/restore drill; IP allowlist and least-privilege user review; production index review | Atlas tier + backup/PITR/retention charges (M0 optional backup: documented $0.10/day up to $3/month with payment method; dedicated tiers vary) | Explicit owner approval + Atlas dashboard access; production settings untouched | Owner / database administrator |
| 5 | Real email provider + domain auth | Verification/reset/enquiry notifications must actually reach inboxes | Provider adapters (`EMAIL_PROVIDER` Resend/Brevo/disabled), hashed expiring tokens, generic 202 responses, mock-only in dev/test | Approved provider + API key, verified `EMAIL_FROM` domain, SPF/DKIM/DMARC, inbox deliverability test with approved test inboxes | Provider plan/volume-dependent | Owner approval + provider & DNS access; never send to real customers without approval | Owner / email administrator |
| 6 | GA4 analytics | Measure traffic/conversion after launch | Env-gated GA4, `anonymize_ip`, PII key/value filtering, local tests; **currently disabled** (no measurement ID) | Real property ID, consent/privacy decision, `page_path` token-scrubbing fix before enabling GA, live event verification | GA4 free tier generally; consent/compliance tooling may cost | Owner/legal privacy approval + GA4 property access | Owner / marketing + privacy reviewer |
| 7 | Search Console (and Bing) | Indexing, crawl errors, sitemap submission | Dynamic `sitemap.xml` (public routes + active products/categories), `robots.txt`, canonical/noindex for private paths | Domain property verification, sitemap submission, live crawl/index check, correct `NEXT_PUBLIC_SITE_URL` | Free | Owner + DNS/HTML verification access | Owner / SEO operator |
| 8 | External uptime monitoring | Detect outages and failed health checks after deploy | `/api/health/live`, `/api/health/ready`, `X-Request-Id`, structured logs | External monitor(s), alert destinations, on-call ownership | Free tiers available; paid plans vary | Owner approval + monitoring account access | Owner / operations |
| 9 | Physical Android device testing | Verify real install, permissions, networks, deep links, UI | Debug APK built (`com.retailcashsupplies.mobile`), staging identity via `APP_ENVIRONMENT=staging`, minimal permissions | Approved physical device; staging APK + staging API URL; device QA report (no tokens/PII) | Device already owned or purchase cost | Owner approval + device access; no device attached in this workspace | Owner / mobile QA tester |
| 10 | Android release signing & distribution | Ship a trusted, signed app via approved channel | Release guide (`documentation/ANDROID_RELEASE_GUIDE.md`), EAS profiles, release cert exists locally & Phase 5 APK signed with it | Secure signing vault/rotation for ignored `keystore.properties`, fix silent debug-signing fallback, versionCode/versionName bump, Play Console listing/data-safety/privacy URL, store submission approval | Google Play one-time developer fee + possible EAS/build costs | Explicit owner/company approval + Play Console account; no submission performed | Owner / Android release manager |
| 11 | Business/legal/privacy/terms/contact content | Legal accuracy and customer trust before public release | Placeholder-aware UI and docs listing required content | Approved company name/address/phone/email/hours, GST details, terms, privacy policy, refund/support/commitment text, consent notice | Legal review/consultant cost if used | Owner + legal/business signoff | Owner / legal reviewer |
| 12 | Vendor data onboarding | Real catalogue/comparison data before public launch | Product/category schemas, admin UI, CSV import with validation, image upload adapter (disabled until provider approved) | Approved vendor list, product specifications, pricing, SKU/GSTIN accuracy, image rights, real vendor contact data | Vendor/data preparation cost; image provider costs if used | Owner approval + vendor agreements/data access; no real data used locally | Owner / catalogue & vendor manager |

---

## 9) Exact actions required from the user (owner)

1. **Decide and approve staging creation** (separate Render service, Vercel Preview, separate Atlas staging DB/user). Confirm no existing production service/domain may be changed.
2. **Provide staging values** through the hosting dashboards (never in chat): staging Atlas URI with DB `retail_cash_supplies_staging`, unique staging `JWT_SECRET` (>=32 chars), `ADMIN_SETUP_SECRET` (>=32 chars), exact staging frontend origin and staging backend `/api` URL, `NEXT_PUBLIC_SITE_URL`.
3. **Use Render build command `npm run build:render`** (source-confirmed in `backend/package.json` / `DEPLOYMENT_GUIDE.md`). Do not use plain `npm install && npm run build` when `NODE_ENV=production` omits devDependencies.
4. **Provide an approved physical Android device** and the verified staging HTTPS URL for a separate staging APK build (`APP_ENVIRONMENT=staging` + `EXPO_PUBLIC_API_URL`).
5. **Execute or delegate §7 verification** and record results; do not mark staging verified from local evidence alone.
6. **Review and decide on security-hardening items** in `PHASE_8J_SECURITY_AND_CONFIGURATION_AUDIT.md` (JWT duplication/localStorage & CSP, `trust proxy`, query validation, `/admin/*` server guard, GA4 `page_path` scrubbing, EAS preview/staging separation, deep-link scheme, debug-signed release fallback, `allowBackup`, keystore credential vault + rotation).
7. **Approve publishing the branch / committing Phase 8 work** if staging should deploy this code — currently all Phase 2–8 changes are uncommitted in the worktree.

## 10) Exact actions requiring company approval (not performed here)

- Any deployment to Render/Vercel/Amplify or other hosting, and any GitHub publish/PR/merge/release.
- Any creation, modification, or access of production MongoDB Atlas cluster, backup/PITR, users, or network allowlist.
- Any domain/DNS purchase or change, paid hosting/database/monitoring/email/image provider activation.
- Any real email sending, real customer/vendor data processing, or production catalogue publication.
- Any Android Play Console listing, release signing material handling, or store submission.
- Legal/business approval of company identity, GST/contact details, terms, privacy policy, and consent notices.

## 11) Handover sign-off (to be completed by the operator after real staging checks)

- [ ] Staging backend deployed; `/api/health/ready` 200; DB name `retail_cash_supplies_staging` confirmed.
- [ ] Staging frontend deployed; `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_SITE_URL` point to staging; sitemap/robots correct.
- [ ] CORS restricted to staging origin; no production origin allowed.
- [ ] Synthetic customer/admin flow pass on staging; no production data present.
- [ ] Email/images remain disabled unless separately approved with isolated credentials.
- [ ] Staging APK built with `com.retailcashsupplies.mobile.staging` and staging HTTPS URL; device QA recorded.
- [ ] No secrets in bundles/logs; logs, quotas, and costs recorded.
- [ ] Owner decision recorded on Phase 8J security findings and production Atlas backup/PITR before any production release.

Related documents: `PHASE_8J_FINAL_RELEASE_READINESS_REPORT.md`, `PHASE_8J_SECURITY_AND_CONFIGURATION_AUDIT.md`, `FINAL_SIR_21_POINT_STATUS.md`, `EXTERNAL_SETUP_AND_APPROVAL_REQUIRED.md`, `documentation/STAGING_ENVIRONMENT.md`, `DEPLOYMENT_GUIDE.md`, `documentation/ANDROID_RELEASE_GUIDE.md`, `documentation/DATABASE_BACKUP_RECOVERY.md`.
