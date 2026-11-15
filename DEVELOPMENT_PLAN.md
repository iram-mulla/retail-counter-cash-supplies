# Development Plan

## Architecture and market configuration

Keep the existing Next.js/React/TypeScript/Tailwind frontend, Express/TypeScript REST backend, Mongoose and MongoDB database. Shared India settings live in `backend/src/config/market.ts` and are consumed by the frontend:

- India (`IN`), INR (`₹`), `en-IN`, `Asia/Kolkata`, English
- UTC timestamps converted for Indian display
- Indian mobile, PIN and optional GSTIN format validation
- Configurable placeholder business contacts; no fabricated company details

## Existing first-milestone scope

The existing milestone comprises authentication, catalogue and categories, product detail, comparison, admin product/category/enquiry management and customer enquiries. Preserve this scope and stored accounts/enquiries. This localization does not implement the remaining roadmap.

| Area | Localization work |
|---|---|
| Data and API | Indian business fields, server-side Zod validation, guest/authenticated enquiries, enquiry history, INR API contract, paginated product lists and specification-value filtering |
| Money | Integer paise persistence, rupee API/display, safe legacy-price treatment, tax kept separate |
| Catalogue | Four category descriptions, unverified supplier details clearly marked, no unsupported approvals |
| UI | Indian registration/enquiry fields, INR filters and comparisons, mobile filter drawers, responsive category pagination, local contact placeholders, navy/blue commercial theme |
| Seeding | Idempotent category/product upserts; never clear users or enquiries |
| Documentation | Schema, API, setup, scope, status and test results |

## Remaining roadmap (not implemented here)

Shopping cart, checkout, payment gateway, advanced order tracking, AI recommendations and a mobile application remain out of scope. Do not represent planned work as delivered.

## Release checks

Run backend and frontend TypeScript/build checks, MongoDB/API integration tests, validate registration and enquiry persistence, and inspect customer-facing pages at desktop and mobile widths. Report environmental blockers (for example unavailable MongoDB) rather than describing unrun tests as passing.
