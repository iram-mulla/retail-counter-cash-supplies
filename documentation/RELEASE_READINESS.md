# Release Readiness

Last updated: 2026-12-22
Branch: `continue/mobile-phases-2-7`
Backup branch: `backup/pre-phase-completion`

## Verdict

The mobile app, backend integration, admin vendor workflows, security dependency upgrades,
provider adapters and local automated verification are implemented. This is **not
production-ready**: external staging is not provisioned, no email or durable image provider is
configured, production deployment is not approved, and physical-device QA remains outstanding.

Store release is **not ready** because the deployed Render backend predates the Phase 4 routes,
the production catalogue is empty, physical-device QA has not been performed, and business/legal
content is still provisional.

No production database write, deployment, push or store submission was performed.

The 12-area acceptance matrix is in
`documentation/PROJECT_ACCEPTANCE_CHECKLIST.md`. It distinguishes local implementation/test
evidence from external staging and production verification.

The latest approved Phase 2 authentication additions are implemented locally. The development/test
mock remains available; Resend and Brevo adapters are prepared but production verification and
recovery mail remain unavailable until a provider is approved and configured.

Phase 3 admin product/category management, vendor reference privacy, local image uploads, the
opt-in Cloudinary adapter and CSV import are implemented locally and pass the
backend/frontend/mobile checks listed in `documentation/TESTING_AND_QA.md`. Production image
upload remains disabled pending approval of persistent object storage.

## Phase summary

| Phase | Status | Evidence |
|---|---|---|
| 1 — Catalogue provenance and demo-data safety | Implemented locally | Demo source/availability UI and safe local-only seed; regression passed |
| 2 — Authentication additions | Implemented locally, **not deployed** | Hashed one-time tokens, verification/recovery UI and mock mail; current API suite passes 113/113 |
| 3 — Admin/vendor data and image management | Implemented locally, production media disabled | Admin CRUD, private vendor references, CSV import, local uploads and opt-in Cloudinary adapter; current API suite passes 113/113 |
| 4 — Security/dependency readiness | Implemented locally, not deployed | Patched dependency trees; 0 audit findings in all workspaces; current API suite passes 113/113 |
| 2 — Mobile setup | Complete | Expo SDK 58 + Expo Router + TypeScript; config valid; Expo Doctor 20/20 |
| 3 — Native UI | Complete | All screens implemented; Android production export succeeds |
| 4 — Backend integration | Complete in code, **not deployed** | Three endpoints implemented; full current API suite passes 113/113 locally |
| 5 — Testing | Automated complete | Typecheck, lint, unit, API, builds and export pass; physical-device matrix pending |
| 6 — Android delivery | Signed arm64 APK built and verified | APK uses production API URL; no AAB; physical-device QA pending |
| 7 — Documentation | Complete | `documentation/` guides and this report |

## Completed and verified

- Native Expo Router app with onboarding, guest browsing, auth, catalogue, categories, search,
  product detail, comparison, enquiries, profile editing, settings and connectivity handling.
- Secure session storage (`expo-secure-store`); no secrets or database credentials in the bundle.
- Confirmed public API: `https://retail-cash-backend.onrender.com/api`, used by release builds.
- Release URL guard rejects placeholders, HTTP, localhost and private LAN addresses.
- Release signing uses a keystore outside Git; credentials are not committed or logged.
- The signed Phase 5 APK declares `INTERNET`, `ACCESS_NETWORK_STATE`, `ACCESS_WIFI_STATE`,
  `USE_BIOMETRIC`, `USE_FINGERPRINT`, and an Android-generated dynamic-receiver permission.
  Overlay, vibration and legacy external-storage permissions are explicitly blocked. No
  biometric feature is exposed in the app source; confirm whether dependencies require those
  declarations or block them before store submission.
- No cart, checkout, payment or order-tracking features were added.
- Existing Next.js frontend builds; existing Express backend builds and passes its suite.
- Phase 4 security baseline: Mongoose 9.13.6, MongoDB driver 7.9.1, Zod 4.6.7, Next.js
  15.5.31, PostCSS 8.5.35, and patched mobile minimatch/cross-spawn; Node.js 20.19+ is required.
- All four dependency audits (backend, frontend, mobile and repository root) report 0
  vulnerabilities. No advisories were suppressed.
- Production API 500 responses hide internal error details and duplicate-key responses omit
  indexed values; regression assertions pass in the isolated API suite.
- Production MongoDB data untouched; integration tests use an isolated temporary database.
- Product image files use local development/test disk by default. A server-side signed Cloudinary
  adapter is prepared but not configured; production uploads remain disabled. Render disk must not
  be used for durable media.
- Demo records are clearly identified, availability is unverified, and seeding cannot target a
  remote MongoDB URI. Non-demo SKU conflicts are preserved and stop the seed.
- Legacy mobile prototype (`mobile/App.tsx`, `mobile/index.ts`, `mobile/src/`) preserved unused.
- Identifiers set to `com.retailcashsupplies.mobile` for Android and iOS.

## Release deliverables

| Artifact | Location | Status |
|---|---|---|
| Signed arm64 APK | `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` | Built and locally verified: external release signature, package/version, zip alignment and production API URL; physical-device QA pending |
| Signed AAB | Not produced | Play Store bundle build and store review remain pending |

Artifacts are Git-ignored and must be distributed outside the repository.

## Required before store release

| # | Item | Owner / input needed |
|---|---|---|
| 1 | Approve/configure production email provider, verified sender and domain records | Company owner |
| 2 | Approve/configure persistent object-storage/CDN for product images | Company owner |
| 3 | Review release, then approve GitHub push and Render/Vercel deployment | Company owner |
| 4 | Seed or migrate Atlas only after backup and explicit approval | Backend owner |
| 5 | Physical-device matrix: home Wi-Fi, 4G/5G, unrelated external Wi-Fi, airplane mode | QA/mobile owner |
| 6 | Administrator-approved privacy policy, terms, company contacts, address and GSTIN | Stakeholder |
| 7 | Back up `%USERPROFILE%\rcs-release\release.keystore` and its password | Company owner |
| 8 | Play Console listing, data-safety form and review | Stakeholder approval |
| 9 | Production MongoDB monitoring, backup/restore rehearsal | Backend owner |

## Explicit approvals required

- Pushing `continue/mobile-phases-2-7` to GitHub or merging it into `main`.
- Any Render deploy, production database seed or live data change.
- Google Play submission and public release.
- Any future cart, checkout, payment or order-tracking scope.

## Rollback and safety

- Work is isolated on `continue/mobile-phases-2-7`; `backup/pre-phase-completion` marks the
  starting point (`f6ccd97`) for the pre-completion state.
- The mobile app is additive (`mobile/`); the website and backend remain the existing
  applications. Reverting the branch does not drop MongoDB data.
- Test data is created and deleted by `backend/src/scripts/testApi.ts`; production data is not
  modified by development commands.
- The release keystore and `keystore.properties` are excluded by `mobile/.gitignore`.

## Known limitations / risks

- Mongoose 9 requires Node.js 20.19 or newer. The backend package declares this engine requirement;
  Render's runtime configuration must be checked before any approved deployment.
- Production product-image upload is disabled until durable object storage is approved and
  configured. Local uploads are not suitable for Render's ephemeral filesystem.
- Production verification and password-recovery email are disabled pending an approved email
  provider and verified sender.
- The frontend has no standalone ESLint configuration; `next lint` would require interactive
  setup. Its production build and focused tests pass.
- Rate limiters use the default in-memory store, so limits are per process. If Render is scaled to
  multiple backend instances, configure a shared rate-limit store before relying on cross-instance
  limits; no provider has been selected or activated.
- The deployed backend is pre-Phase-4: `GET /api/enquiries/my/:id` and `PATCH /api/auth/me`
  return the global 404, so enquiry detail and profile editing cannot work against production
  until the backend is redeployed.
- The Atlas catalogue has 0 categories and 0 products, so production browsing shows empty states.
- No physical Android device was attached. The signed APK's package, signature and embedded
  production API URL were verified locally; no emulator or live API test was performed.
- 14 lint warnings remain (`react-hooks/set-state-in-effect`) on async data-loading effects;
  they are advisory, not build failures.
- Mobile installation uses `--legacy-peer-deps` because Expo 58 resolves `react-dom@19.3.1`
  against `react@19.3.0`. A future Expo patch should align these versions.
- Legal/contact content is placeholder until supplied.
- Business-day response messaging and quotations remain manual processes, as designed.

## Phase 5 — Backup, monitoring and release QA

Implemented locally. No production service, Atlas data, deployment setting, or paid provider was
changed.

### Database recovery

- Added encrypted local MongoDB backup and restore scripts in
  `backend/src/scripts/databaseBackup.ts`.
- Commands are restricted to loopback MongoDB. Backup sources must be `_test` databases;
  restore targets must be empty `_restore_test` databases. Archives use BSON Extended JSON,
  gzip, AES-256-GCM and scrypt; the passphrase is supplied separately and never stored in the
  archive.
- Integration rehearsal verified products, categories, users and enquiries, BSON IDs/dates/
  numbers, encryption, weak/wrong passphrase rejection and refusal to overwrite. The suite passes
  **11/11 checks**.
- This tool is a local rehearsal, not an Atlas integration or an atomic point-in-time snapshot.
  Production backups should use Atlas-managed backup/PITR options selected for the cluster tier.
  No production backup, restore, or migration was run.
- Operational steps and safe PowerShell examples are in
  `documentation/DATABASE_BACKUP_RECOVERY.md`.

### Health and monitoring

- `/api/health/live` is a process liveness probe. `/api/health/ready` and the existing
  `/api/health` alias return readiness only after MongoDB responds to a ping.
- Responses include a request ID; operational errors emit structured logs with the request ID
  and avoid logging query strings or internal 500 details.
- Configure Render's health-check path as `/api/health/ready` after an approved deployment.
  Review Render service logs, health events, CPU/memory and restart history; configure built-in
  notifications only after the owner chooses destinations. No monitoring provider was activated.

### Local performance and responsive checks

Thirty warmed HTTP measurements per endpoint against the isolated local API (4 categories,
12 demo products; laptop localhost, not production/load testing) produced:

| Endpoint | Median | p95 |
|---|---:|---:|
| `/api/health/live` | 9.03 ms | 34.65 ms |
| `/api/health/ready` | 11.59 ms | 43.85 ms |
| `/api/categories` | 19.48 ms | 25.40 ms |
| `/api/products?limit=20` | 32.70 ms | 46.41 ms |
| `/api/products/meta/brands` | 9.42 ms | 16.86 ms |
| `/api/products?search=deposit&limit=20` | 19.47 ms | 25.05 ms |

These are local request/response timings and include laptop, MongoDB and Node overhead; they are
not Render SLA estimates. The seeded dataset is too small to establish index or scaling needs.
The product search uses case-insensitive regular expressions; profile it with representative
catalogue size before changing its matching semantics or adding indexes.

An automated browser viewport survey covered 24 route/width combinations at 375, 768 and
1440 CSS pixels with no document-level horizontal overflow. Local sign-in and the admin dashboard
loaded; the catalogue search returned the receipt-style demo product, and comparison worked via
the app's navigation. These are development-browser checks, not physical-device acceptance.
The browser uses only local services and disposable demo/test data.

### Android build and device status

The Android release was built locally with the public production API URL and existing external
keystore; the live API was not contacted. The signed arm64 APK passed signature, zip-alignment,
package/version and embedded-URL checks and is saved at
`mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk`. The local build needed a same-volume
temporary project and Expo's `expo.android.cmakeObjectPathMax=200` setting to avoid Windows
cross-drive and native object-path limits. No AAB was produced.

No physical Android device was attached. Use the device checklist in
`documentation/ANDROID_RELEASE_GUIDE.md`. Avoid registration, enquiry submission or other
write actions against production; the current deployed backend is not the Phase 5 build. Use a
staging backend for write-flow device QA or obtain explicit production-test approval.

### Provider options (not selected or activated)

| Need | Candidate and published free allowance | Important limits / security considerations |
|---|---|---|
| Transactional email | Resend Free: 3,000 emails/month, 100/day | Requires verified sending domain and DNS authentication (SPF/DKIM; configure DMARC). Store restricted API credentials server-side; validate sender and deliverability before production. [Pricing](https://resend.com/pricing) |
| Transactional email | Brevo Free: 300 emails/day | Daily cap and free-plan branding/feature limits may apply. Requires verified sender/domain and server-side API key. [Free-plan limits](https://help.brevo.com/hc/en-us/articles/208580669-FAQs-What-are-the-limits-of-the-Free-plan) |
| Product media | Cloudinary Free: 25 monthly credits | Credit use varies with storage, transformations and delivery; verify current quotas and terms. Restrict upload credentials and enforce server-side file validation. [Pricing](https://cloudinary.com/pricing) |
| Product media | Cloudflare R2 free tier: 10 GB-month storage, 1M Class A and 10M Class B operations/month | Public production delivery needs a controlled custom domain; keep the bucket private by default and issue narrowly scoped credentials. [Pricing](https://developers.cloudflare.com/r2/pricing/) · [Public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/) |
| Database recovery | Atlas managed backup/PITR for the chosen tier | M0 backup is currently documented as an optional private preview with a payment method and up to $3/month; retention and restore options are limited. Confirm current plan terms before enabling. [Atlas M0 backup](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/) |

Choosing a provider, creating credentials, verifying company domains, accepting paid terms and
changing production configuration all require owner approval. Do not send API keys or passwords
in chat.

## Phase 6 — Staging integration and provider preparation

The backend supports explicit `EMAIL_PROVIDER=mock|resend|brevo|disabled` and
`PRODUCT_IMAGE_PROVIDER=local|cloudinary|disabled` settings. Development/test defaults remain
mock/local; production defaults are disabled. Resend/Brevo requests use plain-text bodies,
timeouts and redacted errors; Cloudinary uploads use server-generated signatures and retain the
existing admin auth, rate limit, 5 MB cap and image-signature checks. No external provider request
or credential use was made. See `documentation/PROVIDER_INTEGRATION.md`.

The recommended initial choices are Resend for transactional email and Cloudinary for product
images; neither is activated. Resend's free plan currently lists 3,000 emails/month with a 100/day
cap. Brevo advertises a free plan, and its free-plan help page lists up to 300/day; confirm current
account limits before selecting. Cloudinary lists 25 monthly credits on Free; Cloudflare R2 offers
10 GB-month and free operation allowances but needs a controlled production delivery domain.
Usage terms can change.

External staging was not created. Dashboard account access and the exact Atlas tier/backup status
are unavailable; Render service costs and the existing Vercel/Render auto-deploy settings therefore
remain unverified. `documentation/STAGING_ENVIRONMENT.md` documents the separate resources,
environment names, costs to confirm, and the staging verification sequence. No production service,
URL, Atlas setting/data, GitHub branch or deployment was changed.

### Phase 6 verification and remaining release blockers

- Backend production build passed; complete API suite passed **105/105** on a fresh isolated
  loopback MongoDB database. Tests mocked both email APIs and Cloudinary; they did not contact
  external services.
- Resend/Brevo payloads, Resend idempotency, non-2xx error redaction, Cloudinary signed upload,
  HTTPS URL validation, and MongoDB `images[]` persistence passed.
- The signed Phase 5 APK is configured with the production API URL. Its signature/configuration
  was previously verified; no live API call or physical-device test was made in Phase 6. ADB found
  **0 attached Android devices**.
- Local browser QA against only the isolated test database returned HTTP 200 on 27 public/auth
  route/viewport combinations and showed no horizontal overflow. Authenticated admin product,
  category and enquiry pages also loaded at 375, 768 and 1440 px with no horizontal overflow.
  Search and comparison worked, and a synthetic web enquiry was saved and visible in the local
  admin enquiry desk.
- No production Atlas tier, Render/Vercel dashboard settings, staging service, provider account,
  credentials, or costs could be verified from this workspace.
- Remaining blockers: owner-provisioned isolated staging resources, provider/domain decisions,
  Android physical-device QA on staging, review of legal/business content, and separate approval
  before any production push or deployment.

## Phase 7 — Staging preparation and end-to-end release verification

External staging was not created. The branch `continue/mobile-phases-2-7` matches its remote
tracking commit, but all Phase 2–7 changes remain uncommitted locally. No Render/Vercel/Atlas
dashboard access or resource cost confirmation was available, and no push/deploy is authorized.
The repository contains no Render Blueprint or Vercel deployment manifest.

Local Phase 7 safeguards and preparation:

- Added blank backend, frontend and mobile staging environment templates. No credential values
  are included.
- Added `APP_ENVIRONMENT=staging` and a connection guard requiring the exact
  `retail_cash_supplies_staging` database name before MongoDB connection. The health endpoint
  reports the application environment.
- Removed the legacy-price data update from automatic database connection. Its separate command
  is restricted to `NODE_ENV=test`, a loopback host and a database name ending in `_test`. A CLI
  attempt with `NODE_ENV=production` was refused before connecting.
- Added an EAS staging profile with a deliberately invalid API-host placeholder and dynamic
  Android/iOS identifiers ending in `.staging`; Expo config checks confirmed the production
  identifiers remain unchanged.
- Corrected staging email configuration to `EMAIL_PROVIDER=disabled`. Mock email is
  development/test-only; provider sends and product uploads remain disabled until separately
  approved.

Phase 7 verification: backend build passed and the isolated API suite passed **113/113** on
loopback MongoDB. The suite verified staging DB name rejection, staging health/CORS behavior,
demo-seed restrictions, non-automatic legacy migration, unique indexes and token TTL index.
The isolated backup/restore test passed **11/11**. Demo seeding twice left 4 categories, 12 demo
products, 0 users and 0 enquiries. Frontend build/tests passed (16 routes, 3/3 tests); mobile
typecheck/tests passed (6/6). Expo config resolved the separate staging package
`com.retailcashsupplies.mobile.staging` and unchanged production package
`com.retailcashsupplies.mobile`.

The existing production-URL APK signature and metadata verify, but no staging APK was built and no
Android device was attached. The APK manifest includes additional dependency/generated
permissions; review is outstanding. No external staging integration or provider workflow is
claimed as verified. See `documentation/PROJECT_ACCEPTANCE_CHECKLIST.md` for the 12-area
acceptance status and `documentation/STAGING_ENVIRONMENT.md` for owner setup steps.
