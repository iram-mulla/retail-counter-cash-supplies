# Phase 8N Authentication Risk Review

Date: 2026-12-25
Scope: direct source review only (no major auth migration implemented).

## A. JWT role authorization (current state)
**Evidence:** `backend/src/utils/jwt.ts` signs payload `{userId, role, email, tokenVersion}` (7d default via env, HS256). `backend/src/middleware/authMiddleware.ts` verifies token, then loads user by `decoded.userId` and checks only token version match; on success it sets `req.user = decoded` (token payload). `requireAdmin` checks `req.user.role !== 'admin'` from that decoded payload. `adminRoutes`/admin-protected routes use `authenticate + requireAdmin`.

**Findings**
- **Admin demotion while token valid:** a demoted admin can retain admin access until JWT expiry (or tokenVersion mismatch). Role is not re-read from DB.
- **tokenVersion on role change:** `updateMe` only saves profile fields; there is no role-change path there. No code observed that increments `tokenVersion` on role demotion/promotion. Existing tokens therefore remain role-valid.
- **Sensitive operations affected:** all admin routes/controllers behind `requireAdmin` (admin stats, product image upload, CSV import, product/category create/update/delete, enquiry/feedback admin views/status updates, admin-only product status views via query gate) rely on token role.
- **Risk:** High for admin misuse after demotion/compromise window (bounded by 7d token max/default; can be lower if configured but was previously weakly bounded — Phase 8L added bounds).

**Safe recommendation (minimal, staged):**
1. For sensitive admin routes, load `User.findById(decoded.userId).select('role tokenVersion emailVerified')` and require `user.role==='admin'` + version match; set `req.user.role = user.role`.
2. On any role/active-status/security downgrade, increment `tokenVersion` (invalidate sessions).
3. Add regression tests: demoted admin token => 403; role change increments version.
4. Performance: per-request DB read is acceptable for low-volume admin endpoints; avoid broad change on all public routes until measured.

## B. Logout cookie/Bearer ambiguity (current state)
**Evidence:** `backend/src/controllers/authController.ts` logout previously used `req.cookies?.token || extractBearerToken(req.headers.authorization)` and swallowed all revocation errors. Frontend `AuthContext.logout()` clears local user state first, then calls `POST /auth/logout` and ignores server errors (`console.error` only).

**Findings**
- **Cookie vs Bearer differ:** previous implementation preferred cookie over Bearer, so an explicit API Bearer logout could revoke the cookie session instead of the Bearer session.
- **DB revocation failure:** previous code swallowed all errors and still returned 200 "Logged out successfully"; frontend also reported local logged-out state regardless.
- **Idempotency:** endpoint clears cookie and returns 200 even for invalid/expired/missing token (idempotent local logout) — good.
- **Mismatch risk:** true session revocation could fail silently on DB error.

**Small safe fix applied in Phase 8N (local):**
- Prefer explicit `Authorization: Bearer` token, fallback to cookie.
- Keep cookie clear + 200 for invalid/expired/missing token (idempotent UX).
- Log server-side only on unexpected DB revocation failures (`console.error('[auth.logout] token revocation failed')`) without leaking details.
- Still does not revoke *both* credentials in one call when both present and different; that is documented for migration.

**Remaining gap:** ambiguous dual-credential sessions are not fully modeled; full fix belongs in session-record migration.

## C. Login `next` redirect (confirmed)
**Evidence:** `frontend/app/login/page.tsx` previously ignored query params and always pushed `/admin` or `/`. `frontend/lib/adminSession.ts` already provides `sanitizeNextPath()`; `frontend/middleware.ts` redirects unauthenticated admin access to `/login?next=...`.
**Risk:** Medium UX/security-hardening gap (safe redirect was intended but not used); no open-redirect because prior code never used `next`.
**Small safe fix applied in Phase 8N:** login now reads `next`, sanitizes via `sanitizeNextPath()`, allows only admin paths for admin users and non-admin paths for non-admin users; falls back to role home.

## D. Other confirmed findings
- **GA root mount:** `frontend/app/layout.tsx` mounts `GoogleAnalytics`/`AnalyticsPageView` globally. `GoogleAnalytics` renders scripts only when `NEXT_PUBLIC_GA_MEASUREMENT_ID` is set (`lib/analytics.ts` returns null otherwise). Risk: low in current envs (off when unset) but requires owner-approved consent/property before enabling.
- **Rate-limit storage:** `backend/src/middleware/rateLimiter.ts` uses in-memory `express-rate-limit` store (default). Risk: limits reset per process/restart and do not coordinate across instances.
- **TRUST_PROXY_HOPS:** defaults to 0 (`backend/src/config/env.ts`), app sets `app.set('trust proxy', TRUST_PROXY_HOPS)` in `server.ts`. Correct safe default; enabling before proxy verification can misattribute IPs.
- **EAS staging placeholder:** `mobile/eas.json` preview/staging use `https://<SET_STAGING_API_HOST>/api` placeholder (fail-closed). Correct.
- **Android signing guard:** `mobile/android/app/build.gradle` fails closed for release tasks without `keystore.properties` unless explicit override env var; not execution-tested by an actual release build in this workspace.
- **Raw error logging in maintenance scripts:** `databaseBackup.ts`, `migrateLegacyProductPrices.ts`, `seed.ts`, `testApi.ts`, `testDatabaseBackup.ts` log raw errors/messages. Risk: low-medium (local scripts) but can leak URI/details in operator logs; not public API responses.

## Small fixes implemented (Phase 8N)
- `frontend/app/login/page.tsx`: use sanitized `next` redirect (admin-only paths for admins, non-admin paths for customers).
- `backend/src/controllers/authController.ts`: logout prefers explicit Bearer token, logs unexpected DB revocation failures server-side, keeps idempotent cookie clear/200.

## Fixes NOT implemented (need owner/design decision or larger change)
- Live DB role verification on every admin request (behavior/security change + perf consideration).
- Full dual-credential logout revocation semantics.
- Refresh-token/session-record architecture.
- Distributed rate-limit store.
- GA consent/enablement.
- Maintenance-script error redaction refactor (low risk but touches operational scripts; defer unless requested).
