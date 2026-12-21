# Testing and QA Report

Last updated: 2026-12-01
Branch: `continue/mobile-phases-2-7`

All automated results below were re-run in this work session. Commands are PowerShell from the
repository root; direct binaries are used because the repository path contains spaces and `&`,
which breaks `npx`/shell wrappers.

## Automated results

| Check | Command | Result |
|---|---|---|
| Backend TypeScript | `node "backend\node_modules\typescript\bin\tsc" --noEmit -p "backend\tsconfig.json"` | PASS |
| Backend build | `npm --prefix backend run build` | PASS (`backend/dist/server.js` emitted) |
| Backend API suite | Set `NODE_ENV=test` and a local `MONGODB_URI` ending in a dedicated `test` database; then `cd backend; npm run test:api` | **50 passed, 0 failed** (exit 0) |
| Demo seed idempotency | Run `npm run seed` twice against a fresh local test database | PASS (4 categories, 12 demo products) |
| Demo seed conflict protection | Seed a non-demo record with a conflicting `MOCK-*` SKU, then run the seed | PASS (seed refused; vendor record unchanged) |
| Demo seed production guard | API test invokes seed guard with production mode and a remote MongoDB URI | PASS (both rejected before connection) |
| Frontend production build | `npm --prefix frontend run build` | PASS (all routes compiled) |
| Mobile app TypeScript | `node "mobile\node_modules\typescript\bin\tsc" --noEmit -p "mobile\tsconfig.json"` | PASS |
| Mobile test TypeScript | `node "mobile\node_modules\typescript\bin\tsc" --noEmit -p "mobile\tsconfig.test.json"` | PASS |
| Mobile unit tests | `npm --prefix mobile test` | **5 passed, 0 failed** |
| Mobile lint | `npm --prefix mobile run lint` | 0 errors, 14 warnings (`react-hooks/set-state-in-effect`) |
| Expo config | `cd mobile` then `node ".\node_modules\expo\bin\cli" config --type public` | PASS |
| Expo Doctor | `cd mobile` then `npm exec --yes --package expo-doctor -- expo-doctor` | **20/20 checks passed** |
| Android production export | `cd mobile` then `node ".\node_modules\expo\bin\cli" export --platform android --output-dir ...` | PASS (1274 modules, Hermes bundle ~3.1 MB) |
| Secrets scan | grep mobile sources for `MONGODB_URI`, `JWT_SECRET`, admin credentials | No matches |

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
cd backend
npm run test:api
```

The suite creates temporary users, enquiries and categories and removes them afterwards. Its
connection safety guard blocks production mode, remote hosts and non-test database names.
The demo seed has a separate local-only guard and never deletes users or enquiries.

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

## Backend API coverage (50 tests)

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

## Mobile unit tests (5 tests)

1. Production API URL validation rejects missing values, placeholders, HTTP, localhost and
   private LAN ranges.
2. India market validators match the backend contract (phone, PIN, GSTIN, states).
3. INR and address formatters follow `en-IN` conventions.
4. Comparison builder handles heterogeneous specifications and marks differences.
5. API client enforces HTTPS in production, retries transient GET failures and never retries
   POST mutations.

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
| Physical Android device testing over 4G/5G and external Wi-Fi | No device/build available in this environment |
| iOS device testing | Requires macOS/EAS build and an Apple account |
| EAS preview APK / production AAB | No EAS account, project link or signing credentials; real Render URL unknown |
| Store submission | Requires stakeholder approval and Play Console access |
| Load/performance testing | Out of scope for this milestone |

## Manual device test checklist (for the next session)

1. Install the preview APK on a physical Android device.
2. On mobile data only, browse categories, search, open a product and submit an enquiry as a guest.
3. Register, verify login persists after force-closing and reopening the app.
4. Submit an authenticated enquiry with a product; confirm it appears in My Enquiries and the
   detail screen shows status history without admin notes.
5. Edit the business profile (name, company, phone, state, city, PIN, address, GSTIN) and confirm
   invalid values are blocked client-side and server-side.
6. Compare four products, attempt a fifth and confirm the limit message.
7. Turn on airplane mode: confirm offline banners and friendly errors; reconnect and confirm
   the session revalidates.
8. Wait for the token to expire (or invalidate it server-side) and confirm the re-authentication
   banner and sign-out flow.
9. Open Settings and confirm API status is connected and no local/LAN URL is shown.
10. Repeat steps 2–9 on an unrelated external Wi-Fi network.
