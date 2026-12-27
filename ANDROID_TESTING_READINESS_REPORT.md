# Android Testing Readiness Report

**Date:** 2026-12-23
**Scope:** Local Android debug/development testing preparation for the Expo mobile app (`mobile/`)
**No actions taken:** no deploy, no Play Store publish, no production/staging URL security weakening, no production data use, no MongoDB port exposure, no secrets exposed.

## Current config inspected
- `mobile/.env.example` (local emulator API): `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api`
- `mobile/.env.staging.example` (blank placeholder)
- `mobile/config/env.ts` **production/non-dev guard**: requires HTTPS and rejects localhost/private LAN/placeholder URLs when not in dev. (Unchanged.)
- `mobile/app.config.ts`: staging uses separate app name/slug/package/bundle id (`*.staging`) when `APP_ENVIRONMENT=staging`. (Unchanged.)
- `mobile/eas.json`: development profile uses `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api`; preview/production use Render HTTPS; staging profile is placeholder `https://<SET_STAGING_API_HOST>/api`.
- `mobile/package.json` scripts: `start`, `android`, `ios`, `web`, `typecheck`, `test`, `lint`.
- `documentation/ANDROID_RELEASE_GUIDE.md`: existing local Gradle/EAS guidance.
- `mobile/android/` exists locally with `gradlew.bat` and `keystore.properties` present (existing local artifact; not modified).

## Safe local Android debug/development preparation

### Prerequisites (local machine)
- Node.js/npm installed.
- Android Studio / Android SDK + platform tools (`adb`), JDK 17+.
- Android emulator (AVD) or physical Android device with USB debugging.
- Backend running locally on port 5000 (local MongoDB only).
- Do **not** expose MongoDB port 27017 to network.

### 1) Start backend locally (isolated local DB)
Use a local/dev DB URI in `backend/.env` (or shell env) pointing to local MongoDB only, e.g.:
- `MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_supplies_local_demo`
- `NODE_ENV=development` / `APP_ENVIRONMENT=development`
- `CLIENT_URL=http://localhost:3000` (and LAN frontend origin only if needed for web testing)

Start:
```powershell
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
npm run dev:backend
```
Backend health (on laptop): `http://localhost:5000/api/health/ready`

### 2) Mobile env for local debug (do not commit .env)
Create/update `mobile/.env` from `mobile/.env.example` with one of the API URLs below.

## Correct API URL by testing method

| Method | `EXPO_PUBLIC_API_URL` | Notes |
|---|---|---|
| Android Emulator (AVD) + backend on same Windows machine | `http://10.0.2.2:5000/api` | Android emulator maps `10.0.2.2` to host machine localhost. Recommended for emulator. |
| Physical Android phone via USB (adb reverse) | `http://127.0.0.1:5000/api` | Requires `adb reverse`; phone reaches laptop's localhost through USB tunnel. Keeps traffic off Wi-Fi. |
| Physical Android phone via trusted Wi-Fi (same network) | `http://<LAPTOP-LAN-IP>:5000/api` (example `http://192.168.1.50:5000/api`) | Laptop and phone must be on same trusted private network. Use only for development debug; do not use public Wi-Fi. |
| iOS simulator (if used) | `http://localhost:5000/api` | Not Android; included for completeness. |
| Production/staging builds | HTTPS public API URL only | Existing guard blocks HTTP/local/private URLs outside dev. Do not weaken. |

## How to connect phone and laptop

### Option A — USB (preferred, no Wi-Fi exposure)
1. Enable Developer Options + USB debugging on Android phone.
2. Connect USB cable; accept debugging prompt.
3. Confirm device: `adb devices` (should show device as `device`, not `unauthorized`).
4. Start backend on laptop (`localhost:5000`).
5. Reverse ports:
   ```powershell
   adb reverse tcp:5000 tcp:5000
   adb reverse tcp:8081 tcp:8081
   ```
6. Set `mobile/.env`: `EXPO_PUBLIC_API_URL=http://127.0.0.1:5000/api`
7. Start Metro / debug app:
   ```powershell
   cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies\mobile"
   npx expo start
   ```
   or `npm run android` with emulator/device selected.

### Option B — Trusted Wi-Fi (same private network)
1. Connect laptop and phone to same trusted private Wi-Fi (not public).
2. Find laptop LAN IP (e.g. `ipconfig` -> IPv4 Address). Use only private LAN IP.
3. Ensure Windows Firewall allows inbound TCP 5000 **only on Private profile** for Node/backend process if needed. Do not open MongoDB 27017.
4. Set `mobile/.env`: `EXPO_PUBLIC_API_URL=http://<LAPTOP-LAN-IP>:5000/api`
5. Start backend bound to localhost as currently configured; if phone cannot reach it, run backend so it listens on network interface required for dev **without exposing MongoDB** (backend already listens on `0.0.0.0` per `server.ts` — only open firewall for port 5000 on Private network if required).
6. Start Expo and scan/open on device.

## Android debug run commands (local)
```powershell
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies\mobile"
npm install
# ensure mobile/.env has correct local dev EXPO_PUBLIC_API_URL
npx expo start --clear
# or for Android target:
npm run android
```
For native debug build with Gradle (if needed): use Android Studio / `gradlew` debug tasks per existing project setup; do not use release signing for local debug.

## Checks executed in this Phase 8D
- `npm --prefix mobile run typecheck` — PASS.
- `npm --prefix mobile test` — PASS (6/6).
- `npm --prefix mobile run lint` — PASS with 0 errors, 14 existing warnings.
- `node .\node_modules\expo\bin\cli export --platform android --output-dir .expo-export-check` — PASS (Android bundle exported). This confirms JS bundle/export health but is **not** a device install/runtime test.

## Blockers / not claimed
- **No connected/authorized Android device observed** in this session (`adb devices` not re-run as a device claim; prior audit noted none). Physical device runtime test **not executed**.
- **Emulator runtime not executed** (no emulator launched/verified here).
- **No APK installed/launched on device** in this phase.
- USB/Wi-Fi connectivity steps are documented but **not proven on hardware**.
- Any firewall change is environment-specific and was not applied.

## Security/safety confirmations
- Production/staging URL validation in `mobile/config/env.ts` unchanged.
- Staging profile still uses placeholder HTTPS URL.
- No production data used.
- MongoDB port 27017 must not be exposed; only API port 5000 may be reachable on trusted private network for device testing.
- No Play Store publish, no release build pointed at unverified backend.
