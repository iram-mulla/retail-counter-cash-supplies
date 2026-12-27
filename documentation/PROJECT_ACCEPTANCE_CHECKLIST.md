# Project Acceptance Checklist

Last updated: 2026-12-22

## Scope note

The supplied guide's final instruction lists 10 project goals. This checklist expands those
goals into 12 auditable acceptance areas using the guide's explicit data-safety and vendor-workflow
requirements. It does not treat conditional commerce functionality as an approved requirement.

| # | Acceptance requirement | Status | Test evidence | Remaining issue / manual action |
|---|---|---|---|---|
| 1 | Responsive web application | Implemented and locally verified | Frontend production build generated 16 routes. Local browser survey loaded 27 public/auth and 9 authenticated-admin route/viewport combinations at 375, 768 and 1440 px without horizontal overflow. | Re-run the workflow matrix on the approved Vercel Preview after it exists; no external Preview was available. |
| 2 | Native Android application | Implemented; physical-device acceptance pending | Mobile TypeScript check passed; unit tests passed 6/6. Existing APK signature and package metadata verify; actual install/launch was not tested in Phase 7. | No authorized Android device was attached. Run the device checklist against staging; do not perform staging writes using the production-URL APK. |
| 3 | Shared backend APIs | Implemented locally; external deployment unverified | Backend production build passed. Isolated API suite passed 113/113, including auth, product/category, admin, CSV, image, enquiry and staging-safety assertions. | Backend changes remain uncommitted and undistributed. The deployed Render service was previously found to predate some required routes; verify only after an approved staging deployment. |
| 4 | Shared MongoDB persistence | Implemented and isolated indexes verified | Isolated MongoDB test suite verified user-email, category-slug and product-SKU unique indexes, token-hash uniqueness and token TTL expiry. Backup/restore rehearsal passed 11/11 for products, categories, users and enquiries. | Atlas tier, indexes, backups and network settings were not accessed. Production auto-indexing is disabled; review/apply required indexes only after explicit approval and backup. |
| 5 | Administrator dashboard | Implemented and locally tested | Role enforcement, product/category/enquiry workflows, local image storage and CSV import are covered by the API suite; admin pages passed local browser checks. | Verify on staging with a disposable staging administrator. Confirm contacts, business/legal copy and production admin provisioning separately. |
| 6 | Customer product discovery | Implemented and locally tested | Catalogue, search, product detail, comparison and responsive routes were exercised locally; API tests cover search, category pagination and specification filters. | Validate complete sorting/filter/pagination workflows on Vercel Preview and Android after staging exists. |
| 7 | Customer and bulk enquiry workflows | Implemented and locally tested | Guest/authenticated API enquiry tests pass. A synthetic browser enquiry was persisted in the isolated database and appeared in the local admin enquiry desk. | Staging email is disabled by default; real notifications require an approved isolated email provider and sender. Do not send write requests to production. |
| 8 | Working mock data with production-data protection | Implemented and verified locally | Two safe seed runs left exactly 4 categories, 12 demo products, 0 users and 0 enquiries in a disposable `_test` database. Seed guard rejects production mode and remote MongoDB. | Real vendor data is not supplied. Production Atlas must never be seeded with demo records. |
| 9 | Verified builds, tests and error handling | Locally verified | Backend build passed; API 113/113; frontend build and tests 3/3; mobile typecheck and tests 6/6; backup test 11/11. Mobile lint: 0 errors, 14 existing warnings. Four npm audits last reported 0 vulnerabilities in Phase 6; dependencies were not changed in Phase 7. | Re-run dependency audits before an approved production release. The 14 mobile lint warnings remain. |
| 10 | Separate staging and production deployment readiness | Prepared locally; staging not created | Added blank staging environment templates, a backend staging database-name guard, exact Preview-origin CORS tests, and documented separate Render/Vercel/Atlas configuration. The backend no longer runs a legacy-price data update on connection. | No `render.yaml`, `render.yml` or `vercel.json` is present. Dashboard auto-deploy settings and costs are unknown. All Phase 2–7 changes are uncommitted; publishing the branch requires separate owner approval. |
| 11 | Android release readiness | Existing production APK verified; staging build/device QA pending | APK signature verifies with v2; package is `com.retailcashsupplies.mobile`, version 1.0.0, arm64-v8a. SHA-256: `16CF5B74B189B53B331C139A979F1A0FEE6F48E33744DF8839B861315DAE0FEF`. Staging Expo config resolves to `com.retailcashsupplies.mobile.staging` without changing production identity. | No staging URL, staging APK, AAB, physical-device test or Play Store submission. Review additional manifest permissions before store submission. |
| 12 | Add verified vendor information without rebuilding the architecture | Implemented locally; real vendor workflow unverified | Admin product create/update, protected vendor references, CSV validation/import, local uploads and mocked Cloudinary upload/URL persistence are covered by tests. | Vendor-provided facts and images are unavailable. Real image upload requires an approved isolated provider account and credentials. |

## Conditional features

The PRD makes cart, checkout, online payment, order placement and order tracking subject to
business approval. They are **not implemented** and are not release blockers for the approved
catalogue-and-enquiry MVP unless the business changes that scope.

## Production blockers

1. Owner review/approval of the local source changes, followed by separate approval to publish a
   branch. No source was pushed or merged.
2. Creation and verification of isolated staging resources, with their costs reviewed first.
3. End-to-end staging verification of web, backend, database, admin and Android write flows.
4. Decision on transactional email and durable product-image providers; configure separate staging
   credentials only after approval. Production credentials must remain backend-only.
5. Physical Android device testing against staging; produce a signed staging APK after a real
   staging API URL exists.
6. Review production backup/restore options and the actual Atlas tier. No production Atlas access
   or migration was performed.
7. Review catalogue facts, company contacts, privacy policy and terms. Existing demo products are
   illustrative and must not be presented as supplier-verified.
8. Resolve 14 mobile lint warnings and review the extra permissions declared by the current APK
   before any app-store submission.
9. After all gates pass, explicitly approve production push/merge and separate Render and Vercel
   deployments. No production deployment is authorized by this checklist.
