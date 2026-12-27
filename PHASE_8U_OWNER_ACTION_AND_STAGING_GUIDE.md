# PHASE 8U — Owner Action & Owner-Approved Staging Guide

Date: 2026-12-27
Project: Retail Counter & Cash Handling Supplies
Branch / HEAD: `continue/mobile-phases-2-7` / `0a608f5`
Budget constraint: **₹0** — no paid services, domain purchase, cloud provisioning, deploy, commit, push, merge or production access performed here.
Final decision: **C. READY FOR OWNER-APPROVED STAGING, subject to explicitly listed prerequisites** (not production-ready).

---

## 1. What is already done locally (verified)

| Area | Evidence |
|---|---|
| Backend build + API | `npm run build` exit `0`; `npm run test:api` **155 PASSED / 0 FAILED** on isolated `retail_cash_8u_api_test` |
| Backup/restore rehearsal | `npm run test:backup` **11 PASS / 0 FAIL** on isolated loopback `_test` DBs (`RCS_BACKUP_TEST_MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_backup_8u_test`) |
| Seed / demo data | `npm run seed` exit `0`; 4 categories, 16 labelled MOCK/DEMO products, 0 non-demo, 4 per status, 1 of each status per category; idempotent + demo-only guards |
| Frontend | typecheck `0`, `npm test` **13 PASS / 0 FAIL**, `npm run lint` `0` errors / 14 warnings (exit `0`), `npm run build` exit `0` |
| Mobile | typecheck `0`, `npm test` **8 PASS / 0 FAIL**, `npm run lint` `0` errors / 14 warnings (exit `0`), Expo staging Android export `0` |
| Dependencies | `npm audit --omit=dev`: `0` vulnerabilities in backend, frontend, mobile |
| Local services | `/api/health` and `/api/health/ready` HTTP `200`, `database: "connected"` |
| Browser | live Chromium checks of homepage, catalogue, all 4 categories, stock filters, empty state, compare, enquiry/feedback, auth routes, sitemap (23 URLs), robots.txt; admin routes `307 → /login` |
| Local config | `frontend/.env.local` byte-for-byte unchanged (109 bytes): `NEXT_PUBLIC_API_URL=http://localhost:5000/api`, `NEXT_PUBLIC_APP_NAME="Retail Counter & Cash Handling Supplies"` |

Original 21-point status remains **8 COMPLETED / 10 PARTIAL / 2 BLOCKED / 1 NOT APPLICABLE / 0 PENDING = 21 (38.1%)** — locally verified only, no inflation. See `FINAL_SIR_21_POINT_STATUS.md` and `PHASE_8U_FINAL_WHOLE_PROJECT_COMPLETION_REPORT.md`.

---

## 2. Owner decisions required before staging (D1–D13)

Review and record decisions in `PHASE_8P_OWNER_SUPERVISOR_DECISION_REGISTER.md` before provisioning anything external:

1. Confirm the approved release scope (B2B catalogue/comparison/enquiry only; **no checkout/payment** — requirement 11 remains NOT APPLICABLE).
2. Confirm that all 16 catalogue products are **MOCK/DEMO** with illustrative prices, pack tiers, specifications and stock statuses, and approve the public demo disclaimers.
3. Decide whether real supplier/vendor onboarding is deferred until after staging signoff.
4. Approve separate staging infrastructure (Atlas staging cluster/project + Render staging Web Service + Vercel Preview), distinct from any production account.
5. Approve the **exact** staging MongoDB database name `retail_cash_supplies_staging` (hard guard in `backend/src/config/db.ts`, `assertStagingDatabaseTarget()`).
6. Approve auth migration direction (existing JWT/cookie + `tokenVersion` vs HttpOnly/SameSite + CSRF + refresh rotation; see `PHASE_8L_AUTHENTICATION_MIGRATION_PROPOSAL.md` and `PHASE_8N_AUTHENTICATION_MIGRATION_DECISIONS.md`).
7. Approve email provider direction (keep `EMAIL_PROVIDER=disabled` in staging until owner supplies a verified sending domain and provider credentials).
8. Approve consent/privacy decision for GA4 (keep `NEXT_PUBLIC_GA_MEASUREMENT_ID` unset until a real staging property and privacy notice are approved).
9. Approve staging Android API host and release-signing strategy; **do not replace** `https://<SET_STAGING_API_HOST>/api` in `mobile/eas.json` with an invented URL.
10. Approve the business definitions for admin reports (#19 monthly/daily trends, #20 daily user acquisition UTC windows).
11. Approve legal/privacy/terms/contact content (Indian B2B GSTIN/demo notices) before public exposure.
12. Assign owner-controlled secret storage (no secrets pasted into chat, tickets, or reports).
13. Sign off the stop conditions in Section 7 before any production attempt.

---

## 3. Owner-approved staging sequence (exact ₹0 / free-tier path)

None of these steps were executed by Phase 8U. Perform them only after Section 2 approvals and using owner-controlled accounts/credentials.

### 3.1 Separate MongoDB Atlas staging cluster
- Create a **new** staging cluster/project on the free M0 tier (or owner-approved tier); do **not** reuse a production cluster.
- Set the URI database path to **exactly** `retail_cash_supplies_staging` (the staging guard refuses any other name).
- Restrict Network Access to the Render staging egress IPs; use a dedicated staging DB user.
- Note: M0 has no PITR/continuous backup; production backup/PITR and an approved restore drill are a separate paid-tier/owner decision (blocked item #5).

### 3.2 Render staging Web Service (backend)
- Create a **new** staging Web Service from the reviewed branch/commit (`0a608f5` or later reviewed commit); build command `npm run build:render`, start command from `backend/package.json`.
- Set `APP_ENVIRONMENT=staging`, `MONGODB_URI` with `retail_cash_supplies_staging`, `CLIENT_URL` to the **exact** Vercel Preview origin(s), `JWT_SECRET` (unique staging ≥32 chars), `EMAIL_PROVIDER=disabled`, `PRODUCT_IMAGE_PROVIDER=disabled`, `TRUST_PROXY_HOPS=0` until Render proxy hop count is confirmed (bounded 0–2).
- Verify `GET https://<staging-render-host>/api/health` and `/api/health/ready` return `200` with `database: "connected"`.
- Seed demo data only after confirming the target DB name; never seed a production DB.

### 3.3 Vercel Preview (frontend)
- Create a Preview deployment of the reviewed branch; set **build-time** `NEXT_PUBLIC_API_URL=https://<approved-staging-render-host>/api`.
- Leave `NEXT_PUBLIC_GA_MEASUREMENT_ID` unset unless an approved staging GA4 property exists.
- Set `NEXT_PUBLIC_SITE_URL` to the exact Preview origin so `/sitemap.xml` and `/robots.txt` do not emit localhost URLs.
- Confirm Preview origin is listed in Render `CLIENT_URL` (CORS allowlist).

### 3.4 Staging smoke checks (owner/QA)
- Public routes: `/`, `/products`, 4 `/categories/*`, `/enquiry`, `/compare`, `/sitemap.xml` (23 URLs), `/robots.txt`.
- All 5 stock options across all 4 categories (`20` combinations) plus zero-result hint and clear/reset controls.
- Auth: register/login/logout, forgot/reset/verify flows (mock/disabled transport — no real inbox delivery).
- Admin: `307 → /login` when signed out, RBAC and reports when signed in.
- Mobile: after owner approves the staging HTTPS host, replace `https://<SET_STAGING_API_HOST>/api` in `mobile/eas.json` (or build env), run `APP_ENVIRONMENT=staging` Expo Android export/build, install on a real device, and test catalogue/enquiry/compare/auth/deep links against the verified staging backend.

---

## 4. Local verification commands (safe to rerun anytime)

Keep a single dev chain per service. **Never run `npm run build` while `next dev` is active** — stop dev → build → remove gitignored `frontend/.next` → restart dev.

```powershell
cd backend
npm run build
$env:NODE_ENV='test'
$env:RCS_API_TEST_MONGODB_URI='mongodb://127.0.0.1:27017/retail_cash_8u_api_test'
$env:MONGODB_URI='mongodb://127.0.0.1:27017/retail_cash_8u_api_test'
npm run test:api
$env:RCS_BACKUP_TEST_MONGODB_URI='mongodb://127.0.0.1:27017/retail_cash_backup_8u_test'
npm run test:backup
npm run seed

cd ../frontend
node ./node_modules/typescript/bin/tsc --noEmit
npm test
npm run lint
npm run build

cd ../mobile
node ./node_modules/typescript/bin/tsc --noEmit
npm test
npm run lint
$env:APP_ENVIRONMENT='staging'
$env:EXPO_PUBLIC_API_URL='https://<SET_STAGING_API_HOST>/api'
node ./node_modules/expo/bin/cli export --platform android --output-dir "C:\Users\IRAM\AppData\Local\Temp\opencode\phase8u-expo-export"
```

Note: the backup rehearsal uses `RCS_BACKUP_TEST_MONGODB_URI`; on this machine local MongoDB listens on `127.0.0.1:27017`, not the default `27018`.

---

## 5. Real mail, DNS/TLS, GA4 & Search Console preparation (not activated)

- **Real email (#4):** choose Resend/Brevo/SMTP, provide `EMAIL_FROM`, API key or SMTP credentials, verify the sending domain with SPF/DKIM/DMARC, then test forgot-password, reset and verification links to a real inbox. Keep `EMAIL_PROVIDER=disabled` / mock until approved. Mock email works locally.
- **HTTPS/domain (#7):** purchase/assign a domain (out of ₹0 scope if paid), configure DNS, hosted TLS certificate, HTTP→HTTPS redirect, HSTS, and verify live HTTPS + CORS from both web and Android origins. Do not claim HTTPS operational before live verification.
- **GA4 (#13, #15–#17):** create a real GA4 property, obtain `G-...` Measurement ID, decide consent/privacy notice, then verify `sign_up`, `generate_lead` and `feedback` events in live reports. PII-safe helper (`frontend/lib/analytics.ts`) strips query strings, private paths and sensitive keys.
- **Search Console (#14):** verify domain property, submit `/sitemap.xml`, confirm indexing; requires a live verified domain.
- **Monitoring (#6, #18):** configure zero-cost external uptime/health checks on `/api/health/ready` and error alerting; verify deployed env configuration and `X-Request-Id` correlation.

---

## 6. Production readiness gate (NOT MET)

Do not promote to production until all of the following are complete and accepted:

1. Staging owner signoff and D1–D13 decisions recorded.
2. Real supplier/vendor catalogue data replacing MOCK/DEMO data, with confirmed prices, pack tiers, specifications and availability.
3. Production Atlas cluster with network/IP allowlist, PITR/continuous backup, and an owner-approved restore drill (item #5).
4. Real email provider + verified domain + SPF/DKIM/DMARC + inbox delivery proof (item #4).
5. Live HTTPS/domain/CORS verification (item #7), external uptime/alerting (items #6, #18).
6. Deployed Lighthouse/field performance audit (item #12), real GA4 + consent + live event verification (items #13, #15–#17), Search Console verification/indexing (item #14).
7. Physical Android device QA, release signing and staged APK validation (item #9).
8. Auth migration/security/WAF review and production secrets vaulting (items #3, #10).
9. Legal/privacy/terms/contact signoff and final owner/stakeholder acceptance.

---

## 7. Stop conditions (hard no-go)

- Any request to seed, restore, back up or point staging at a **production** database or origin.
- Any invented staging URL substituted for `https://<SET_STAGING_API_HOST>/api` before owner approval.
- Any change to `frontend/.env.local`, localhost URLs, API routes, category/product slugs, MongoDB connection configuration, Render/Vercel config, or env variable names.
- Any destructive Git operation (`reset --hard`, `clean`, deleting untracked files), commit, push, merge, deploy, paid service, or billing/domain purchase.
- Any claim of live HTTPS, real email delivery, GA4/Search Console verification, production backup drill, physical device QA, or production readiness without evidence.

---

## 8. Reference documents

- `PHASE_8U_FINAL_WHOLE_PROJECT_COMPLETION_REPORT.md` — 23-section final whole-project audit and evidence.
- `FINAL_SIR_21_POINT_STATUS.md` — authoritative original 21-point checklist wording, numbering and totals.
- `PHASE_8T_COMPLETE_PROJECT_AUDIT_AND_IMPLEMENTATION_REPORT.md` — demo stock enablement and browser proof.
- `PHASE_8P_OWNER_SUPERVISOR_DECISION_REGISTER.md` — owner decisions D1–D13.
- `PHASE_8P_EXTERNAL_STAGING_READINESS_CHECKLIST.md` — detailed external staging checklist.
- `documentation/DATABASE_BACKUP_RECOVERY.md`, `documentation/STAGING_ENVIRONMENT.md`, `DEPLOYMENT_GUIDE.md`, `ZERO_BUDGET_DEPLOYMENT_PLAN.md`.
