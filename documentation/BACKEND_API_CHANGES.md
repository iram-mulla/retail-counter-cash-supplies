# Backend API Changes — Phase 4 Mobile Integration

Last updated: 2026-12-01
Verified against: `backend/` on branch `continue/mobile-phases-2-7`

The mobile app reuses the existing Express/MongoDB API. No second backend, database or
WebView is used. Three endpoints were required for the signed-in mobile experience and are
implemented and covered by the backend integration suite.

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
redaction of internal admin notes. Current result: **44 passed, 0 failed**.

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
