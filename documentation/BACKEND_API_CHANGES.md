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
| `POST /api/enquiries` | Create an enquiry (guest or authenticated) |

## Verification

`backend/src/scripts/testApi.ts` covers the endpoints above, including customer isolation
(`403` for another customer's enquiry), admin-only access, profile field restrictions and
redaction of internal admin notes. Current result: **44 passed, 0 failed**.
