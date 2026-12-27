# Backend API Changes — Authentication, Admin Catalogue and Mobile Integration

Last updated: 2026-12-21
Verified against: `backend/` on branch `continue/mobile-phases-2-7`

The mobile app reuses the existing Express/MongoDB API. No second backend, database or
WebView is used. Three endpoints were required for the signed-in mobile experience and are
implemented and covered by the backend integration suite.

## Phase 2 — Authentication additions

The existing registration/login flow and JWT access remain available while an account's email is
unverified. Registration starts with `emailVerified: false`; clients show that state and offer a
verification resend. Successful password reset increments a hidden `tokenVersion`, invalidating
previous JWTs while allowing legacy tokens to continue to work until a password reset occurs.

| Endpoint | Authentication | Behavior |
|---|---|---|
| `POST /api/auth/verify-email` | Public, rate-limited | Body `{ "token": "<64 hex characters>" }`; accepts a valid one-time email-verification token |
| `POST /api/auth/resend-verification` | Public, rate-limited | Body `{ "email": "..." }`; returns the same generic `202` response for unknown, verified and unverified addresses |
| `POST /api/auth/forgot-password` | Public, rate-limited | Body `{ "email": "..." }`; returns the same generic `202` response regardless of account existence |
| `POST /api/auth/reset-password` | Public, rate-limited | Body `{ "token": "...", "password": "..." }`; requires an 8–128 character password, consumes the token once and invalidates existing JWTs |

Action tokens are 256-bit random values. Only SHA-256 hashes are persisted in the
`EmailActionToken` collection; token purpose and expiry are checked on every use. Links expire
after 30 minutes. Consuming a token is an atomic conditional update, and issuing a replacement
invalidates earlier unused tokens of the same purpose. MongoDB TTL cleanup is eventual; endpoint
validation enforces expiry independently of that cleanup.

The email-request endpoints (`forgot-password`, `resend-verification`) allow 5 requests per
15 minutes per client IP. The token-consumption endpoints (`verify-email`, `reset-password`)
allow 10 requests per 15 minutes per client IP.

### Local email transport and production gate

Development and test use a mock transport that writes a message preview to the backend console
and an in-memory test outbox. It does not send mail. Web links carry the token in a URL fragment
so it is not included in the HTTP request; mobile links use the app's `retailcashsupplies` scheme.
The user must explicitly confirm verification after opening the link, which avoids automatic
verification by email link scanners.

The mock transport is disabled in production and other non-local environments. Registration
continues to work but explicitly reports that verification delivery is unavailable;
resend/recovery endpoints return `503` until an approved production transport is implemented.
No provider, paid service, credential or provider-specific SDK has been selected.

Before production email can be enabled, the owner must approve a provider and supply its API key
or SMTP host/port/username/password, a verified sender address/domain, production web URL and
mobile deep-link/app-link configuration. Provider credentials belong in Render environment
variables. Domain SPF/DKIM (and preferably DMARC) records and delivery/bounce monitoring must
also be configured. If the API is scaled beyond one instance, the current per-process rate-limit
store should be replaced with a shared store.

## Phase 3 — Admin vendor data, images and CSV import

Existing product/category CRUD is now backed by stricter request validation and admin-only
access. Admin product records have a private optional `vendorReference`; public product
responses omit it. New products use the vendor data origin and a blank disclaimer, while new
admin UI entries default to Draft. Non-active product listings (`status` other than `active`)
and category listings with `includeInactive=true` require an administrator.

| Endpoint | Authentication | Behavior |
|---|---|---|
| `POST /api/admin/product-images` | Admin | Multipart `image` file; JPEG/PNG/WebP content signatures only; 5 MB maximum |
| `POST /api/admin/products/import?dryRun=true` | Admin | Multipart `file` CSV; validates rows and conflicts without writing |
| `POST /api/admin/products/import?confirm=true` | Admin | Revalidates the submitted CSV and inserts new vendor records as drafts |
| `GET /api/products?status=all` | Admin | Includes draft/archived records; public queries remain active-only |
| `GET /api/categories?includeInactive=true` | Admin | Includes inactive categories |

Image files receive generated UUID names and are stored locally only in development/test. The
route returns `503` outside those environments. Local uploads are served only in development/
test with `X-Content-Type-Options: nosniff`; there is no production filesystem fallback. Render
local disk is not durable, so production upload support requires an approved persistent
object-storage/CDN adapter and credentials. No provider has been integrated or activated.

CSV files are limited to 1 MB and 500 rows. Headers are strict; `images` and `specifications`
are JSON cells. The server validates every row and checks existing and in-file SKU/slug conflicts
before preview or write. Dry-run has no database writes; confirmation must be explicit, imports
never upsert existing products, and imported records are marked vendor-origin. Ordered inserts
are not transactional on a standalone MongoDB deployment: if a concurrent unique-key conflict
occurs, the error response gives the expected row count and inserted count when available, and
requires an admin to review the catalogue before retrying.

Adding `vendorReference` is backward-compatible and does not add a MongoDB index or require a
data migration. Existing documents continue to deserialize with the field absent.

## Endpoints

### `GET /api/enquiries/my`

Returns the authenticated customer's own enquiries, newest first.

- Authentication: `Authorization: Bearer <jwt>` (required)
- Query: `page` (default `1`), `limit` (default `20`, capped at `50`)
- Ownership: filtered by the token's `userId`; admin endpoints are unaffected.
- Redaction: `adminNotes` is never returned; `history` entries expose only `status` and `changedAt`.

Success response (`200`):

```json
{
  "success": true,
  "enquiries": [
    {
      "_id": "...",
      "customerName": "...",
      "businessName": "...",
      "email": "...",
      "phone": "...",
      "country": "India",
      "state": "...",
      "city": "...",
      "postalCode": "...",
      "businessAddress": "...",
      "productId": "...",
      "productName": "...",
      "requiredQuantity": 50,
      "message": "...",
      "status": "pending",
      "history": [{ "status": "pending", "changedAt": "2026-01-01T00:00:00.000Z" }],
      "createdAt": "...",
      "updatedAt": "..."
    }
  ],
  "total": 1,
  "page": 1,
  "totalPages": 1,
  "limit": 20
}
```

Errors: `401` when unauthenticated, `500` on unexpected failure.

### `GET /api/enquiries/my/:id`

Returns one enquiry belonging to the authenticated customer.

- Authentication: `Authorization: Bearer <jwt>` (required)
- Ownership: another customer's enquiry returns `403`; unknown/invalid id returns `404`.
- Redaction: same as the list endpoint.
- Response: `{ "success": true, "enquiry": { ... } }`

### `PATCH /api/auth/me`

Updates the authenticated customer's business profile.

- Authentication: `Authorization: Bearer <jwt>` (required)
- Body: strict allow-list (unknown keys are rejected by Zod `.strict()`):
  `name`, `companyName`, `phone`, `country`, `state`, `city`, `postalCode`,
  `businessAddress`, `gstin`.
- Rejected fields: `email`, `password`, `role` and any other key cannot be changed here.
- Validation: Indian PIN code, Indian state/UT list and GSTIN format; phone accepts an
  Indian mobile number or an international number with country code. Same rules as registration.
- Response: `{ "success": true, "message": "...", "user": { ... } }` without the password hash.

Errors: `400` with `errors[]` for validation failures, `401` when unauthenticated.

## Authentication transport

- The mobile app stores the JWT in `expo-secure-store` and sends it as a Bearer token.
- Native requests generally omit the `Origin` header. The backend CORS configuration
  permits requests without an `Origin` while keeping the configured web origins restricted.
- No MongoDB URI, JWT secret or admin credential is exposed to the mobile client. Only the
  public `EXPO_PUBLIC_API_URL` is bundled.

## Related existing endpoints used by the mobile app

| Endpoint | Use |
|---|---|
| `GET /api/health` | Settings screen connectivity check |
| `POST /api/auth/register` | Account registration |
| `POST /api/auth/login` | Sign in |
| `GET /api/auth/me` | Session restore / profile |
| `GET /api/products` | Catalogue list, search, filters, pagination |
| `GET /api/products/:idOrSlug` | Product detail |
| `GET /api/categories` | Category list |
| `GET /api/products/meta/brands` | Brand filter list |
| `POST /api/enquiries` | Create an enquiry (guest or authenticated) |

## Verification

`backend/src/scripts/testApi.ts` covers the endpoints above, including customer isolation
(`403` for another customer's enquiry), admin-only access, profile field restrictions and
redaction of internal admin notes. Current result: **95 passed, 0 failed**, including token hashing, expiry, one-use/replacement,
generic recovery responses, rate limiting, session revocation, admin product/category CRUD,
vendor-reference privacy, image authorization/content/size checks, CSV preview/confirmation and
CSV 500-row/1 MB limits, plus Phase 1 demo-data regressions.

### Remaining deployment gates

- Production email remains disabled until a provider, verified sender/domain and credentials are
  approved and configured.
- Production product-image uploads remain disabled until a durable object-storage/CDN provider
  is selected and approved. No Atlas changes or migration are needed for vendorReference.
- The current backend dependency audit reports two critical MongoDB/Mongoose advisories and one
  high Zod advisory. The compatible `npm audit fix` updates were applied, but remediation requires
  major upgrades to Mongoose 9 and Zod 4; those breaking upgrades were not applied in this phase.

## Live Render deployment check (2026-12-01)

Confirmed public base URL: `https://retail-cash-backend.onrender.com/api`.

Read-only checks against the deployed service:

| Request | Result | Meaning |
|---|---|---|
| `GET /api/health` | `200`, `database: "connected"`, `environment: "production"` | Render service and Atlas are live |
| `GET /api/categories` | `200`, `count: 0` | Catalogue database is empty |
| `GET /api/products` | `200`, `total: 0` | No active products |
| `GET /api/products/meta/brands` | `200`, `brands: []` | No product brands |
| `GET /api/enquiries/my` | `401` | Route exists, authentication enforced |
| `GET /api/enquiries/my/:id` | `404` global handler | **Route not present in deployed build** |
| `PATCH /api/auth/me` | `404` global handler | **Route not present in deployed build** |
| `POST /api/auth/login` with `{}` | `400` validation | Route exists |
| `POST /api/auth/register` with `{}` | `400` validation | Route exists |
| `POST /api/enquiries` with `{}` | `400` validation | Route exists |

### Deployment discrepancy

The deployed backend does not include the Phase 4 commits. Local `origin/main` is at
`b72a9bf` ("Add files via upload", which adds only the PRD PDF on top of `f6ccd97`), while the
mobile work is committed on `continue/mobile-phases-2-7` as `1364f6e`. The Phase 4 routes exist
and pass locally but were never merged into the branch Render deploys.

Required, not yet performed (needs explicit authorization):

1. Deploy the Phase 4 backend code to the branch Render builds from. Two safe options:

   **Option A — full branch merge (includes the mobile source):**

   ```powershell
   git checkout main
   git pull --ff-only origin main
   git merge --no-ff continue/mobile-phases-2-7 -m "Merge mobile phases 2-7 and deploy Phase 4 API"
   git push origin main
   ```

   **Option B — backend-only cherry-pick (smallest production change):**

   ```powershell
   git checkout main
   git pull --ff-only origin main
   git checkout 1364f6e -- backend/src backend/package.json backend/package-lock.json
   git commit -m "deploy: add Phase 4 mobile API endpoints"
   git push origin main
   ```

   Both options require the repository owner's approval; nothing was pushed in this session.

2. Trigger a Render redeploy (or let auto-deploy run) and re-check the two routes above.
3. Seed the empty Atlas catalogue once with `npm --prefix backend run seed` using the Atlas
   `MONGODB_URI`. The seed uses `updateOne(..., { upsert: true })` only — it does **not** delete
   users, enquiries or unrelated products — but it still writes production data, so an Atlas
   backup and explicit approval are required first.

No production records were created during this verification.
