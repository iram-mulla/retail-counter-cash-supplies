# Testing and QA Report

Last updated: 2026-12-22
Branch: `continue/mobile-phases-2-7`

Phase 5 baseline results are retained below for context. Phase 6 reruns and provider integration
results are identified separately. Commands are PowerShell from the repository root; direct
binaries are used because the repository path contains spaces and `&`, which breaks `npx`/shell
wrappers.

## Automated results

| Check | Command | Result |
|---|---|---|
| Backend TypeScript | `node "backend\node_modules\typescript\bin\tsc" --noEmit -p "backend\tsconfig.json"` | PASS |
| Backend build | `npm --prefix backend run build` | PASS (`backend/dist/server.js` emitted) |
| Backend API suite | Set `NODE_ENV=test`, a loopback test `MONGODB_URI` and local `CLIENT_URL`; then `npm --prefix backend run test:api` | **105 passed, 0 failed** (Phase 6 run; exit 0) |
| Production error handling | Isolated HTTP regression checks for internal 500 details and duplicate-key values | PASS |
| Authentication token lifecycle | Registration, verification, resend, recovery, reset, replay/expiry and session-revocation integration tests | PASS |
| Recovery endpoint rate limiting | Repeated local forgot-password requests | PASS (429 after limit) |
| Demo seed idempotency | Run `npm run seed` twice against a fresh local test database | PASS (4 categories, 12 demo products) |
| Demo seed conflict protection | Seed a non-demo record with a conflicting `MOCK-*` SKU, then run the seed | PASS (seed refused; vendor record unchanged) |
| Demo seed production guard | API test invokes seed guard with production mode and a remote MongoDB URI | PASS (both rejected before connection) |
| Frontend production build | `npm --prefix frontend run build` | PASS (all routes compiled) |
| Frontend admin-product unit tests | `npm --prefix frontend test` | **3 passed, 0 failed** |
| Mobile app TypeScript | `node "mobile\node_modules\typescript\bin\tsc" --noEmit -p "mobile\tsconfig.json"` | PASS |
| Mobile test TypeScript | `node "mobile\node_modules\typescript\bin\tsc" --noEmit -p "mobile\tsconfig.test.json"` | PASS |
| Mobile unit tests | `npm --prefix mobile test` | **6 passed, 0 failed** |
| Mobile lint | `npm --prefix mobile run lint` | 0 errors, 14 warnings (`react-hooks/set-state-in-effect`) |
| Expo config | `cd mobile` then `node ".\node_modules\expo\bin\cli" config --type public` | PASS |
| Expo Doctor | `cd mobile` then `npm exec --yes --package expo-doctor -- expo-doctor` | **20/20 checks passed** |
| Android production export | `cd mobile` then `node ".\node_modules\expo\bin\cli" export --platform android --output-dir ...` | PASS (1277 modules, Hermes bundle ~3.2 MB) |
| Backend dependency audit | `npm --prefix backend audit` | **0 vulnerabilities** |
| Frontend dependency audit | `npm --prefix frontend audit` | **0 vulnerabilities** |
| Mobile dependency audit | `cd mobile; npm audit` | **0 vulnerabilities** |
| Root dependency audit | `npm audit` | **0 vulnerabilities** |
| Secret/configuration handling | Environment-loading, ignore rules and mobile bundle inputs reviewed | No credentials found in mobile sources; local env files are gitignored |

The backend suite requires a running local MongoDB. It now refuses to run unless
`NODE_ENV=test`, the host is loopback, and the database name ends in `test`. The Windows MongoDB
service needs elevation, so an isolated local `mongod` instance was used:

```powershell
New-Item -ItemType Directory -Force -Path "$env:LOCALAPPDATA\Temp\mongodb-test" | Out-Null
& "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --dbpath "$env:LOCALAPPDATA\Temp\mongodb-test" --port 27018 --bind_ip 127.0.0.1 --quiet
```

In a second terminal, set a loopback URI with a dedicated test database name before running the
suite (never copy a production URI into this command):

```powershell
$env:NODE_ENV = 'test'
$env:MONGODB_URI = 'mongodb://127.0.0.1:27018/retail_cash_supplies_test'
$env:CLIENT_URL = 'http://localhost:3000'
cd backend
npm run test:api
```

The suite creates temporary users, enquiries and categories and removes them afterwards. Its
connection safety guard blocks production mode, remote hosts and non-test database names.
The demo seed has a separate local-only guard and never deletes users or enquiries. The test
email transport logs preview links to the backend console and never sends external email.

> Dependency installs must be run **inside** each workspace (`cd mobile; npm install`), not with
> `npm --prefix mobile install` from the repository root. In this path, npm 10 can rewrite the
> workspace `package.json` and reintroduce a removed `file:..` self-dependency. `npm --prefix`
> is safe for running existing scripts (`test`, `lint`, `build`).

## Native Android release build

The signed release is built locally with the installed Android SDK, not EAS.

| Item | Value |
|---|---|
| JDK | Temurin 21 |
| Android SDK | Local Android SDK configured through `ANDROID_HOME` |
| Gradle | Wrapper 9.4.1, invoked as `org.gradle.wrapper.GradleWrapperMain` |
| Signing | External keystore under `%USERPROFILE%\rcs-release\release.keystore`, loaded from gitignored `mobile/android/keystore.properties` |
| Production URL | `EXPO_PUBLIC_API_URL=https://retail-cash-backend.onrender.com/api` passed in the build environment |

**Path constraint:** the repository path contains spaces and `&`. Gradle canonicalises mapped
drives, so `subst` and the wrapper-JAR workaround are not sufficient: CMake/Ninja object paths and
the JS bundling command still contain `&`, which `cmd.exe /C` interprets as a command separator.
The release build therefore runs from a real path without `&`/spaces (for example
`C:\rcs-build`), and the artifacts are copied back to `mobile/releases/`.

The build environment sets the production URL; Expo's `.env` loader does not overwrite an
already-defined process variable, so the dev-only `mobile/.env` cannot leak into the release.

## Backend API coverage (105 checks)

Includes:

- Health, registration, login, logout, current session and profile retrieval.
- Registration/profile validation for phone, PIN code, state and GSTIN.
- Admin-only product/category/enquiry management and role enforcement.
- Guest and authenticated enquiry creation.
- `GET /api/enquiries/my` pagination and customer isolation.
- `GET /api/enquiries/my/:id` ownership (`403` for another customer, `404` for unknown ids).
- `PATCH /api/auth/me` success, strict field allow-list, role/email escalation rejection and
  invalid Indian phone/PIN/GSTIN rejection.
- Redaction of internal `adminNotes` and restricted history entries from customer responses.
- API test runner refuses non-test environments and non-test database names; demo seeding refuses
  production mode, remote hosts and conflicting non-demo SKU records.
- Email verification and password recovery use hashed, expiring, single-use, purpose-bound tokens;
  resend invalidates older links, unknown and known recovery requests share a response, rate
  limits return `429`, password reset revokes prior JWT sessions, and unverified login remains
  supported.
- Admin product/category CRUD, active/draft visibility, private vendor-reference responses,
  local-only image upload authorization/signature/size checks, and CSV dry-run/confirmation,
  duplicate protection and validation-before-write.
- Production API 500 responses hide internal error details and duplicate-key responses omit
  indexed values.
- Local seed idempotency: two runs against a fresh isolated database leave 4 demo categories
  and 12 demo products.
- Phase 6 provider adapters: Resend/Brevo payloads, Resend idempotency and upstream-error
  redaction are tested with mock fetch responses. Cloudinary signature generation, HTTPS delivery
  URL validation and `Product.images` persistence are tested with mock fetch. No provider account
  or external API was contacted.

## Frontend unit tests (3 tests)

1. Admin product payload normalization preserves vendor data and optional fields.
2. CSV template headers are provided without adding sample products.
3. API image URL handling resolves local uploads and rejects unsafe schemes.

## Mobile unit tests (6 tests)

1. Production API URL validation rejects missing values, placeholders, HTTP, localhost and
   private LAN ranges.
2. India market validators match the backend contract (phone, PIN, GSTIN, states).
3. INR and address formatters follow `en-IN` conventions.
4. Comparison builder handles heterogeneous specifications and marks differences.
5. API client enforces HTTPS in production, retries transient GET failures and never retries
   POST mutations.
6. API client preserves multipart boundaries and resolves uploaded image URLs.

## Admin catalogue limitations

- Uploaded files use the local filesystem only in development/test and are not persistent on
  Render. Production upload requests return `503` until a durable object-storage/CDN provider is
  approved and configured.
- CSV ordered inserts are not transactional on standalone MongoDB. A duplicate-key race may
  partially insert; the API reports available insertion counts and admins must inspect records
  before retrying.
- Dependency upgrades use Mongoose 9.13.6, MongoDB driver 7.9.1, Zod 4.6.7 and Next.js 15.5.31.
  Node.js 20.19 or newer is required by Mongoose 9. No advisory was suppressed.
- Next.js 15 emits a workspace-root warning because the repository and frontend each have a lockfile.
  The production build completes successfully.
- The frontend lint script is not configured: `next lint` prompts to create an ESLint config.
  No interactive config was created. Frontend production build and focused tests passed.

## Manual checks completed

- Screens and components reviewed statically for navigation targets, auth guards, loading/error/
  empty states, form validation and API contracts: onboarding, auth, home, categories, product
  list/detail, search, compare, enquiry form/list/detail, profile, profile edit and settings.
- Issues found during review were fixed and re-verified by typecheck, lint and unit tests:
  comparison limit feedback, search retry and recent-search persistence, enquiry-detail guest
  guard, settings sign-out navigation, and removal of `.provisional` identifiers.
- Expo Doctor initially reported two schema/dependency issues; both were fixed:
  - removed the unsupported top-level `splash` field (the `expo-splash-screen` plugin remains),
  - installed the missing `expo-font` peer dependency for `@expo/vector-icons`.
  Re-run: 20/20 checks pass.

## Live Render API verification (2026-12-01)

Base URL: `https://retail-cash-backend.onrender.com/api`. Checks were read-only or used invalid
payloads/credentials so that **no production records were created or modified**.

| Request | Result | Assessment |
|---|---|---|
| `GET /health` | `200`, `status: ok`, `database: connected`, `environment: production` | PASS |
| `GET /categories` | `200`, `count: 0` | Reachable, but production catalogue is empty |
| `GET /products?limit=2` | `200`, `total: 0` | Reachable, no active products |
| `GET /products/meta/brands` | `200`, `brands: []` | Reachable, no brands |
| `GET /enquiries/my` | `401` | Route deployed and auth enforced |
| `GET /enquiries/my/:id` | `404` global 404 | **Not deployed** |
| `PATCH /auth/me` | `404` global 404 | **Not deployed** |
| `POST /auth/login` (empty body) | `400` validation | Route deployed |
| `POST /auth/register` (empty body) | `400` validation | Route deployed |
| `POST /enquiries` (empty body) | `400` validation | Route deployed |

Root cause: Render is serving `origin/main` (`b72a9bf`, pre-Phase-4), not the completed commit
`1364f6e` on `continue/mobile-phases-2-7`. The Atlas database is also unseeded. Both must be
resolved, with explicit authorization, before authenticated profile editing, enquiry detail and
catalogue browsing can work against production. See `documentation/BACKEND_API_CHANGES.md`.

## Not yet performed (environment-dependent)

| Item | Reason |
|---|---|
| Physical Android device testing over 4G/5G and external Wi-Fi | No authorized physical device is attached; use a staging-configured APK after staging is approved |
| iOS device testing | Requires macOS/EAS build and an Apple account |
| Android artifact status | Existing signed local Phase 5 APK is verified and embeds the production API URL; no staging APK, EAS build or AAB |
| Store submission | Requires stakeholder approval and Play Console access |
| Production/staging load testing | Not run because staging is unavailable; Phase 5 local API timings are documented above |

## Manual device test checklist (after staging exists)

1. Do not use the Phase 5 APK for staging/write tests: it embeds the production API URL.
2. Build or obtain an APK configured with the approved staging API URL, then install it on a
   physical Android device.
3. On mobile data only, browse categories, search, open a product and submit an enquiry as a guest.
4. Register, verify login persists after force-closing and reopening the app.
5. Submit an authenticated enquiry with a product; confirm it appears in My Enquiries and the
   detail screen shows status history without admin notes.
6. Edit the business profile (name, company, phone, state, city, PIN, address, GSTIN) and confirm
   invalid values are blocked client-side and server-side.
7. Compare four products, attempt a fifth and confirm the limit message.
8. Turn on airplane mode: confirm offline banners and friendly errors; reconnect and confirm
   the session revalidates.
9. Wait for the token to expire (or invalidate it server-side) and confirm the re-authentication
   banner and sign-out flow.
10. Open Settings and confirm API status is connected and no local/LAN URL is shown.
11. Repeat steps 2–10 on an unrelated external Wi-Fi network.

## Phase 5 — Backup, health, responsive and performance verification

| Check | Command / method | Result |
|---|---|---|
| Backend production build | `npm --prefix backend run build` | PASS |
| Complete backend API suite | Set `NODE_ENV=test` and `MONGODB_URI` to the isolated local `_test` database; `npm --prefix backend run test:api` | **98 passed, 0 failed** |
| Frontend unit tests / production build | `npm --prefix frontend test` / `npm --prefix frontend run build` | **3 passed, 0 failed**; build generated all 16 routes |
| Mobile typechecks / tests / lint | `tsc --noEmit`, test tsconfig, `npm --prefix mobile test`, `npm --prefix mobile run lint` | Typechecks PASS; **6 passed, 0 failed**; lint 0 errors, 14 existing hook warnings |
| Dependency audits | `npm audit` in root, backend, frontend and mobile | **0 vulnerabilities in all four trees** |
| Encrypted database backup and restore | Set `RCS_BACKUP_TEST_MONGODB_URI` to the isolated loopback MongoDB on port 27019; `npm --prefix backend run test:backup` | **11 passed, 0 failed**: weak/wrong key rejection, encryption, products/categories/users/enquiries, BSON preservation and non-empty target guard |
| Readiness and liveness | Backend API integration suite | `/api/health/live` does not depend on MongoDB; `/api/health/ready` and `/api/health` ping MongoDB; request IDs asserted |
| Admin sign-in and dashboard | Local browser with disposable admin account | PASS; login token issued and `/admin` rendered local test counts |
| Catalogue/search/detail/comparison | Local browser against seeded test database | PASS; product detail rendered; search for `receipt` returned 1 demo product; comparison matrix showed the selected item |
| Enquiry | Local browser against isolated `retail_cash_phase5_web_test` | PASS; submitted synthetic `example.test` enquiry and received a reference. This database is disposable and must be removed after QA |
| Responsive viewport survey | Browser at 375, 768 and 1440 CSS pixels | **24 route/viewport checks, 0 document-level horizontal overflows** |
| API timing | 30 measured requests after 2 warm-ups per endpoint; localhost Node fetch; isolated DB contains 4 categories / 12 demo products | See measurements below; not a production or load test |
| Mongo query plan | `explain('executionStats')` on the isolated 12-product collection | Featured query examined 12 documents/12 keys and returned 9; case-insensitive `deposit` search examined 12 documents/12 keys and returned 3. Dataset is too small to justify index changes |
| Lighthouse | No Lighthouse score claimed | Browser route/viewport and timing measurements are used as available local equivalents; they do not represent production Core Web Vitals |
| Signed Android APK | Expo/Gradle `assembleRelease`, arm64-v8a release | **PASS** in 12m10s; external release keystore; APK v2 signature and zip alignment verified; package `com.retailcashsupplies.mobile` v1.0.0, target SDK 36; 29,815,299 bytes. The embedded bundle contains the production API URL and no localhost API URL. Artifact: `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` (Git-ignored). No production API request was made |
| Android App Bundle (AAB) | Not built | Not required for the local APK delivery; Play Store AAB remains a separate release step |
| Physical-device matrix | No device attached | Not run; see the checklist below |

### API timings

| Endpoint | Median | p95 |
|---|---:|---:|
| `/api/health/live` | 9.03 ms | 34.65 ms |
| `/api/health/ready` | 11.59 ms | 43.85 ms |
| `/api/categories` | 19.48 ms | 25.40 ms |
| `/api/products?limit=20` | 32.70 ms | 46.41 ms |
| `/api/products/meta/brands` | 9.42 ms | 16.86 ms |
| `/api/products?search=deposit&limit=20` | 19.47 ms | 25.05 ms |

Times are end-to-end localhost request/response durations on this machine, including Node and
local MongoDB. They are useful only as a local baseline. The current case-insensitive regex
search scans the small fixture collection; profile a representative catalogue before proposing
text-search/index changes.

### Browser navigation timing (local development build)

The browser Performance API was sampled after loading the home page at three viewport widths.
This is a dev-server baseline, not a Lighthouse score or production Core Web Vitals result.

| Viewport | DOMContentLoaded | Load event | TTFB | First contentful paint | Resources | Document overflow |
|---:|---:|---:|---:|---:|---:|---|
| 375 px | 691 ms | 1,868 ms | 242 ms | 432 ms | 7 | None |
| 768 px | 672 ms | 1,870 ms | 398 ms | 588 ms | 14 | None |
| 1440 px | 594 ms | 1,491 ms | 356 ms | 560 ms | 14 | None |

The browser enquiry QA created one synthetic enquiry only in
`retail_cash_phase5_web_test`. Once the browser/server checks are complete, stop the local
services and delete only the exact temporary MongoDB data directory and this disposable database
(never the repository's `mongodb_data` directory).

### Android device checklist (after APK verification)

Do not use production for write-flow testing. The APK embeds the existing production API URL, but
the current live backend is not this Phase 5 build. Use a staging backend for registration,
password reset, enquiry submission and profile changes; otherwise wait for separate approval.

1. Install the verified APK and confirm the app opens without Expo Go or Metro.
2. On Wi-Fi and mobile data, browse catalogue/categories, search, product detail and comparison.
3. Confirm the login screen and password-recovery screens open. Do not enter real credentials
   until the API target has been explicitly confirmed.
4. On an approved staging environment, exercise registration, email verification, password
   recovery, authenticated enquiry and profile editing.
5. Test airplane mode, reconnect, app relaunch/session restoration, small-screen layout and
   Android back navigation.
6. Confirm the Settings API status and report device model, Android version, network and any
   failures. Do not share production credentials or tokens.

## Phase 6 — Provider and staging verification

The backend API suite passed **105/105** on 2026-12-22 using a fresh loopback MongoDB instance
bound only to `127.0.0.1:27019` and a database named `retail_cash_phase6_test`. Tests used fake
Resend, Brevo and Cloudinary HTTP responses; no credentials or provider requests were made. The
mock Cloudinary URL was saved to a product document in that isolated database.

External staging was not created or verified. The current Atlas tier and live Render/Vercel
dashboard settings cannot be inspected from the repository. No Android device was connected (ADB
authorized-device count: 0). The APK embeds the production API URL, so do not use it for staging
write-flow tests; a staging-configured APK must be built after an approved staging backend exists.
See `documentation/STAGING_ENVIRONMENT.md`.

## Phase 7 — Staging preparation and regression verification

| Check | Result |
|---|---|
| Backend production build | PASS |
| Backend API suite on loopback `retail_cash_phase7_test` | **113 passed, 0 failed** |
| Isolated MongoDB indexes | PASS: unique user email, category slug and product SKU; unique email-action token hash; TTL expiry |
| Staging MongoDB guard | PASS: wrong database name rejected before connection |
| Staging health/CORS | PASS: health reports `staging`; exact Preview origin allowed; production origin not allowed |
| Automatic legacy-price migration | PASS: reconnect left legacy data unchanged; explicit test-only command still migrates on a `_test` database |
| Production migration CLI guard | PASS: refused before connection with `NODE_ENV=production` |
| Demo seed idempotency | PASS: two runs left 4 categories, 12 demo products, 0 users and 0 enquiries |
| Backup/restore rehearsal | **11/11 passed** on isolated loopback MongoDB |
| Frontend build/tests | PASS: 16 routes, 3/3 tests |
| Mobile typecheck/unit tests | PASS; 6/6 unit tests |
| Mobile lint | 0 errors, 14 existing warnings |
| Expo config (staging/production) | PASS: staging package is `com.retailcashsupplies.mobile.staging`; production package remains `com.retailcashsupplies.mobile` |
| Signed Phase 5 APK | PASS signature/metadata/integrity; embeds production API URL, not used for writes |

The staging templates intentionally contain blank URLs/secrets. Staging's EAS profile contains an
invalid API-host placeholder and is not buildable for functional use until the actual approved
staging URL is supplied. No staging service, provider request or Atlas connection was made.
All Phase 7 database tests used `127.0.0.1:27020`; the temporary database directory was deleted
after stopping MongoDB. The repository's `mongodb_data` directory was not inspected or used.

The current branch matches `origin/continue/mobile-phases-2-7` but has uncommitted local changes.
No push, merge, production deployment, production environment change or production database
operation was performed. See `documentation/PROJECT_ACCEPTANCE_CHECKLIST.md` for requirement-by-
requirement evidence and blockers.
