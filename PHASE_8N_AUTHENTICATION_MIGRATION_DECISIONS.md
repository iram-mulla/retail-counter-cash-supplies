# Phase 8N Authentication Migration Decisions

Date: 2026-12-25
Status: Decision/prep only. No major auth migration implemented.

## Owner decision points (explicit approval required)

| Decision | Options | Recommendation | Owner approval |
|---|---|---|---|
| D-A1. Live role verification scope | A) Admin-only endpoints DB-role check; B) All authenticated endpoints DB-role check | A now (minimal risk/perf), B with session migration | YES/NO |
| D-A2. Access-token lifetime | 5-15 min (recommended) vs current bounded <=30d config | 15 min access + refresh | YES/NO |
| D-A3. Refresh token model | Opaque rotating refresh in HttpOnly cookie (web) + SecureStore (mobile) | Yes; one-time rotation + reuse detection | YES/NO |
| D-A4. Browser credential model | HttpOnly+Secure+SameSite cookies; CSRF token required for mutations | Yes for web; Bearer compatibility window for mobile/API | YES/NO |
| D-A5. CSRF mechanism | Double-submit token + Origin/Fetch-Metadata checks (recommended) or synchronizer token | Double-submit + strict Origin checks | YES/NO |
| D-A6. Session records | New server-side session collection (id, userId, refreshHash, device, ip hash, userAgent, created/lastUsed/expires/revokedAt, rotatedFrom) | Required for revocation/audit | YES/NO |
| D-A7. Logout semantics | Revoke current session only; "logout all" revokes all sessions + bumps tokenVersion | Yes | YES/NO |
| D-A8. Audit log schema/retention | auth_audit_events: eventType, userId nullable, sessionId, ipHash, ua, success, reason, timestamp; retain 90 days min / per policy | Define before implementation | YES/NO |
| D-A9. Rate limits | Login/register/refresh/logout/password reset/email verify/admin setup limits; distributed store for multi-instance | Redis/compatible shared store before scale-out | YES/NO |
| D-A10. Bearer compatibility cutoff | Keep legacy Bearer access for mobile until staged mobile release + telemetry confirms migration | Time-boxed cutoff after staging/mobile rollout | YES/NO |
| D-A11. Rollback | Feature flag/dual-read period; keep tokenVersion invalidation; rollback to legacy JWT verify path only if DB/session store unavailable with owner approval | Define runbook before deploy | YES/NO |

## Proposed target design (for owner review)

### Identity and authorization
- Access token: short-lived (15m), JWT or opaque; claims minimal (`sub`, `sid`, `tv`), not role authority.
- Authorization source of truth: DB user role/status/tokenVersion/session validity on sensitive requests (minimum admin routes).
- On role change/disable/password reset/security event: increment tokenVersion and revoke sessions.

### Refresh/session
- Refresh token: opaque random, stored hashed server-side; rotate on every refresh; detect reuse => revoke session family.
- Web: HttpOnly, Secure, SameSite=Lax/Strict per domain topology, path-scoped cookie for refresh; access token in memory or short cookie.
- Mobile: SecureStore for refresh token; access token in memory; explicit logout clears SecureStore.
- Endpoints: `/auth/login`, `/auth/refresh`, `/auth/logout`, `/auth/logout-all`, `/auth/sessions` (admin/self as approved).

### CSRF / transport
- Mutations require CSRF token + Origin/Referer validation + SameSite cookies.
- CORS allowlist remains explicit staging/prod origins only.

### Audit logging (minimum)
- Events: login_success/failure, refresh_success/failure/reuse_detected, logout, logout_all, password_reset_request/confirm, email_verify, admin_role_changed, session_revoked.
- Fields: timestamp, eventType, actorUserId, targetUserId, sessionId, ipHash, userAgent truncated, outcome, reasonCode.
- No raw passwords/tokens/secrets/OTP values. PII minimization (hash IP where feasible).

### Rate limiting / abuse
- Separate limits: login, register, password reset, email verify/resend, refresh, admin setup, uploads.
- Distributed limiter store required before multi-instance production (current in-memory resets on restart and is per-instance).

### Migration/rollback acceptance criteria
- All existing Phase 8N tests pass.
- New tests: role demotion invalidates admin access; refresh rotation/reuse detection; CSRF rejection; logout revokes cookie+bearer sessions; mobile SecureStore flow.
- Staging smoke: web+mobile login/refresh/logout/admin access.
- Rollback: disable new refresh endpoints via flag, retain legacy JWT validation for already-issued tokens until expiry/cutoff, keep tokenVersion checks.

## Explicitly not implemented in Phase 8N
No schema migration, no refresh-token endpoints, no session table, no CSRF middleware rollout, no force-logout migration, no production/staging deploy.
