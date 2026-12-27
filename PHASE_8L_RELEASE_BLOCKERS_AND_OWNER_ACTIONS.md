# Phase 8L — Release Blockers and Owner Actions

Date: 2026-12-24
Final decision (exactly one): **B. CONDITIONALLY READY FOR OWNER-APPROVED STAGING**

> **No production readiness claim.** Local verification is green, but staging deployment, external services, physical-device QA, and owner/company approvals have not been performed. Production deployment and public release remain blocked.

## 1. Decision rationale
- Local code/build/API/unit/browser E2E/responsive/isolation checks all pass: backend `142 PASSED, 0 FAILED`; frontend `9/9` + `next build`; mobile `8 PASSED, 0 FAILED` + typecheck + lint (0 errors / 14 warnings); production `npm audit --omit=dev` 0 vulnerabilities in all three apps; browser E2E `28 PASS, 0 FAIL` including 39 route/viewport checks with 0 horizontal overflow; isolated `NODE_ENV=production npm run build:render` PASS; Expo config isolation + Android export PASS.
- Phase 8L fixed 4 genuinely justified local issues (bounded `JWT_EXPIRES_IN`, placeholder secret rejection, `AuthContext` login race, staging proxy-hop doc gate) without changing the auth architecture or touching generated gitignored native files.
- What remains is **external provisioning, approval, and physical-device verification** — none of which is authorized or possible in this environment. Therefore **B**, not A (full production-ready) and not C/D (local regression is not broken).

## 2. Staging blockers (must clear before owner-approved staging)
| # | Blocker | Required owner action | Reference |
|---|---|---|---|
| S1 | All Phases 1–8L work is uncommitted on `continue/mobile-phases-2-7`; no GitHub publish approved | Approve committing/publishing the reviewed branch or specifying the exact commit for staging deploy | `PHASE_8L_STAGING_DEPLOYMENT_CHECKLIST.md` Global precondition 1 |
| S2 | No dedicated staging Atlas cluster/DB user; DB name must be exactly `retail_cash_supplies_staging` | Provision separate staging Atlas resource + least-privilege user + staging Render egress IP allowlist; supply URI via dashboard | Checklist §1 |
| S3 | No Render staging service; build command must be `npm run build:render` (not `npm install && npm run build`) | Create new staging Web Service, set Root Directory `backend`, Build `npm run build:render`, Start `npm start`, Health Check `/api/health/ready`, and supply staging-only `JWT_SECRET` / `ADMIN_SETUP_SECRET` (≥32 chars, no placeholders) | Checklist §2; `PHASE_8K_STAGING_CONFIGURATION_REPORT.md` §1 |
| S4 | No approved staging API host / frontend origin; Vercel Preview env unset | Supply exact staging HTTPS `/api` host and Preview origin; set `NEXT_PUBLIC_API_URL` and `NEXT_PUBLIC_SITE_URL` at build time; never duplicate `JWT_SECRET` into Vercel | Checklist §3 |
| S5 | `TRUST_PROXY_HOPS=0` until Render reverse-proxy hop verified | Verify single hop on staging, then optionally set `1` (never `true`); decide shared rate-limit store before horizontal scaling | Checklist §2; `documentation/STAGING_ENVIRONMENT.md` |
| S6 | EAS `preview`/`staging` fail closed on `<SET_STAGING_API_HOST>` | Set `APP_ENVIRONMENT=staging` + verified staging `EXPO_PUBLIC_API_URL`, build a separate staging APK, verify `com.retailcashsupplies.mobile.staging`, scheme, and bundle isolation | Checklist §4 |
| S7 | No physical Android device attached (`adb devices` empty); Gradle release-signing guard not executed | Provide approved physical device for staging APK QA; exercise `mobile/android/app/build.gradle:131` guard on next approved Gradle build | Checklist §4; `PHASE_8L_FINAL_REGRESSION_REPORT.md` §4 |
| S8 | `PHASE_8J_STAGING_HANDOVER_GUIDE.md` §2/§6 are stale relative to 8K/8L | Use `PHASE_8L_STAGING_DEPLOYMENT_CHECKLIST.md` + `PHASE_8K_STAGING_CONFIGURATION_REPORT.md` as the authoritative staging instructions | Checklist supersession notice |

## 3. Production / public release blockers (must clear after staging verification)
| # | Blocker | Owner / company action | Reference |
|---|---|---|---|
| P1 | Domain/DNS/HTTPS not provisioned or live-verified | Purchase/assign domains, DNS, TLS, live CORS/mixed-content/cert check | `PHASE_8J_STAGING_HANDOVER_GUIDE.md` §8 items 1–3 |
| P2 | Auth architecture migration undecided (long-lived dual cookie/Bearer + `localStorage`, no refresh rotation, no CSRF, no per-session revocation) | Review and approve the 10-point proposal; no migration implemented in Phase 8L | `PHASE_8L_AUTHENTICATION_MIGRATION_PROPOSAL.md` |
| P3 | Release signing credentials in ignored plaintext `mobile/android/keystore.properties` + `C:\Users\IRAM\rcs-release\release.keystore` | Decide secure vaulting and any rotation (signing identity preserved; no rotation/printing/deletion performed) | `PHASE_8K_SECURITY_IMPLEMENTATION_REPORT.md` §2 item 1 |
| P4 | Production Atlas backup/PITR/network/least-privilege/index review unverified | Inspect tier/Backups/PITR, configure retention, run approved restore drill, apply production indexes deliberately | §8 item 4; `documentation/DATABASE_BACKUP_RECOVERY.md` |
| P5 | Real email provider + domain auth absent (`EMAIL_PROVIDER=disabled` outside dev/test) | Approve provider/API key, verified `EMAIL_FROM`, SPF/DKIM/DMARC, inbox deliverability tests | §8 item 5 |
| P6 | Real GA4 property/consent/live event verification absent; `<GoogleAnalytics />` mounts layout-wide (`frontend/app/layout.tsx:50`) | Decide consent/privacy posture and real Measurement ID; verify no PII/private-page events live | §8 item 6; `PHASE_8L_FINAL_REGRESSION_REPORT.md` §4 |
| P7 | Search Console/Bing verification and sitemap submission absent | Verify domain property, submit sitemap, check indexing/crawl errors | §8 item 7 |
| P8 | External uptime monitoring/alerting absent | Configure monitors on `/api/health/live` and `/api/health/ready`, alert destinations, on-call owner | §8 item 8 |
| P9 | Play Console listing, version bump, release signing/distribution unapproved | Approve store submission, data-safety/privacy URL, release track, and signed artifact | §8 item 10 |
| P10 | Business/legal/privacy/terms/contact content and real vendor catalogue data missing | Approve company/GST/contact details, terms, privacy/refund/support text, vendor data and image rights | §8 items 11–12 |
| P11 | Documented residual code issues pending migration/hardening | Prioritize as appropriate: JWT role from token (`authMiddleware.ts:95-96`), logout cookie preference + swallowed DB errors (`authController.ts:270-279`), non-uniform 400 on unknown boolean params, raw error logging in maintenance scripts (`testApi.ts:1916`, `seed.ts:350`, `migrateLegacyProductPrices.ts:62`), login page ignoring sanitized `next` (`frontend/app/login/page.tsx:24-29`), shared rate-limit store | `PHASE_8L_FINAL_REGRESSION_REPORT.md` §4 |
| P12 | Final owner/stakeholder acceptance signoff | Review 21-point status and all Phase 8L reports, then sign off (or request further changes) | `FINAL_SIR_21_POINT_STATUS.md` |

## 4. Exact owner action checklist (next steps, in order)
1. Decide whether to approve staging creation and publishing the current branch/commit (S1).
2. Provide staging Atlas DB/user + Atlas egress IP approval (S2) and Render/Vercel account access.
3. Configure Render staging service with Build `npm run build:render`, Start `npm start`, env values from `PHASE_8L_STAGING_DEPLOYMENT_CHECKLIST.md` §2, `TRUST_PROXY_HOPS=0` initially (S3/S5).
4. Supply the verified staging HTTPS `/api` host and Preview origin; configure Vercel Preview `NEXT_PUBLIC_API_URL` + `NEXT_PUBLIC_SITE_URL` and rebuild (S4).
5. Execute Checklist §1–§4 and the 8-step post-deploy verification, using synthetic data only; confirm `/api/health/ready` DB name `retail_cash_supplies_staging` and staging CORS.
6. Set `APP_ENVIRONMENT=staging` + staging `EXPO_PUBLIC_API_URL`, build the separate staging APK, and run physical-device QA (S6/S7); exercise the Gradle signing guard on that approved build.
7. Decide on the 10-point authentication migration (P2) and signing credential vaulting/rotation (P3) before any production work.
8. Clear P1, P4–P10 and sign off (P12) before production deployment. No production action is authorized by this report.

## 5. Status vocabulary and 21-point summary
`FINAL_SIR_21_POINT_STATUS.md` is updated to Phase 8L with conservative totals: **8 completed and verified locally / 11 partially completed / 2 blocked by external setup / 0 N/A**. "Completed and verified locally" does **not** mean production or external verification.

See also:
- `PHASE_8L_FINAL_REGRESSION_REPORT.md` — independent Phase 8K verification, fixes, commands, counts, unresolved issues.
- `PHASE_8L_AUTHENTICATION_MIGRATION_PROPOSAL.md` — 10-point proposal (not implemented).
- `PHASE_8L_STAGING_DEPLOYMENT_CHECKLIST.md` — 4-service dry-run checklist (not executed).
- `PHASE_8J_STAGING_HANDOVER_GUIDE.md` §8 — 12-item external checklist (why / prepared / missing / cost / approval / who).
