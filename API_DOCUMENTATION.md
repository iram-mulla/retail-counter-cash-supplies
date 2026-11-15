# REST API

Base URL: `http://localhost:5000/api`
Content type: `application/json`
Authentication: JWT in an HTTP-only cookie or `Authorization: Bearer <token>`.

## Authentication

### `POST /auth/register`

Public; always creates a `customer`. Required body:

```json
{
  "name": "Buyer Name",
  "email": "buyer@example.in",
  "password": "choose-a-password",
  "companyName": "Business Name",
  "phone": "+91 98765 43210",
  "country": "India",
  "state": "Maharashtra",
  "city": "Pune",
  "postalCode": "411001",
  "businessAddress": "Building, street and area",
  "gstin": ""
}
```

GSTIN is optional. Phone, PIN and GSTIN are validated server-side; registration cannot select a role.

### `POST /auth/login`, `POST /auth/logout`, `GET /auth/me`

Login accepts email/password; `/me` requires authentication and returns the profile, including business location. Logout clears the cookie.

### `POST /auth/seed-admin`

First administrator provisioning only. Requires `name`, `email`, `password` and `setupSecret` in the body. `ADMIN_SETUP_SECRET` must be separately configured and at least 32 characters. This endpoint is rate-limited; it returns conflict once an administrator exists.

## Catalogue

- `GET /categories` and `GET /categories/:idOrSlug`
- `GET /products` supports `search`, `category`, `brand`, `minPrice`, `maxPrice`, `stockStatus`, `isFeatured`, `sortBy`, `page` and `limit`. Specification filtering accepts both `specificationKey` and `specificationValue`; the value is a case-insensitive partial match against that product specification.
- `GET /products/meta/brands`
- `GET /products/:idOrSlug`
- Admin-only product create/update/delete: `POST /products`, `PUT /products/:id`, `DELETE /products/:id`
- Admin-only category create/update/delete: `POST /categories`, `PUT /categories/:id`, `DELETE /categories/:id`

Product requests provide `price` as a rupee amount and must use `currency: "INR"`. The server stores `Math.round(price * 100)` in `pricePaise`. Responses expose `price` in rupees, `pricePaise`, `currency: "INR"` and `priceAvailable`. Legacy unconfirmed values return `price: null`. Display uses the Indian numbering system (`en-IN`).

## Enquiries

### `POST /enquiries`

Public guest or optional-auth request. Required fields: `customerName`, `businessName`, `email`, `phone`, `country`, `state`, `city`, `postalCode`, `businessAddress`, `requiredQuantity` and `message`. Optional fields: `gstin`, `productId`, `productName`. A valid authenticated customer is linked using the JWT identity. The product name is resolved from MongoDB when `productId` is supplied. Submission creates the initial history entry.

- `GET /enquiries`, `GET /enquiries/:id`: administrator only
- `PATCH /enquiries/:id/status`: administrator only; accepts `status` and optional `adminNotes`, and appends a history record

## Admin and health

- `GET /admin/stats`: administrator-only counts and stock status aggregated from MongoDB
- `GET /health`: API readiness response; returns `503` when MongoDB is disconnected

## Currency, taxes and error responses

Currency is INR. Base indicative amounts do not include taxes, shipping or other charges. No GST percentage or tax calculation is assumed. Validation failures return HTTP 400 with a `message` and field-level `errors`; missing resources return 404, duplicate/conflict cases 409, unauthenticated requests 401 and unauthorized roles 403.
