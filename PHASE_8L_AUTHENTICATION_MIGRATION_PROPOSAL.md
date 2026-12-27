# Phase 8L — Authentication Architecture Migration Proposal (10 Points)

Date: 2026-12-24
Status: **PROPOSAL ONLY — NOT IMPLEMENTED.** No auth scheme, cookie policy, token lifetime, refresh flow, CSRF control, or mobile credential storage was changed beyond the narrow Phase 8L hardening listed in `PHASE_8L_FINAL_REGRESSION_REPORT.md` §2.
Requires: explicit owner approval and coordinated backend/frontend/mobile release.

## Current baseline (verified)
- Single HS256 JWT (`JWT_EXPIRES_IN`, default `7d`, bounded ≤`30d` in Phase 8L) returned both in an httpOnly `token` cookie and in the JSON response body.
- Web stores the Bearer token in `localStorage['token']`; mobile stores it in `expo-secure-store` under `rcchs_auth_token`.
- `User.tokenVersion` is checked on every authenticated request; password reset and `POST /api/auth/logout` increment it (broad, per-user revocation, not per-session).
- `/admin/*` uses a separate same-origin httpOnly `rcchs_admin_session` cookie set via `POST /api/auth/session` and verified server-to-server against `/api/auth/me` on every admin navigation (`frontend/middleware.ts`).
- No refresh tokens, no server-side session registry, no per-session revocation, no CSRF token on cookie-authenticated mutations, and no auth audit log.

## 10-point target architecture and migration plan

### 1. Owner decision gate, threat model, and success criteria
- **Decision first:** approve an explicit target (short-lived access + rotating refresh, HttpOnly browser credential, CSRF, mobile compatibility) and acceptance criteria: no `localStorage` tokens in web, ≤15-minute access-token blast radius, per-session revocation, no silent logout of unrelated devices, no outage of existing mobile clients during rollout.
- Record residual-risk acceptance (XSS, device compromise, shared rate-limit store) and a rollback trigger before any code is written.

### 2. Short-lived access tokens with explicit claims
- Reduce access-token lifetime to **15 minutes** (configurable, still bounded by `parseJwtExpiresIn`), keeping `algorithm: 'HS256'` (or move to asymmetric RS256/EdDSA only if a key-management plan is approved).
- Add `iss`, `aud`, `jti`, `sid` (session ID), and `tokenVersion` claims; keep `userId`/`role`/`email` only as authorization hints, never as the sole source of role truth.
- Enforcement: `verifyToken` checks issuer/audience/algorithm and token age; `requireAdmin` loads the live user from MongoDB for role and revocation state (`authMiddleware.ts:39-41,79-81,95-96` currently trusts the JWT `role` claim).

### 3. Opaque rotating refresh tokens with server-side session records
- Issue a cryptographically random, opaque refresh token on login/register; store only its SHA-256 hash plus `userId`, `sessionId`, `deviceLabel`, `issuedAt`, `expiresAt` (idle, e.g. 30 days), `absoluteExpiresAt` (e.g. 90 days), `revokedAt`, and `rotatedFrom` in a new `AuthSession` collection with TTL index.
- Rotate on every refresh (single-use): revoke the old token atomically and issue a new one; detect reuse of a rotated/revoked token and revoke the entire token family.
- Rate-limit `/auth/refresh` separately and audit failures; never log refresh tokens or JWTs.

### 4. HttpOnly + Secure + SameSite browser credential; remove `localStorage`
- Make the httpOnly cookie the primary web credential (`Secure`, `SameSite=Lax` or `Strict` depending on final domain topology, `Path=/`), keeping the cookie lifetime aligned with the refresh session.
- Remove `localStorage['token']` from `frontend/context/AuthContext.tsx` and `frontend/lib/api.ts`; rely on `credentials: 'include'` and a same-origin or same-site API route/BFF so the backend cookie is actually sent.
- **Topology decision required:** with frontend and backend on different registrable domains, `SameSite=Strict` cookies will not be sent cross-origin; choose a same-site subdomain (e.g. `app.<domain>` + `api.<domain>` with `SameSite=Lax`) or a Next.js BFF proxy before removing Bearer from the browser.

### 5. CSRF protection for cookie-authenticated mutations
- Enforce `Origin`/`Referer` + `Sec-Fetch-Site` validation on all state-changing requests (`POST`/`PUT`/`PATCH`/`DELETE`) plus a synchronizer or double-submit CSRF token bound to the session (not to the long-lived JWT).
- Keep CORS as an explicit allow-list (no wildcards); exempt only verified server-to-server webhooks with their own authentication.
- Update the Phase 8K server-side `/admin/*` gate to use the same session cookie/introspection instead of the ad-hoc `rcchs_admin_session` bridge once the unified session exists.

### 6. Per-session revocation, selective logout, and auth audit log
- Replace broad `tokenVersion` increment on logout with `AuthSession.revokedAt` for the current `sid` only; password reset or "log out all devices" revokes all sessions of that user atomically.
- Emit structured auth events (`login`, `refresh`, `logout`, `revoke-all`, `password-reset`, `refresh-reuse-detected`) with `requestId`, `userId`, `sessionId`, IP (honoring verified `TRUST_PROXY_HOPS`), user agent, and outcome — without credentials or tokens.
- Keep `POST /api/auth/logout` idempotent for anonymous/invalid tokens; resolve the credential ambiguity at `backend/src/controllers/authController.ts:270` (prefer an explicitly presented Bearer token over a stale cookie, and surface DB failures instead of swallowing them).

### 7. Mobile credential migration and backward compatibility window
- Keep Bearer access-token validation on `/api/*` during the deprecation window so the shipped mobile app keeps working; mobile continues storing tokens in `expo-secure-store` (`rcchs_auth_token`), never AsyncStorage or filesystem.
- Migrate mobile to short-lived access tokens + opaque refresh tokens stored in `expo-secure-store`, with refresh-on-401 and explicit logout calling `/api/auth/logout` with the Bearer token.
- Coordinate with staging/production deep-link schemes (`retailcashsupplies` vs `retailcashsupplies-staging`) so verification/reset links open the intended build; no production APK is replaced until the mobile migration is verified on a physical device.

### 8. Admin frontend and middleware alignment
- Replace `POST`/`DELETE /api/auth/session` and `rcchs_admin_session` (`frontend/app/api/auth/session/route.ts`, `frontend/lib/adminSession.ts`, `frontend/middleware.ts`) with the unified HttpOnly session + server-side introspection endpoint.
- Preserve fail-closed behavior on missing/invalid/revoked session or backend outage, and keep `sanitizeNextPath` open-redirect protection; resolve the `frontend/app/login/page.tsx:24-29` UX gap by honoring sanitized `next` after login.
- Ensure `NEXT_PUBLIC_API_URL` remains build-time explicit on Vercel; never duplicate `JWT_SECRET` into frontend env.

### 9. Phased rollout, feature flags, and regression gates
- Phase A (backend): introduce `AuthSession` + refresh/introspection endpoints behind a flag; keep current login/logout/token behavior intact; run the 142-assertion API suite plus new refresh/reuse/revocation/CSRF tests on isolated DBs.
- Phase B (web): flip web to HttpOnly + refresh + CSRF behind a flag; verify 28/28 browser E2E (including S01–S04 admin gate, A01–A10 admin workflow, R01–R02 responsive) and zero `localStorage` token usage.
- Phase C (mobile): ship coordinated mobile build with refresh support; verify on a physical Android device and staging EAS profile; then disable legacy long-lived Bearer issuance and shorten deprecation window.
- Each phase has a documented rollback flag; no simultaneous cutover across all three clients.

### 10. Operational prerequisites and owner decisions
- **Secret/key management:** unique staging/production `JWT_SECRET` (≥32 chars, no placeholders), documented rotation plan, vaulting decision for `mobile/android/keystore.properties` and `C:\Users\IRAM\rcs-release\release.keystore`; no rotation performed in Phase 8L.
- **Shared rate-limit store:** replace in-memory `express-rate-limit` buckets with a shared store before horizontally scaling; verify Render's single reverse-proxy hop before setting `TRUST_PROXY_HOPS=1`.
- **Infrastructure/security:** HTTPS/domain/CORS allow-list, WAF/rate-limit monitoring, structured log redaction (including maintenance scripts `testApi.ts:1916`, `seed.ts:350`, `migrateLegacyProductPrices.ts:62`), Atlas backup/PITR/index review.
- **Compliance/privacy:** session retention policy, consent for real GA4 (`frontend/app/layout.tsx:50` currently mounts `<GoogleAnalytics />` layout-wide), business/legal content, and owner signoff on the migration timeline and cost.

## Explicit non-goals of this proposal
- No code in this repository has been migrated; only bounded `JWT_EXPIRES_IN`, placeholder-secret rejection, startup secret assertion, URI redaction, and the `AuthContext` session-generation guard were applied in Phase 8L.
- No refresh tokens, no CSRF tokens, no `localStorage` removal, no cookie-policy change, and no mobile credential migration were implemented.
