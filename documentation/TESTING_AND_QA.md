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
| Backend API suite | `cd backend` then `node "node_modules\ts-node\dist\bin.js" "src\scripts\testApi.ts"` | **44 passed, 0 failed** (exit 0) |
| Frontend production build | `npm --prefix frontend run build` | PASS (all routes compiled) |
| Mobile app TypeScript | `node "mobile\node_modules\typescript\bin\tsc" --noEmit -p "mobile\tsconfig.json"` | PASS |
| Mobile test TypeScript | `node "mobile\node_modules\typescript\bin\tsc" --noEmit -p "mobile\tsconfig.test.json"` | PASS |
| Mobile unit tests | `npm --prefix mobile test` | **5 passed, 0 failed** |
| Mobile lint | `npm --prefix mobile run lint` | 0 errors, 14 warnings (`react-hooks/set-state-in-effect`) |
| Expo config | `cd mobile` then `node ".\node_modules\expo\bin\cli" config --type public` | PASS |
| Expo Doctor | `cd mobile` then `npm exec --yes --package expo-doctor -- expo-doctor` | **20/20 checks passed** |
| Android production export | `cd mobile` then `node ".\node_modules\expo\bin\cli" export --platform android --output-dir ...` | PASS (1266 modules, Hermes bundle ~3.1 MB) |
| Secrets scan | grep mobile sources for `MONGODB_URI`, `JWT_SECRET`, admin credentials | No matches |

The backend suite requires a running MongoDB. The Windows MongoDB service needs elevation, so a
local `mongod` instance was used:

```powershell
New-Item -ItemType Directory -Force -Path "$env:LOCALAPPDATA\Temp\mongodb-test" | Out-Null
& "C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe" --dbpath "$env:LOCALAPPDATA\Temp\mongodb-test" --port 27017 --bind_ip 127.0.0.1 --quiet
```

The suite creates isolated test users/enquiries/categories and deletes them afterwards; it does
not touch production data.

> Dependency installs must be run **inside** each workspace (`cd mobile; npm install`), not with
> `npm --prefix mobile install` from the repository root. In this path, npm 10 can rewrite the
> workspace `package.json` and reintroduce a removed `file:..` self-dependency. `npm --prefix`
> is safe for running existing scripts (`test`, `lint`, `build`).

## Backend API coverage (44 tests)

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
