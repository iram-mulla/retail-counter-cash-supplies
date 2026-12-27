# Phase 8M Owner Decisions and Approvals

Date: 2026-12-25
Status: **No external staging provisioned/verified. No production release.**

## A) Decision required now

| ID | Decision | Why | Risk/cost | Recommended default | Owner approval |
|---|---|---|---|---|---|
| D1 | Approve publish/commit scope for current dirty worktree (143 entries) | Staging cannot deploy uncommitted local work from GitHub; release candidate needs reviewed scope | Medium process risk | Approve a reviewed commit scope (exclude local secrets/artifacts) before any staging deploy | YES/NO |
| D2 | Create separate staging Atlas project/cluster + DB `retail_cash_supplies_staging` + least-privilege user | Required for safe staging isolation | Possible Atlas cost | Create smallest isolated staging tier; no prod data copy | YES/NO |
| D3 | Create separate Render staging backend service | Required for API staging | Render cost | New service, `build:render`, `/api/health/ready`, `TRUST_PROXY_HOPS=0` initially | YES/NO |
| D4 | Create Vercel Preview staging frontend | Required for web staging | Usually included; plan-dependent | Preview deployment with explicit staging `NEXT_PUBLIC_API_URL` | YES/NO |
| D5 | Provide approved physical Android device for staging QA | No device attached in workspace | Operational | One approved test device; synthetic accounts only | YES/NO |
| D6 | Auth migration implementation (Phase 8L proposal) | Current auth has known residual risks (token role not live-DB on every request, logout ambiguity, localStorage token) | Medium-high engineering/security; may affect mobile compatibility | **Defer for post-staging security phase; do not block staging prep docs**. Keep current controls; plan migration before real-customer/production exposure expansion | YES/NO |
| D7 | Set `TRUST_PROXY_HOPS=1` only after Render proxy-hop verification | Needed for correct client IP/rate-limit behavior behind proxy | Misconfig can trust spoofed headers | Keep `0` until verified; set `1` only with evidence | YES/NO |
| D8 | Keystore vaulting/rotation/signing ownership | Release signing safety | Security/operational | Store existing keystore+passwords in approved vault; rotate only with approved Play/App-Signing plan | YES/NO |

## B) Auth migration readiness (review of `PHASE_8L_AUTHENTICATION_MIGRATION_PROPOSAL.md`)

The proposal exists but is **not implementation-ready for immediate safe release in this phase**. Coverage review:

| Required area | Covered in proposal? | Notes |
|---|---|---|
| Short-lived access tokens | Yes | Present (15 min target) |
| Rotating refresh tokens | Yes | Present |
| HttpOnly/Secure/SameSite cookies | Yes | Present; includes CSRF/topology decision note |
| CSRF protection | Yes | Present (origin/fetch-metadata + CSRF token) |
| Per-session revocation | Yes | Present (`/api/auth/sessions`, revoke) |
| Live DB role verification | Partial | Mentions loading live user for role/revocation state in auth middleware text, but proposal lacks explicit "DB role source of truth on every privileged request" acceptance test and migration detail. |
| Mobile secure token storage (SecureStore) | Partial | Expo SecureStore mentioned for mobile refresh/access handling, but not a full mobile threat/model/storage migration spec (rotation, compromised device, logout-all). |
| Web + mobile compatibility / Bearer deprecation | Partial/Yes | Bearer deprecation window and mobile coexistence mentioned; needs concrete versioned compatibility contract and cutoff criteria. |
| Logout flow | Yes | Present |
| Auth audit logging | Partial | "Audit log" mentioned, but no event schema/retention/PII policy/alerting tests. |
| Rate limiting | Partial | Mentioned as hardening (`rate-limit` text) but not tied to new refresh/session endpoints and distributed-store requirement. |
| Migration path | Yes | Phased A-D rollout present |
| Rollback | Yes | Basic rollback criteria present |

**Owner decision:** approve deferral (recommended) or approve implementation planning. Do not implement in Phase 8M.

## C) External blockers (owner/external action)

- Publish/commit approval and reviewed scope.
- Staging Atlas/Render/Vercel resources + secrets/host values.
- Real email provider/domain verification (SPF/DKIM/DMARC) before real email flows.
- Real image/media storage decision before real uploads.
- Domain/DNS/HTTPS/custom-domain decisions.
- Atlas backup/PITR/restore drill on non-prod.
- Real GA4 property + consent + Search Console/Bing verification.
- Uptime/monitoring/alerting setup.
- Play Console / signing vault / legal/privacy/business content.
- Physical Android device QA evidence.

## D) Preconditions before any production release

- Staging provisioned and smoke-passed with evidence (all 4 surfaces).
- No unresolved high/medium security findings accepted without owner signoff.
- Auth migration decision made; if deferred, risk accepted explicitly.
- Production env secrets isolated, rotated from any exposed/dev values, and not stored in repo.
- Backups/PITR verified; restore drill evidence on non-prod.
- Legal/privacy/contact/GST/support content approved.
- Monitoring/alerts and rollback/runbook ready.
- Final go/no-go owner signoff.
