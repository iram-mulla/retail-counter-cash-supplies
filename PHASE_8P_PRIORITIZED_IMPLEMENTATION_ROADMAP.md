# Phase 8P — Prioritized Implementation Roadmap

Date: 2026-12-25
Status: **Planning only. No tasks below were executed in Phase 8P.** Tasks are ordered to avoid duplicating completed phases (1–8O) and to respect the "no staging/prod without evidence/approval" rule.

## Priority 0 — Security and release blockers (must decide before external traffic)

| Task | Exact scope | Expected outcome | Dependencies | Tests required | Approval needed | Local without external services? |
|---|---|---|---|---|---|---|
| P0-1 Release-scope selection | Owner reviews `PHASE_8N_RELEASE_SCOPE_MANIFEST.md` / current 165 porcelain entries; selects implementation files vs internal audit reports; confirms excluded ignored/generated files. | Signed release-scope list (files/commit plan) with no secrets/ignored artifacts. | D13 owner decision; Git state unchanged. | None (document review). | **Owner + supervisor**. | Yes. |
| P0-2 Auth migration decision record | Record go/no-go/timing for D1–D4 (refresh rotation, HttpOnly+CSRF, body-token/localStorage removal, SecureStore). | Written decision; if deferred, explicit interim-risk acceptance for synthetic staging only. | `PHASE_8P_OWNER_SUPERVISOR_DECISION_REGISTER.md`, 8L/8N auth docs. | None. | **Supervisor + owner**. | Yes. |
| P0-3 Credential vaulting/rotation decision | Decide where staging/prod secrets and Android signing material are stored; confirm ignored `keystore.properties`/`.env` stay local. | Vault/process owner named; rotation policy recorded. | D13; existing ignored files. | None (process). | **Owner**. | Yes. |
| P0-4 Staging gate definition | Confirm staging may use only synthetic users/data, no production DB/URLs/keys, and no "verified" claim without executed checklist evidence. | Written go/no-go checklist owner signoff. | D13, `PHASE_8P_EXTERNAL_STAGING_READINESS_CHECKLIST.md`. | None. | **Owner**. | Yes. |

## Priority 1 — Supervisor-approved architecture (after P0 decisions)

| Task | Exact scope | Expected outcome | Dependencies | Tests required | Approval needed | Local without external services? |
|---|---|---|---|---|---|---|
| P1-1 Auth migration implementation (A) | Implement D1–D4: `Session` model, hashed refresh rotation/reuse detection, short-lived access tokens, cookie-only browser auth + CSRF, remove frontend `localStorage` token and body-token dependence, mobile SecureStore refresh flow, dual-read transition/rollback. | Revocable per-device sessions; browser XSS token exposure removed; mobile version gate defined. | P0-2 approval; D1–D4. | New backend API assertions (login/refresh/rotation/reuse/logout-all/CSRF), frontend auth tests, mobile unit tests, local E2E on isolated DB. | **Supervisor + owner**. | Mostly yes for code/tests; staging/mobile device QA external. |
| P1-2 Index rollout runbook | Prepare and (if approved) execute D5 `createIndexes` manifest for 9 Phase 8O indexes + existing unique/TTL indexes; staging first. | Verified index presence/perf notes; no production autoIndex. | D5 approval; staging Atlas if executed. | `createIndexes` dry run on isolated/staging DB; query explain review. | **Supervisor; owner for prod**. | Runbook local; execution needs staging/prod DB access approval. |
| P1-3 Rate-limit/store/proxy hardening | Implement D6: shared store decision (Redis/Upstash or Mongo) for multi-instance; verify `TRUST_PROXY_HOPS` on Render; rate-limit `/api/auth/logout` and `/api/auth/seed-admin` as approved. | Correct client IP attribution; limits consistent across instances (if shared store). | D6 approval; staging Render for hop verification. | Unit/integration tests for limiter keying; staging smoke test. | **Supervisor; owner budget if Redis**. | Code/tests local; hop verification external. |
| P1-4 Query/contract validation phase 1 | Implement D11-B: Zod `req.query`/`req.params` for remaining 36-route gaps; keep response envelope backward compatible. | Uniform input validation without client-breaking envelope change. | D11 approval. | Extend `testApi.ts` for invalid/missing/typed query+param cases. | **Supervisor**. | Yes. |
| P1-5 Logging/PII standardization | Implement D12: structured JSON logs across remaining modules, field allowlist/redaction, GA consent decision gate. | No URI/token/PII leakage in logs; analytics remain inert unless approved. | D12 + owner/legal consent. | Unit tests for redaction/log formatter; secret scan. | **Supervisor + owner/legal**. | Yes. |

## Priority 2 — Missing functional requirements / maintainability (safe after P1 scope)

| Task | Exact scope | Expected outcome | Dependencies | Tests required | Approval needed | Local without external services? |
|---|---|---|---|---|---|---|
| P2-1 Frontend shared catalog refactor | D10-A: extract shared catalog hook/component from `frontend/app/products/page.tsx` and `categories/[slug]/page.tsx`; add shared UI primitives; add dialog semantics/focus trap for admin modals; user-facing error banners on home/admin dashboard/admin enquiries. | Reduced duplication; better a11y/error UX. | D10 approval; P0-1 scope decision. | Frontend tests/build; manual responsive pass. | **Supervisor**. | Yes. |
| P2-2 Config/legacy cleanup | D9-A: choose authoritative Tailwind/PostCSS config; deprecate `mobile/src/**` legacy tree after confirmation; remove unused frontend deps; resolve `frontend/lib/market.ts` cross-import; update `mobile/AGENTS.md`; reconcile `mobile/package.json` monorepo linkage. | Single config/source of truth; smaller dependency surface. | D9 approval; full regression after deletions. | Backend/frontend/mobile builds + tests + lint + typecheck. | **Supervisor + owner**. | Yes. |
| P2-3 Search architecture (only if needed) | D7-A/B/C based on measured catalogue size/latency. Keep escaped `$regex` until threshold. | Search scales without injection risk. | D7 approval; staging data volume evidence. | API search tests, perf checks. | **Supervisor**. | Design local; Atlas Search needs external tier. |
| P2-4 Response envelope v2 (optional) | D11-A only with versioned client contract. | Consistent `{success,message,data,requestId?}` contract. | D11 approval + client migration plan. | Contract tests across web/mobile. | **Supervisor + owner**. | Yes. |

## Priority 3 — External staging and integration (owner-approved, after P0 and required P1 decisions)

| Task | Exact scope | Expected outcome | Dependencies | Tests required | Approval needed | Local without external services? |
|---|---|---|---|---|---|---|
| P3-1 Provision Atlas staging | New staging cluster/project, DB `retail_cash_supplies_staging`, least-privilege user, restricted network. | Isolated staging DB. | D13, P0-3/4. | `/api/health/ready` shows connected staging DB. | **Owner**. | No (external). |
| P3-2 Deploy Render staging | New Render service, `build:render`, health `/api/health/ready`, staging env vars, `TRUST_PROXY_HOPS` verification. | Reachable staging API with safe config. | P3-1, D13. | Health/readiness, CORS, auth/admin smoke, log redaction check. | **Owner**. | No. |
| P3-3 Deploy Vercel Preview | Frontend Preview with staging `NEXT_PUBLIC_API_URL`/`NEXT_PUBLIC_SITE_URL`. | Staging web reachable; admin gate works. | P3-2. | Browser smoke on Preview (synthetic). | **Owner**. | No. |
| P3-4 Build/install staging Android APK | EAS/local staging build with real staging host, distinct package/scheme; physical-device QA. | Staging mobile verified on device. | P3-2, device access. | Install, login/catalogue/enquiry/compare/profile/deep links. | **Owner**. | No. |
| P3-5 Staging integration checks | Synthetic end-to-end flow across Atlas/Render/Vercel/mobile; no production data. | Documented staging evidence. | P3-1..P3-4. | Executed checklist with pass/fail evidence. | **Owner**. | No. |
| P3-6 Optional provider activations | Real SMTP/domain auth, GA4 staging property, image storage — only if separately approved. | Verified email/analytics/image flows in staging. | Owner/legal/provider approvals. | Inbox deliverability, GA event verification, upload/display test. | **Owner/legal**. | No. |

## Priority 4 — Production readiness and operational handover (only after staging evidence)

| Task | Exact scope | Expected outcome | Dependencies | Tests required | Approval needed | Local without external services? |
|---|---|---|---|---|---|---|
| P4-1 Production Atlas/DR | D8: paid backup/PITR tier, RPO/RTO, restore drill, least-privilege prod user/network, index rollout (D5). | Recoverability evidence and hardened prod DB. | P3 evidence, D5/D8. | Restore drill record; index verification. | **Owner + supervisor**. | No. |
| P4-2 Production deploy/config | Production Render/Vercel/mobile with production envs/domains/secrets; no staging values. | Running production services. | P4-1, D13, legal/content approval. | Health, HTTPS, CORS, auth/admin, smoke flows. | **Owner**. | No. |
| P4-3 Domain/DNS/HTTPS verification | Domain, DNS, TLS certs, HTTPS redirect/mixed-content/CORS/canonical/sitemap/robots verification. | Public HTTPS verified. | P4-2. | Live HTTPS/cert/crawl checks. | **Owner**. | No. |
| P4-4 Monitoring/alerts | External uptime checks for `/api/health/live` and `/api/health/ready`, alert routing, incident owner. | Detect outages after deploy. | P4-2. | Alert firing test. | **Owner**. | No. |
| P4-5 Analytics/Search Console | GA4 consent + property + live events; Search Console/Bing verification + sitemap submission. | Measured traffic/indexing evidence. | P4-3, legal/privacy. | Live event/indexing verification. | **Owner/legal**. | No. |
| P4-6 Mobile release | Signed production AAB/APK, Play Console listing/data safety/privacy, staged rollout. | Approved store release. | P3-4 device QA, P4-2 API, signing vault. | Signed artifact verification, device QA, Play pre-launch checks. | **Owner/company**. | No. |
| P4-7 Operational handover | Runbooks, on-call/ownership, rollback, backup restore drill record, admin/content process. | Team can operate safely. | P4-1..P4-6. | Tabletop/restore drill evidence. | **Owner**. | Partly. |

## "Do not duplicate" guardrails

- Do not rerun or re-implement completed Phase 8O fixes (live role authority, dual-credential logout, requestId/redaction/logging, indexes in models, CSV error normalization, frontend a11y/error banners) except as regression verification.
- Do not rebuild the stack; keep Next.js/Express/MongoDB.
- Do not recreate Phase 8L/8M/8N/8O reports; reference them.
- Do not start P1-1 auth migration until D1–D4 are approved.
- Do not start P3/P4 until P0 is complete and required approvals exist.
