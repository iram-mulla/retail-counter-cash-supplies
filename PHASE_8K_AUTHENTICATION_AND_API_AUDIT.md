# Phase 8K — Authentication and API Audit

Date: 2026-12-24
Scope: Complete token issuance, validation, storage, logout, password reset, `tokenVersion`, Bearer/cookie flow, server-side `/admin/*` gate, public/admin query safety, and rate-limit/IP determination. All testing used isolated local MongoDB databases and synthetic fixtures.

## 1. Token lifecycle (verified against current source)

| Stage | Observed behavior before Phase 8K | Phase 8K change | Evidence |
|---|---|---|---|
| Issuance | `signToken` HS256, 7-day expiry hardcoded in `jwt.sign`; `ENV.JWT_EXPIRES_IN` parsed but unused | `ENV.JWT_EXPIRES_IN` strictly validated (`^\d+[smhd]$`, default `7d`) and passed to `signToken` and cookie `maxAge`; `algorithm: 'HS256'` pinned; `JWT_SECRET.length >= 32` enforced inside `utils/jwt.ts` | `backend/src/config/env.ts`, `backend/src/utils/jwt.ts`; API suite assertions |
| Response / storage | Returned in JSON body **and** httpOnly `token` cookie (`secure` + `sameSite:'strict'` in production); frontend stores in `localStorage['token']`; mobile in `expo-secure-store` under `rcchs_auth_token` | Unchanged for backward compatibility; frontend now **also** maintains a same-origin httpOnly `rcchs_admin_session` cookie only after backend confirms admin role | `backend/src/utils/jwt.ts`, `frontend/context/AuthContext.tsx`, `frontend/app/api/auth/session/route.ts` |
| Validation | `authenticate` and `optionalAuthenticate` read cookie or Bearer, call `verifyToken`, then check `User.tokenVersion` against `decoded.tokenVersion ?? 0`; `requireAdmin` enforces `role === 'admin'` | `verifyToken` restricts algorithms to `['HS256']` (prevents `alg: none` / algorithm confusion); `assertSigningSecret()` guards direct module imports | `backend/src/utils/jwt.ts`, `backend/src/middleware/authMiddleware.ts` |
| Password reset | Increments `User.tokenVersion`, revoking previously issued JWTs | Unchanged; regression test still passes | `backend/src/scripts/testApi.ts` (`Password reset changes the password and revokes existing JWT sessions`) |
| Logout | `POST /api/auth/logout` had no `authenticate`; cleared cookie only; copied Bearer token remained valid for up to 7 days | Verifies cookie or Bearer token when present and atomically `$inc` `User.tokenVersion` only when `tokenVersion` matches; always clears cookie and returns 200 for anonymous/malformed/expired tokens | `backend/src/controllers/authController.ts`; new API tests |
| Frontend logout UI | Cleared `localStorage` after awaiting `/auth/logout` (brief stale-authenticated UI window); no server-side admin session cookie | Sets `user=null` immediately while final Bearer request still carries token; clears `localStorage` and `DELETE /api/auth/session` in `finally`; `refreshUser` failure clears both `localStorage` and admin cookie | `frontend/context/AuthContext.tsx` |

### Confirmed residual auth risks (owner decision required)
- **No refresh tokens / no short-lived access tokens:** copied tokens remain usable until expiry unless presented to logout or revoked by password reset/logout of that exact token.
- **Dual token delivery + `localStorage`:** frontend JavaScript can read the Bearer token (XSS exposure). HttpOnly cookie alone cannot be used cross-origin with `sameSite: 'strict'` in production, so server-side middleware uses a same-origin cookie verified against the backend.
- **No per-device session registry / selective revocation:** `tokenVersion` is per user, so logout of one copied token revokes all tokens with that `tokenVersion` (including other sessions of the same user); this is safe-but-broad.
- **No CSRF token on cookie-authenticated mutations backend-wide:** the backend cookie is `sameSite: 'strict'` in production and CORS is an explicit allow-list; cookie-authenticated writes from a same-origin browser context remain possible if XSS exists. The new frontend admin-session cookie is used only for `/admin/*` navigations (server-to-server `/auth/me`), not as the mutation credential.

### Documented major migration for owner approval (not implemented)
1. Introduce short-lived (e.g. 15-minute) access tokens plus rotating refresh tokens with server-side session records (device/session ID, expiry, revoke-at).
2. Make HttpOnly, `Secure`, `SameSite=Lax/Strict` cookie the primary browser credential, with explicit CSRF protection (double-submit token or origin + `Sec-Fetch-Site` checks) for cookie-authenticated state-changing requests.
3. Keep Bearer validation for the existing mobile app during a deprecation window; migrate mobile to `expo-secure-store` refresh tokens.
4. Support per-session revocation on logout and bulk revocation on password reset, plus audit logging of auth events.
5. Roll out behind feature flags with backward compatibility; requires owner approval and coordinated frontend/mobile releases.

## 2. Server-side `/admin/*` protection (Priority F)

**Original finding:** `frontend/middleware.ts` only injected `x-pathname`; `app/admin/layout.tsx` was a client-only redirect; client-side redirects are not a security boundary (API `authenticate`/`requireAdmin` still enforced authorization).

**Fix:**
- `POST /api/auth/session` accepts a Bearer JWT, calls backend `/api/auth/me` via server-to-server `fetch`, and sets httpOnly `rcchs_admin_session` (1 hour, `Secure` in production, `SameSite=Lax`) **only** if `success === true && user.role === 'admin'`; otherwise clears the cookie.
- `frontend/middleware.ts` intercepts `/admin` and `/admin/*`, extracts the cookie, and calls `resolveAdminRequest` → backend `/api/auth/me` on every navigation. Missing cookie, invalid/expired/revoked JWT, ordinary customer role, or unreachable backend → fail closed with `307 /login?next=<sanitized path>` and cookie deletion.
- `sanitizeNextPath` rejects `//`, backslashes, and absolute URLs to prevent open redirects.
- `AuthContext` syncs the cookie on login/register/refresh/logout; `app/robots.ts` disallows `/admin` in addition to `/admin/`.

**Evidence:** frontend 9/9 unit tests PASS; frontend build PASS (Middleware 34.3 kB); live isolated verification `15 PASSED, 0 FAILED` covering unauthenticated, customer, forged-token, valid-admin, post-logout revocation, session deletion, `next`-path sanitization, and `robots.txt`.

**Operational requirements:** `NEXT_PUBLIC_API_URL` is inlined into middleware at **build time** and must point to the intended backend; `JWT_SECRET` stays backend-only because middleware validates via `/api/auth/me`, so no server secret is duplicated into Vercel Preview. Middleware adds one `/auth/me` round trip per `/admin/*` request; fail-closed behavior on backend outage is intentional.

## 3. Query validation, MongoDB injection, and regex safety (Priority E)

**Original finding:** unchecked casts of `req.query` and raw `$regex` interpolation in `productController.ts`, `enquiryController.ts`, and `feedbackController.ts`; Express extended query parser turns `?status[$ne]=null` into an object and `?search=a&search=b` into an array; no length caps on search fields; status/stockStatus not whitelisted.

**Fix (`backend/src/utils/queryParams.ts`):**
- `getScalarQueryParam` rejects non-string values (arrays/objects) with 400 and trims/caps length.
- `getEnumQueryParam`, `getCsvQueryParam`, `getCsvStringsQueryParam` enforce whitelists and item/length caps.
- `getPositiveIntQueryParam` enforces `/^\d+$/` and safe bounds (`page` ≤ 1000; `limit` ≤ 100 products / 50 public enquiries / 100 admin enquiries / 100 feedback).
- `getPriceQueryParam` enforces finite non-negative rupee values (≤ 100,000,000) and `minPrice <= maxPrice`.
- `escapeRegex` escapes all regex metacharacters for product `search`, specification value, and admin enquiry `search`.

**Regression evidence (API suite `138 PASSED, 0 FAILED`):**
- 101-char `search` → 400; repeated `search=a&search=b` → 400.
- `status[$ne]=null`, `sortBy[$ne]=null` → 400; non-active `status` without admin auth → 401, with admin auth but operator object → 400.
- Invalid `page=abc`, `page=0`, `limit=1000`, `limit=abc`, `sortBy`, `brand` arrays, `minPrice=-5`, `maxPrice=Infinity`, `minPrice=999&maxPrice=1`, `stockStatus=unknown` → 400.
- `search=.*` and `search=(a+)+$` → 200 with **0** matches (literal escaped substring, no ReDoS/wildcard match); `search=` (empty) → normal active catalogue.
- Admin enquiry search wildcard/long/operator/bad-page and admin feedback invalid pagination/operator checks pass.
- Existing product search (`Temporary India API Test`), specification filter, category pagination, and brands endpoint still pass.

## 4. Rate limits and client IP determination (Priority D)

| Limiter | Configured limit | Scope |
|---|---|---|
| `authLimiter` | 20 / 15 min | login, register, seed-admin, auth actions |
| `emailRequestLimiter` | 5 / 15 min | forgot-password / verification request |
| `emailTokenLimiter` | 10 / 15 min | token-consuming email actions |
| `adminUploadLimiter` | 20 / 15 min | admin product media/CSV upload |
| `enquiryLimiter` | 15 / 15 min | public enquiry create |
| `feedbackLimiter` | 10 / 15 min | public feedback submit |

- Default `trust proxy` stays disabled (`app.get('trust proxy') === false`); `req.ip` is the direct peer address.
- `TRUST_PROXY_HOPS` accepts only `0`, `1`, or `2` (`'true'` and other values throw at startup); `1` is recommended for Render **only after verifying a single reverse-proxy hop** on staging. Limits were not increased or disabled.
- **Multi-instance limitation:** `express-rate-limit` default store is process memory; horizontally scaled instances do not share counters. A shared store is a future scaling requirement; no paid service was provisioned.

## 5. Analytics payload privacy (Priority G)

- `trackPageView` now receives **pathname only** from `AnalyticsPageView.tsx`, strips any residual query/hash, rejects private/auth paths (`/admin`, `/login`, `/register`, `/forgot-password`, `/reset-password`, `/verify-email`), and builds `page_location` from `window.location.origin` + clean path.
- `trackEvent` drops PII-like keys/values (emails, phone numbers, long digit sequences, tokens, auth callback URLs, names, messages) and validates key/event names.
- `getGaMeasurementId()` requires `/^G-[A-Za-z0-9]{6,}$/`; GoogleAnalytics inline script and gtag config use only that validated ID; GA4 stays disabled with no valid ID.
- Mocked `gtag` tests (4/4 PASS) assert no tokens, emails, phone numbers, or `retailcashsupplies://` auth callback URLs are transmitted; no live GA4 traffic occurred.
