# MongoDB Schema

Database: `retail_cash_supplies`
Default URI: `mongodb://127.0.0.1:27017/retail_cash_supplies`
ODM: Mongoose

Collections are retained during localization. Mongoose timestamps are UTC; the frontend formats them in `Asia/Kolkata`.

## `users`

| Field | Type | Rules |
|---|---|---|
| `name` | String | Required, 2–100 characters |
| `email` | String | Required, unique, normalized to lowercase, valid email |
| `password` | String | Required, minimum 6 characters, bcrypt hash, excluded from normal queries |
| `role` | String | `customer` or `admin`; defaults to `customer` |
| `companyName` | String | Optional in the model; required for public registration |
| `phone` | String | Optional; Indian mobile or international number with country code |
| `country` | String | Defaults to `India` |
| `state`, `city`, `postalCode`, `businessAddress` | String | Optional in the model; required during public registration; PIN is six digits |
| `gstin` | String | Optional; general 15-character format check only |
| `createdAt`, `updatedAt` | Date | Mongoose timestamps |

Public registration never accepts a role. Admin provisioning is secret-protected and cannot promote a customer.

## `categories`

`name`, unique `slug`, `description`, icon identifier, `imageUrl`, `displayOrder`, `isActive`, and UTC timestamps. The idempotent seed maintains the four requested product categories without deleting records.

## `products`

Includes `name`, unique `slug`, category ObjectId, brand, unique SKU, descriptions, images, pack quantity, minimum order quantity, stock status, flexible string specifications, featured/status flags, disclaimer and timestamps.

| Field | Meaning |
|---|---|
| `pricePaise` | Integer paise (`₹1.00` = `100`); nullable for unavailable amounts |
| `priceAvailable` | Whether the rupee amount may be shown |
| `currency` | `INR` only |
| API `price` | Virtual response value in rupees, calculated as `pricePaise / 100`; `null` if unavailable |
| `legacyPrice`, `legacyCurrency` | Hidden fields retaining pre-localization amounts and their former currency |

The startup migration moves old persisted `price` values to the legacy fields and marks them unavailable. It never multiplies or otherwise converts a USD amount into INR. Price filters accept rupees and convert filter bounds to paise; sorting uses `pricePaise`.

Indexes include unique slug/SKU, category, brand, stock/status/featured fields, and a text index over name, description, brand and SKU.

## `enquiries`

Required customer/business name, email, phone, quantity and message; optional product reference, account reference (`userId`), GSTIN, and admin notes; country/state/city/PIN/business address; status; `history`; UTC timestamps. Guest enquiries are supported. Authenticated enquiries associate the server-authenticated user, never a client-supplied user ID. Status transitions append a history entry.

## Validation notes

- Indian mobile numbers accept ten-digit numbers and `+91` variants; international numbers can include a `+` country code.
- Indian PIN codes use six digits and cannot start with zero.
- GSTIN format validation does not confirm registration, validity or active status.
- No product-wide GST percentage or automatic tax calculation is stored.
- Supplier-dependent dimensions, compatibility, pack information and stock must be confirmed before being represented as verified.
