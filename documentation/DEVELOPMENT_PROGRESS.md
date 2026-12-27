# Development Progress — Application Completion

Last updated: 2026-12-22
Working branch: `continue/mobile-phases-2-7`
Backup branch created at the start of this work: `backup/pre-phase-completion`

## Phase 1 — Catalogue provenance and safe demo data

Implemented locally: demo/vendor/unverified record origins, an explicit unverified-availability
state, source labels and non-photographic category artwork in web/mobile catalogue views. New
admin products require an intentional price entry and are marked vendor-origin by the backend.
Demo seeding is local-only, idempotent and refuses conflicts with non-demo SKUs. API tests now
require `NODE_ENV=test`, a local MongoDB host and a dedicated database name ending in `test`.

Verification in this pass: backend build and frontend production build passed; backend API suite
passed **50/50** against an isolated temporary database; the seed ran twice and produced exactly
4 categories/12 demo products; conflicting vendor SKU preservation passed; mobile typecheck and
unit tests passed (5/5); mobile lint had 0 errors and 14 advisory hook warnings; Android
production export passed. No production database, deployment, Git push, or paid provider was
used. Real supplier catalogue details and product photography still require verified vendor data
and an approved image-hosting decision.

## Phase 2 — Authentication additions

Implemented locally across the API, web and native app. Registration creates a pending
verification state and logs a local-only message preview; verification resend and password
recovery use purpose-bound, hashed, 30-minute, one-time tokens. Recovery responses do not reveal
account existence, endpoints are rate-limited, and password reset revokes existing JWT sessions.
Both clients include verification, resend, forgot-password and reset-password flows. Login,
admin provisioning and access for unverified accounts remain functional.

Verification: backend and frontend builds passed; backend API suite **67/67** passed; mobile
typecheck and unit suite passed (**5/5**); Android export passed (**1277 modules**). Mobile lint
had zero errors and the same 14 advisory hook warnings. Phase 1 seed idempotency/regression passed
again. Production email delivery remains unavailable pending an approved provider; no deployment,
production data or provider credentials were used.

## Phase 3 — Admin, vendor data and image management

Implemented locally across the existing API, web admin and mobile catalogue. Product/category
CRUD now has stricter validation and protects drafts/inactive records from public queries.
Administrator-created products default to Draft and vendor-origin; the optional vendor reference
is hidden from public responses. Admins can upload signature-checked JPEG/PNG/WebP files to local
development/test storage and use CSV dry-run/confirmation to import validated vendor products.
The import defaults to Draft, does not upsert, and reports possible partial insertion if a
concurrent duplicate-key race occurs. Web and mobile clients resolve local API image paths.

Verification: backend build passed and the full API suite passed **95/95** after the final
dependency updates. Frontend build passed and its focused unit suite passed **3/3**. Mobile
typechecks passed; mobile unit tests passed **6/6**; lint had **0 errors and 14 existing
warnings**; Android production export bundled **1,277 modules**. The local demo seed was run
twice on an isolated test database and retained exactly **4 categories/12 demo products**.
No Atlas, GitHub, Render, Vercel or production data was accessed or changed.

Local filesystem images are deliberately disabled outside development/test; Render disk is not
durable. A production object-storage/CDN provider and email transport still require approval.
Phase 4 below upgrades the affected backend dependencies and resolves the audited advisories.

## Phase 4 — Security, dependency compatibility and readiness

Implemented locally. Backend dependencies were upgraded to Mongoose **9.13.6** (from 8.24.15),
MongoDB Node driver **7.9.1** (from 6.20.0), and Zod **4.6.7** (from 3.25.76). Frontend
dependencies were upgraded to Next.js **15.5.31** (from 14.2.35), Zod **4.6.7**, and PostCSS
**8.5.35** (from 8.5.32). Mobile security fixes update cross-spawn **7.0.6 → 7.1.2**,
`@expo/fingerprint`'s minimatch **10.2.6 → 11.0.20**, and the nested TypeScript-ESLint minimatch
**11.0.9 → 11.0.20** using scoped overrides; Expo SDK 58 was retained. Backend declares Node.js
**20.19 or newer**, required by Mongoose 9.

The initial workspace audits reported 4 critical, 3 high and 5 moderate findings in total. After
the major-version upgrades, one low minimatch finding remained in the mobile lockfile; it was
resolved by pinning the compatible patched version and verifying a clean `npm ci`.

Compatibility changes cover Mongoose 9 promise-style middleware and query options, stricter query
typing, and Zod 4 validation/error APIs. Production API 500 responses now hide internal details,
duplicate-key errors no longer disclose indexed values, and error logs omit request query strings.

Verification after the upgrades: backend production build passed; API integration suite passed
**97/97** using an isolated loopback MongoDB test database; frontend tests passed **3/3** and its
Next.js production build generated all 16 routes; mobile typechecks passed, unit tests passed
**6/6**, lint had **0 errors and 14 existing warnings**, and Android export bundled **1,277
modules**. `npm audit` reported **0 vulnerabilities** in backend, frontend, mobile and repository
root. Focused API assertions verify generic production 500 responses and duplicate-value
redaction. `git diff --check` passed.

The work remains local. Atlas, production environment variables, GitHub, Render and Vercel were
not accessed or changed. No migration, deployment, push, paid provider or external email service
was activated. Production release remains blocked on owner-approved email and durable image
storage, explicit deployment approval, production data/content review, and physical-device QA.

## Objective

Complete the native Expo mobile application for Retail Counter & Cash Handling Supplies while preserving the existing Next.js website, Express API, MongoDB data and the original mobile prototype. The mobile app calls the public deployed REST API over HTTPS and does not use a WebView, a second backend, a laptop, Metro, `localhost` or a LAN address in release builds.

Out of scope (unchanged): shopping cart, checkout, payments and order tracking. These require separate stakeholder approval.

## Previously completed mobile milestone phases

| Phase | Scope | Status |
|---|---|---|
| 2 | Mobile project setup (Expo SDK 58, React Native, TypeScript, Expo Router) | Complete |
| 3 | Native mobile UI (onboarding, auth, catalogue, categories, search, product detail, comparison, enquiry, account, settings) | Complete |
| 4 | Backend integration (`GET /api/enquiries/my`, `GET /api/enquiries/my/:id`, `PATCH /api/auth/me`) | Complete |
| 5 | Automated and manual testing | Automated checks complete; physical-device matrix pending |
| 6 | Android delivery (APK/AAB) | Phase 5 arm64 APK built and verified; no AAB produced; physical-device QA pending |
| 7 | Documentation | Complete |

## Implementation summary

### Mobile application (`mobile/`)

- Active routing uses Expo Router (`mobile/app/`, `main` = `expo-router/entry`).
- Legacy React Navigation prototype in `mobile/App.tsx`, `mobile/index.ts`, `mobile/src/` is intentionally preserved and unused.
- Native screens: onboarding, login, registration, home, categories, product listing, product detail, search, comparison, enquiry form, enquiry list/detail, profile, profile editing and settings.
- Shared components: form fields, state picker, primary button, loading/error/empty states, connectivity/session banners, product cards, stock badges and filter modal.
- Session tokens are stored with `expo-secure-store`; no secrets or database credentials are bundled.
- Connectivity is monitored with `@react-native-community/netinfo`; offline and session-expiry banners are shown globally.
- Comparison selection is persisted on-device (maximum four products).
- API access is centralised in `mobile/services/api/client.ts` with timeouts, safe GET retries and no automatic retries for mutations.

### Backend

- Existing Phase 4 endpoints are implemented and wired:
  - `GET /api/enquiries/my` — authenticated customer list, paginated, internal admin notes excluded.
  - `GET /api/enquiries/my/:id` — authenticated customer detail with ownership enforcement.
  - `PATCH /api/auth/me` — authenticated profile update with strict field allow-list and validation.
- `PATCH /api/auth/me` rejects role escalation, email changes and invalid Indian phone/PIN/GSTIN values.
- Native mobile requests are supported by CORS (requests without an `Origin` header are allowed; configured web origins remain restricted).

### QA fixes made in this pass

- Added a working mobile test runner: `tsconfig.test.json`, `tests/globals.d.ts`, `npm test` and `.test-build/` ignore rule.
- Fixed the unit test bootstrap so the API client receives a valid public HTTPS URL before `config/env.ts` is evaluated.
- Fixed comparison feedback: `toggleCompare` now returns an immediate `limitReached` result instead of computing it inside a possibly deferred React state updater.
- Fixed search retry (previously re-set the same query and did not re-run) and stopped saving every partial keystroke as a recent search. Recent searches are saved on submit or when a result is opened.
- Added a sign-in guard to enquiry detail so guests do not trigger a misleading 401 session-expiry notice.
- Settings sign-out now returns to the profile tab after clearing the session.
- Removed `.provisional` from the Android package and iOS bundle identifier (`com.retailcashsupplies.mobile`).
- Added ESLint flat configuration (`mobile/eslint.config.js`) with `eslint-config-expo`; the
  preserved legacy prototype and generated output are ignored. `react-hooks/set-state-in-effect`
  is a warning because async data-loading effects intentionally set loading state.
- Fixed the two Expo Doctor findings: removed the unsupported top-level `splash` field (the
  `expo-splash-screen` plugin remains) and installed the missing `expo-font` peer dependency
  required by `@expo/vector-icons`. Expo Doctor now passes 20/20.
- Removed leftover Expo/React Native dependencies from the root `package.json`, removed the
  circular `file:..` self-dependencies from `frontend`, `backend` and `mobile`, and regenerated
  the lockfiles. Mobile dependencies now live only in `mobile/`.
- Updated the README mobile section to describe the public-HTTPS production requirement and the
  current verification commands.

## Verified commands and results

Run from the repository root on Windows PowerShell. `npx` is unreliable in this repository path because it contains spaces and `&`, so binaries are invoked directly.

### Type checks

```powershell
node "backend\node_modules\typescript\bin\tsc" --noEmit -p "backend\tsconfig.json"
node "mobile\node_modules\typescript\bin\tsc" --noEmit -p "mobile\tsconfig.json"
node "mobile\node_modules\typescript\bin\tsc" --noEmit -p "mobile\tsconfig.test.json"
```

Results: all PASS (no output, exit code 0).

### Mobile unit tests

```powershell
npm --prefix mobile test
```

Result: **5 PASSED, 0 FAILED** — production URL validation, Indian validators, INR/address formatting, comparison matrix and API client retry/HTTPS behaviour.

### Backend API integration tests

MongoDB was started manually because the Windows MongoDB service requires elevation:

```powershell
New-Item -ItemType Directory -Force -Path "$env:LOCALAPPDATA\Temp\mongodb-test" | Out-Null
& "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --dbpath "$env:LOCALAPPDATA\Temp\mongodb-test" --port 27017 --bind_ip 127.0.0.1 --quiet
```

In a second terminal:

```powershell
cd backend
node ".\node_modules\ts-node\dist\bin.js" "src\scripts\testApi.ts"
```

Result: **44 PASSED, 0 FAILED**, including all Phase 4 endpoints, cross-customer 403 enforcement, safe profile fields and internal-note redaction.

### Backend build and frontend production build

```powershell
npm --prefix backend run build
npm --prefix frontend run build
```

Result: both PASS. The backend emits `backend/dist/server.js`; Next.js compiles all catalogue,
admin, auth and enquiry routes.

### Mobile lint

```powershell
npm --prefix mobile run lint
```

Result: PASS with **0 errors, 14 warnings** (`react-hooks/set-state-in-effect` on guarded async
data-loading effects).

### Expo configuration and dependency health

```powershell
cd mobile
node ".\node_modules\expo\bin\cli" config --type public
npm exec --yes --package expo-doctor -- expo-doctor
```

Results: config resolves correctly (name, slug, scheme, identifiers, permissions, plugins);
Expo Doctor reports **20/20 checks passed**.

### Production export and frontend build

- Expo Android production export:

  ```powershell
  cd mobile
  node ".\node_modules\expo\bin\cli" export --platform android --output-dir "$env:LOCALAPPDATA\Temp\expo-export-mobile"
  ```

  Result: PASS — 1266 modules bundled into a Hermes bundle (~3.1 MB) with all vector-icon fonts.
- Next.js production build result: PASS (see `documentation/TESTING_AND_QA.md`).

### Android release build (local Gradle)

The project builds a signed standalone APK/AAB locally with the installed Android SDK; EAS is
optional. Key environment findings:

- `ANDROID_HOME` must point to the Android SDK installed on the build machine.
- Release signing uses an external keystore under `%USERPROFILE%\rcs-release\release.keystore`
  through a gitignored `mobile/android/keystore.properties`; no credentials are in Git.
- The repository path contains spaces and `&`. Gradle canonicalises the path, so invoking the
  wrapper JAR directly or mapping a drive letter still leaves `&` in CMake object paths, which
  breaks `cmd.exe /C` native compiler commands and the JS bundle step.
- Resolution: build from a real path without `&`/spaces (a copy or worktree of the project). The
  generated APK/AAB is then copied back to `mobile/releases/`.

Commands and artifact verification are documented in `documentation/ANDROID_RELEASE_GUIDE.md`.

## Documentation index

- `documentation/MOBILE_APP_GUIDE.md` — architecture, screens, configuration, commands.
- `documentation/BACKEND_API_CHANGES.md` — Phase 4 endpoints and security rules.
- `documentation/TESTING_AND_QA.md` — full test matrix, verified results, manual checklist.
- `documentation/DATABASE_BACKUP_RECOVERY.md` — loopback-only encrypted backup/restore rehearsal.
- `documentation/ANDROID_RELEASE_GUIDE.md` — EAS setup, signing, APK/AAB and store steps.
- `documentation/RELEASE_READINESS.md` — go/no-go checklist, approvals and risks.

## Release configuration status

| Item | Status | Required action |
|---|---|---|
| Live Render API URL | **Confirmed** | `https://retail-cash-backend.onrender.com/api` is used in `mobile/eas.json` (preview + production) and documented in `.env.example`. |
| Android signing | **Configured locally** | Release keystore at `%USERPROFILE%\rcs-release\release.keystore`; credentials kept outside Git. Never commit them. |
| Android APK | **Built and locally verified** | `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk`; physical-device QA pending. |
| EAS project/account | Optional | Not required for the local Gradle path. `eas init`/`eas login` remain optional. |
| Company contact details | Placeholder | Replace `MARKET_CONFIG.contacts` values after administrator confirmation. |
| Legal policy text | Provisional | Publish administrator-approved privacy policy and terms before store release. |
| Physical-device testing | Not performed | Test on at least one Android device over 4G/5G and one external Wi-Fi network. |
| Production catalogue data | **Empty** | Atlas database has 0 categories and 0 products. Seeding requires explicit authorization and a backup. |
| Phase 4 backend deployment | **Not deployed** | Render serves `origin/main` (`b72a9bf`), which predates the Phase 4 routes in `1364f6e`. Merging and redeploying require explicit authorization. |

`mobile/eas.json` now contains the confirmed Render URL; the release validator still rejects
placeholders, HTTP, `localhost` and private LAN addresses.

## Security constraints confirmed

- MongoDB credentials, JWT secrets and admin credentials exist only in backend environment configuration and are not referenced by mobile code.
- `EXPO_PUBLIC_API_URL` is the only public backend setting bundled into the app.
- Release URL validation rejects missing URLs, HTTP, placeholders, `localhost`, loopback and private LAN ranges.
- The mobile app does not depend on Metro or a development server once built.

## Next steps

1. Supply the real Render HTTPS API URL and rebuild.
2. Configure EAS credentials and produce a preview APK and production AAB.
3. Run the physical-device matrix over 4G/5G and external Wi-Fi.
4. Replace provisional company and legal content.
5. Complete store listing assets, privacy declarations and Play Console review.

## Phase 5 — Backup, monitoring and release QA

Implemented locally. The backup utility writes BSON Extended JSON snapshots compressed with
gzip and protected by AES-256-GCM using an scrypt-derived key. It is intentionally limited to
loopback MongoDB, `_test` backup sources, fresh `_restore_test` targets, strong passphrases and
archives outside the repository. The isolated integration rehearsal passed **11/11 checks**,
including product/category/user/enquiry restore, BSON preservation, encryption and overwrite
protection. It is a rehearsal utility, not a transactional Atlas snapshot or an Atlas backup
integration.

The backend now exposes separate liveness/readiness checks, structured request-correlated
operational errors and a compatibility `/api/health` readiness alias. The detailed backup
procedure, Render monitoring checklist, provider comparison, local performance timings and web
responsive results are in `documentation/DATABASE_BACKUP_RECOVERY.md`,
`documentation/RELEASE_READINESS.md` and `documentation/TESTING_AND_QA.md`.

The signed Android `assembleRelease` build passed for arm64-v8a in 12m10s using the existing
external keystore. `apksigner`, `aapt2`, `zipalign` and embedded-bundle checks passed: package
`com.retailcashsupplies.mobile`, version 1.0.0, target SDK 36, production API URL present and no
localhost API URL. The 29,815,299-byte APK is saved at
`mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` (SHA-256
`16CF5B74B189B53B331C139A979F1A0FEE6F48E33744DF8839B861315DAE0FEF`). The build required a
same-volume temporary project and Expo's supported `expo.android.cmakeObjectPathMax=200` setting
to work around Windows path limits. No AAB or physical-device test was produced. No production
service, database, deployment configuration, Git remote or provider credentials were accessed or
changed.

Phase 5 remains locally release-prepared, not production-ready. Email, persistent media storage,
Atlas backup settings, production deployment and write-flow device QA each remain owner-approved
actions.

## Phase 6 — Staging integration and release readiness

Implemented locally. The backend now has opt-in Resend and Brevo transactional email adapters and
a signed Cloudinary product-image upload adapter. The development/test mock email outbox and local
image filesystem remain available. Production defaults keep email and image uploads disabled;
provider requests were tested only with mocked HTTP responses. The Cloudinary image URL was
verified to persist through the existing `Product.images` MongoDB field. No provider account,
credential, external service, production configuration or production data was used.

Added `documentation/PROVIDER_INTEGRATION.md` with current provider comparisons, configuration
requirements and recommendations, and `documentation/STAGING_ENVIRONMENT.md` with isolated
staging requirements, Atlas backup notes and a verification sequence. External staging was not
created: account/dashboard settings and the Atlas cluster tier are not available in this workspace,
and creation requires owner account access and explicit cost approval. No GitHub push or deployment
was performed.

Phase 6 verification: backend and frontend production builds passed; the backend API suite passed
**105/105** against a fresh loopback-only test database, including mocked Resend/Brevo calls,
sanitized provider errors, server-side Cloudinary signature generation and remote image URL
persistence. Frontend tests passed **3/3**, mobile unit tests passed **6/6**, both mobile
TypeScript checks passed, and all four npm audits reported zero vulnerabilities. The signed Phase
5 APK's embedded production API URL was verified, but not contacted; SHA-256:
`16CF5B74B189B53B331C139A979F1A0FEE6F48E33744DF8839B861315DAE0FEF`.
Local browser QA returned HTTP 200 on 27 public/auth route-viewport combinations and 9
authenticated admin route-viewport combinations, all without horizontal overflow. Search,
comparison and an isolated local enquiry write/read through the admin desk passed. No authorized
Android device was attached. Provider-specific production delivery, external staging and
physical-device acceptance remain unverified and are release blockers.

## Phase 7 — Staging preparation and end-to-end release verification

No external staging resources or dashboard settings were changed. The checked-out branch matches
its remote-tracking commit, but the accumulated Phase 2–7 changes are uncommitted. No Render,
Vercel or Atlas dashboard was accessed, no Git push/deployment was performed, and no production
database was connected.

Added backend/frontend/mobile staging environment templates, a backend `APP_ENVIRONMENT=staging`
database-name guard, and a separate Android staging build profile. Staging refuses to connect
unless its MongoDB URI selects `retail_cash_supplies_staging`. `CLIENT_URL` remains the exact
Preview-origin CORS allow-list. The staging Android config uses
`com.retailcashsupplies.mobile.staging` while production keeps its existing app ID; its API-host
value is a placeholder that must be replaced only after staging is provisioned.

Moved the legacy product price update out of database startup. The explicit migration command is
restricted to loopback `_test` databases and was verified to refuse production mode before
connecting. The demo seeder remains limited to development/test and local MongoDB. The API suite
passed **113/113**, including staging CORS/health, database-target guards, actual isolated indexes
and no-startup-migration checks. Seed idempotency left 4 categories and 12 demo products with no
users or enquiries; backup/restore rehearsal passed **11/11**.

Phase 7 regression checks: backend build passed; frontend build and tests passed (16 routes,
3/3 tests); mobile typecheck and unit tests passed (6/6). Expo config checks show the staging
package is distinct and the production identifier unchanged. The Phase 5 APK signature, package,
version, architecture and production URL were reverified; no staging APK or physical-device
test is available. Additional manifest permissions need owner/dependency review before store
submission.

The 12-area acceptance matrix and outstanding release gates are documented in
`documentation/PROJECT_ACCEPTANCE_CHECKLIST.md`. External staging verification, Atlas review,
provider activation, physical-device QA, and all production operations remain pending.
