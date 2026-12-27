# Phase 8P — Owner/Supervisor Decision Register

Date: 2026-12-25
Purpose: Explicit, decision-ready register covering **every deferred item from Phase 8O** (D1–D10 in `PHASE_8O_SUPERVISOR_DISCUSSION_ITEMS.md`), expanded into 13 separate decisions (splitting auth migration into architecture, refresh/session lifecycle, HttpOnly+CSRF, and mobile SecureStore; separating production backup/DR and final release scope). **None of these changes was implemented in Phase 8O or Phase 8P.**

Approval legend: **Supervisor approval** = architecture/security/technical sign-off; **Owner approval** = business, budget, credentials, publication, or deployment authorization. Most items require both.

---

## D1. Authentication migration architecture

- **Current situation:** `backend/src/controllers/authController.ts:75-83,139` issues an HS256 JWT in login/register JSON bodies and also sets an httpOnly cookie; `backend/src/middleware/authMiddleware.ts` uses `tokenVersion` + live DB `role`/`email`; `JWT_EXPIRES_IN` ≤30d; `assertSigningSecret()` rejects placeholders. Phase 8O added live-role authority and dual-credential logout as narrow mitigations.
- **Choices:**
  1. **A (Recommended):** Approve a phased migration to short-lived access tokens + refresh/session model with dual-read/dual-write transition, mobile version gate, and rollback plan (`PHASE_8L_AUTHENTICATION_MIGRATION_PROPOSAL.md`, `PHASE_8N_AUTHENTICATION_MIGRATION_DECISIONS.md`).
  2. **B:** Keep the current `tokenVersion` JWT design long-term, shorten `JWT_EXPIRES_IN` (e.g. 24h–7d), and document residual risk.
  3. **C:** External managed auth provider (e.g. Auth0/Clerk) — replaces the existing in-stack auth design.
- **Advantages / disadvantages:** A fixes XSS token exposure and revocation gaps while preserving Next.js/Express/MongoDB, but is a cross-cutting breaking change needing staging + device QA. B is cheapest and fastest but leaves ≤30d tokens and `localStorage` exposure. C offloads auth but adds vendor cost, external dependency, and a rewrite of current controllers/contexts.
- **Security / cost / maintenance:** A has highest long-term security value, moderate engineering cost, added `Session` collection maintenance. B is low cost with accepted residual risk. C has recurring vendor cost and migration complexity.
- **Recommended option:** **A**, executed as a dedicated approved phase (P1) **before** real external accounts are allowed.
- **Supervisor approval required before implementation:** **Yes** (plus owner go/no-go on timing/cost).

## D2. Refresh-token rotation and session lifecycle

- **Current situation:** No `Session` collection; only `User.tokenVersion` global revocation on logout/password reset; no refresh endpoint, rotation, reuse detection, or per-device revocation.
- **Choices:**
  1. **A (Recommended):** Mongo `Session` collection storing hashed opaque refresh tokens, rotation on every refresh, reuse detection, per-device logout, bounded expiry, short-lived access token (15–30 min).
  2. **B:** Keep single long-lived JWT with `tokenVersion`, add explicit `/api/auth/revoke-all-devices` endpoint only.
  3. **C:** Stateless access token reissue using refresh JWT without session records (no reuse detection/per-device revocation).
- **Advantages / disadvantages:** A gives true session control and stolen-token detection at the cost of a new collection and client refresh flow. B is minimal but no rotation. C avoids DB state but cannot revoke individual sessions or detect replay.
- **Security / cost / maintenance:** A improves breach containment; needs TTL index cleanup and session-pruning policy. B/C lower maintenance, weaker security.
- **Recommended option:** **A**, coupled to D1 rollout with a dual-read window.
- **Supervisor approval required:** **Yes** (schema/session-lifecycle change).

## D3. HttpOnly cookies and CSRF protection

- **Current situation:** Browser auth already sets an httpOnly cookie, but login/register also return the JWT in JSON and `frontend/context/AuthContext.tsx` + `frontend/lib/api.ts:26-43` store a Bearer token in `localStorage`; `backend/src/server.ts` CORS allowlist uses `credentials: true`; no CSRF token/origin enforcement on state-changing cookie requests.
- **Choices:**
  1. **A (Recommended):** Browser uses HttpOnly + Secure + SameSite cookie exclusively; remove JWT from JSON bodies for browser flow and remove frontend `localStorage`; add CSRF double-submit/synchronizer token + origin check on all cookie-authenticated mutations.
  2. **B:** Keep dual cookie + `localStorage` Bearer flow, add `Content-Security-Policy` and origin checks only.
  3. **C:** Cookie-only without CSRF token (SameSite=Lax only).
- **Advantages / disadvantages:** A removes XSS token theft path and adds CSRF defense, but requires careful rollout to avoid breaking mobile and cross-origin Preview setups. B is low-risk but XSS exposure remains. C is simpler but SameSite alone does not cover all CSRF scenarios.
- **Security / cost / maintenance:** A is the strongest browser posture; adds CSRF state handling and staging CORS verification. B/C lower effort with known residual risk.
- **Recommended option:** **A**, gated on D1/D2 and staging verification of `CLIENT_URL` and cookie `Secure`/`SameSite` behavior.
- **Supervisor approval required:** **Yes** (breaking browser auth contract).

## D4. Mobile SecureStore authentication

- **Current situation:** `mobile/context/AuthContext.tsx` stores the JWT in `expo-secure-store` (`rcchs_auth_token`), has offline-aware `pendingSessionValidation`, global 401 handling, and GET-only bounded retries; `mobile/config/env.ts` requires HTTPS for non-dev API URLs; `mobile/constants/market.ts:81-86` defines deep links.
- **Choices:**
  1. **A (Recommended):** Migrate mobile to the D2 refresh-token flow with SecureStore holding refresh token, short-lived in-memory access token, explicit minimum-client-version gate before disabling body tokens.
  2. **B:** Keep SecureStore JWT, align `JWT_EXPIRES_IN` to a shorter TTL, rely on `tokenVersion` logout revocation.
  3. **C:** Device biometrics + SecureStore refresh token (A plus local unlock).
- **Advantages / disadvantages:** A aligns mobile with session rotation and per-device revocation, but requires staging APK + physical-device QA. B is simplest, no new mobile release required. C adds UX/auth complexity and device-permission handling.
- **Security / cost / maintenance:** A/C improve stolen-token containment; B is lower cost with long-lived token risk. A needs device QA time and app version coordination.
- **Recommended option:** **A** (C optional later if owner requires biometric lock).
- **Supervisor approval required:** **Yes** (mobile auth contract + release coordination; owner approval for device QA).

## D5. Production MongoDB index rollout

- **Current situation:** `backend/src/config/db.ts:22-24` disables `autoIndex` in production unless `APP_ENVIRONMENT=staging`; Phase 8O added 9 compound indexes in `backend/src/models/{Category,Enquiry,Product,User}.ts`; existing unique/TTL indexes (`email`, `slug`, `sku`, `tokenHash`, `expiresAt`) also need production confirmation.
- **Choices:**
  1. **A (Recommended):** Approved, versioned `createIndexes` migration runbook executed against staging first, then production during a low-traffic window with verification and rollback notes.
  2. **B:** Temporarily enable `autoIndex` on production startup (not recommended; startup index builds on live data).
  3. **C:** Manual Atlas UI index creation checked off against a documented index manifest.
- **Advantages / disadvantages:** A is predictable, reviewable, and safe for production; requires an ops step. B risks startup latency/locks. C is simple but error-prone and undocumented in code.
- **Security / cost / maintenance:** A avoids accidental collection scans and keeps index state reproducible; minimal direct cost, moderate ops discipline.
- **Recommended option:** **A**.
- **Supervisor approval required:** **Yes** (production data-layer change; owner approval for production execution).

## D6. Shared rate-limit storage

- **Current situation:** `backend/src/middleware/rateLimiter.ts` uses in-memory `express-rate-limit` (auth, enquiry, upload, centralized `feedbackLimiter`); `TRUST_PROXY_HOPS=0` default; no verified proxy hop count on Render.
- **Choices:**
  1. **A (Recommended):** Keep in-memory for single-instance staging; approve Redis/Upstash (or Mongo-backed) shared store before horizontal scaling; verify Render's single proxy hop before setting `TRUST_PROXY_HOPS=1`.
  2. **B:** Stay in-memory with single-instance production only and documented scaling ceiling.
  3. **C:** Adopt shared store immediately (including staging) to remove per-instance discrepancy.
- **Advantages / disadvantages:** A defers cost until scale is real while defining the threshold. B is cheapest but blocks multi-instance deployment and can misidentify client IP behind a proxy. C is consistent across environments but adds a new external dependency/cost now.
- **Security / cost / maintenance:** A/B leave rate-limit bypass risk under multiple instances until addressed; C raises infra cost and secret management. Never set `TRUST_PROXY_HOPS=true` (rejected by `parseTrustProxyHops`).
- **Recommended option:** **A**.
- **Supervisor approval required:** **Yes** (infra/architecture choice; owner budget for Redis if C or later A phase).

## D7. Search architecture

- **Current situation:** `backend/src/controllers/productController.ts:197-205` and `enquiryController.ts:210-218` use length-capped, regex-escaped case-insensitive `$regex`; `Product.ts:166` has a text index not used by `$regex`; `queryParams.ts` blocks operator injection. Safe now, but unindexed scans as catalogue grows.
- **Choices:**
  1. **A (Recommended):** Keep current safe escaped `$regex` for initial/staging volumes; migrate to indexed text search / Atlas Search when catalogue exceeds an agreed threshold (e.g. >5k products or measured slow queries).
  2. **B:** Implement MongoDB `$text` index query now (changes matching semantics: no partial substring matches).
  3. **C:** Adopt Atlas Search now (paid tier dependency, index sync, query contract change).
- **Advantages / disadvantages:** A avoids premature complexity and preserves current UX. B is in-stack and free but changes search behavior. C gives best relevance/scale but adds Atlas Search cost and complexity.
- **Security / cost / maintenance:** A/B stay in-stack with no external vendor; C adds vendor tier and index maintenance. All options must keep `queryParams.ts` scalar-only validation.
- **Recommended option:** **A**.
- **Supervisor approval required:** **Yes** (B/C change query semantics/indexes).

## D8. Production backup and disaster recovery

- **Current situation:** `backend/src/scripts/databaseBackup.ts` is a **loopback-only**, `*test`-target encrypted rehearsal tool (`AES-256-GCM` + `scrypt`), not an Atlas client; Phase 8O local rehearsal passed 11/0 after setting loopback URI (first default-port-27018 attempt failed); restore recreates unique indexes after bulk inserts, so duplicates could leave a partially restored DB. No Atlas backup/PITR/restore drill exists.
- **Choices:**
  1. **A (Recommended):** Owner-approved Atlas backup + PITR tier with documented RPO/RTO, restricted DB user, scheduled restore drill, and an approved atomic restore runbook before production data exists.
  2. **B:** Rely on Atlas default backups only without a restore drill or RPO/RTO definition.
  3. **C:** Build a custom Atlas API backup/restore tool in-house.
- **Advantages / disadvantages:** A provides real recoverability evidence; paid tier and operator time required. B is minimal cost but unproven recovery. C is high effort and duplicates provider capability.
- **Security / cost / maintenance:** A/Paid Atlas backup/PITR costs vary by cluster tier and retention (documented M0 optional backup is not a production DR strategy); access must remain least-privilege. Maintenance = periodic restore drills.
- **Recommended option:** **A**.
- **Supervisor approval required:** **Yes** (data-protection design); **Owner approval required** (budget + Atlas dashboard access).

## D9. Configuration and legacy-code consolidation

- **Current situation:** `frontend/tailwind.config.js` and `.ts` near-identical; root `tailwind.config.js` + `postcss.config.js` vs `frontend/*`; `mobile/App.tsx`, `mobile/index.ts`, `mobile/src/**` (13 tracked files) unused by `expo-router/entry`; unused frontend deps `clsx`, `tailwind-merge`, `zod`; both Expo Router and React Navigation packages + `"retail-counter-cash-handling-supplies-monorepo": "file:.."` in `mobile/package.json`; `frontend/lib/market.ts:1-7` imports `../../backend/src/config/market`; stale `mobile/AGENTS.md`. **Preservation rule forbade any deletion in Phase 8O/8P.**
- **Choices:**
  1. **A (Recommended):** Dedicated approved cleanup PR after release scope is decided: pick authoritative Tailwind/PostCSS config, deprecate `mobile/src/**` deliberately, remove unused deps with lockfile verification, extract shared `market` config or duplicate intentionally, update `mobile/AGENTS.md`.
  2. **B:** Leave all duplicates/legacy files untouched indefinitely and document them as accepted debt.
  3. **C:** Clean up immediately in the current dirty worktree before release-scope decision.
- **Advantages / disadvantages:** A reduces confusion and build ambiguity with full test verification; requires careful deletion approval. B avoids risk but keeps build/dependency ambiguity. C risks touching pre-existing work without owner signoff.
- **Security / cost / maintenance:** A lowers long-term maintenance and dependency surface; moderate regression-test cost. B has ongoing confusion cost. C is unsafe under the preservation rule.
- **Recommended option:** **A** (never C).
- **Supervisor approval required:** **Yes** (exact deletion/scope list); **Owner approval required** (release scope).

## D10. Frontend refactoring

- **Current situation:** `frontend/app/products/page.tsx` and `frontend/app/categories/[slug]/page.tsx` duplicate ~300 lines of filter/sort/pagination/drawer/grid logic; no shared Button/Input/Modal primitives; admin modals lack `role="dialog"`/focus trap; desktop category nav single non-wrapping row; catalog/detail/admin pages CSR-heavy; home/admin dashboard/admin enquiries fetch errors still console-only. Phase 8O added catalog error banners, a11y labels, and removed 2 unused declarations.
- **Choices:**
  1. **A (Recommended):** Incremental: extract a shared catalog hook/component + shared UI primitives + dialog semantics + user-facing error banners on remaining pages; defer server-component migration.
  2. **B:** Full server-component/SEO-oriented rewrite of catalog/detail/admin pages.
  3. **C:** No refactor; keep current duplication with documented debt.
- **Advantages / disadvantages:** A reduces duplication with contained risk and testable behavior. B improves SEO/perf but is a broad refactor with regression risk. C is zero cost but slows future fixes.
- **Security / cost / maintenance:** A improves accessibility/maintainability; B has highest engineering cost; C leaves UX/a11y gaps.
- **Recommended option:** **A**, after D9 cleanup and only if resources allow (P2/P3, not a blocker for staging).
- **Supervisor approval required:** **Yes** (scope approval; not executed in 8P).

## D11. API response-envelope and validation standardization

- **Current situation:** Most routes return `{success,message,data}` but health endpoints (`backend/src/server.ts:68-108`) and several GETs omit `message`; CSV header errors normalized in Phase 8O to `{field,message}[]`; `backend/src/middleware/validate.ts:7` validates `req.body` only, while query/params rely on `queryParams.ts` + ad hoc ObjectId guards across 36 routes.
- **Choices:**
  1. **A (Recommended):** Versioned standardization: add Zod `req.query`/`req.params` schemas to all 36 routes and unify response envelope behind an explicit contract version, with backward-compatible tolerances for existing clients.
  2. **B:** Standardize query/params Zod only; keep current response shape differences.
  3. **C:** Leave as is; rely on existing scalar-only helpers and endpoint-by-endpoint guards.
- **Advantages / disadvantages:** A gives uniform validation/contracts but has breaking-change risk for mobile/web clients and requires coordinated release. B improves input safety without contract churn. C is lowest cost with remaining inconsistency.
- **Security / cost / maintenance:** A/B reduce attack surface and ambiguity; A needs contract/version documentation and client tests.
- **Recommended option:** **B first** (P2 security hygiene), then A only with explicit client-version plan.
- **Supervisor approval required:** **Yes** (API contract change).

## D12. Logging and PII policy

- **Current situation:** Phase 8O aligned `X-Request-Id` with error/404 JSON and structured JSON access logs (requestId + path-only, no query strings), redacted Mongo URIs in `errorMiddleware.ts`, `server.ts`, and 4 maintenance scripts. Remaining plain-text logs in `backend/src/config/db.ts`, `services/email/emailService.ts:176`, `scripts/*`; dev/test mock email intentionally logs verification/reset links; `frontend/app/layout.tsx` mounts `GoogleAnalytics` globally but scripts are inert without `NEXT_PUBLIC_GA_MEASUREMENT_ID`.
- **Choices:**
  1. **A (Recommended):** Written production logging/PII standard: structured JSON everywhere, explicit allowlist of loggable fields, redaction of URIs/tokens/emails/phones, separate audit trail for admin actions, GA4 consent/privacy decision.
  2. **B:** Keep current mixed logs with documented rule "no secrets in logs" only.
  3. **C:** Enable GA4 now on production with no consent banner/privacy review (not recommended).
- **Advantages / disadvantages:** A makes production debugging safe and privacy-defensible; needs policy signoff and log-format tests. B is cheap but leaves inconsistent/PII risk. C creates privacy/compliance exposure.
- **Security / cost / maintenance:** A reduces credential/PII leakage and supports incident response; low infra cost, moderate maintenance.
- **Recommended option:** **A**.
- **Supervisor approval required:** **Yes**; **Owner/legal approval required** for GA4 consent/privacy.

## D13. Final release scope, staging provisioning, and publication

- **Current situation:** Branch `continue/mobile-phases-2-7`, HEAD `a9758b1`, **0 staged**, **165 non-ignored porcelain entries** (79 modified tracked + 86 untracked path entries; 136 individual untracked files; 177 tracked repo files), plus 15 ignored porcelain entries including local `.env` files, `mobile/android/keystore.properties`, existing production-URL APK, and `mongodb_data/`, plus 47 untracked generated files in `mobile/.expo-export-check/`. No commit/push/deploy/provisioning has been performed. No staging host, secrets, or physical device has been supplied.
- **Choices:**
  1. **A (Recommended):** Owner selects exact implementation files vs internal audit reports for commit(s); excludes all ignored sensitive files and generated exports; authorizes **new separate** staging resources (Atlas `retail_cash_supplies_staging`, Render staging, Vercel Preview, Expo staging host) with secrets entered only in dashboards; approves physical-device QA and provider activation separately.
  2. **B:** Publish the entire dirty worktree ad hoc to an existing hosting target (unsafe; risks exposing ignored/local artifacts or mixing production config).
  3. **C:** Defer all publication/staging indefinitely until architecture migration completes.
- **Advantages / disadvantages:** A gives a controlled, auditable release with isolated staging and no production risk. B risks secret/config leakage and production impact. C delays verification but has zero external exposure.
- **Security / cost / maintenance:** A requires owner credentials and may incur free/paid provider charges (see `PHASE_8P_EXTERNAL_STAGING_READINESS_CHECKLIST.md`); strong isolation. B has unacceptable secret/production blast radius. C has no external cost but no live evidence.
- **Recommended option:** **A**; D1–D4 must be decided before any real accounts are permitted on external staging.
- **Supervisor approval required:** **Yes** (technical release scope); **Owner approval mandatory** (publication, credentials, accounts, budget, device, provider activation, legal content).

---

## Approval roll-up

| Approval body | Decisions required before implementation |
|---|---|
| **Supervisor** | D1, D2, D3, D4, D5, D6, D7, D8 (design), D9, D10, D11, D12, D13 (technical scope) |
| **Owner** | D8 (Atlas tier/budget), D13 (release scope, staging authorization, secrets/hosts, physical device, provider activation, legal/business content), D1–D4 timing/cost |

**Phase 8P decision:** **B. READY FOR OWNER/SUPERVISOR DECISIONS.** No decision above has been implemented.
