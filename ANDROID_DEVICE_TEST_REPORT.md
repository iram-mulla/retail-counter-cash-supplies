# Android Device Test Report

**Date:** 2026-12-23
**Tester mode:** automated prep + local command checks only (no physical device available)
**Project:** `E:\Ricoz\Retail Counter & Cash Handling  Supplies` (unchanged; not moved/renamed)

## Summary (important)
- **Physical-device testing: NOT PERFORMED / NOT PASSED.** No Android phone was connected (`adb devices` returned no attached devices).
- A local debug build attempt was made safely (using temporary `subst` drive mapping). Build did **not** complete due to path-root mismatch in RN codegen when using mapped drive over a repo with spaces/`&`; see blocker.

## Environment checks (actual)
- ADB: `C:\Users\IRAM\AppData\Local\Android\Sdk\platform-tools\adb.exe` (present)
- `adb devices` (actual): no devices attached.
- Android SDK: present (`C:\Users\IRAM\AppData\Local\Android\Sdk`).
- JDK: `C:\Program Files\Eclipse Adoptium\jdk-21.0.11.10-hotspot` present.
- Local MongoDB: `127.0.0.1:27017` reachable (localhost only). Port 27017 not exposed.
- Existing production APK preserved: `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` (29,815,299 bytes) — untouched.

## Safe debug build attempt (actual)

### Why `subst` was attempted
Project path contains spaces and `&`, which the Android/Expo/Gradle/CMake/Ninja toolchain mishandles on Windows. I used a temporary drive mapping (no project move/rename):
```powershell
subst S: "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
```

### Command attempted
```powershell
cd S:\mobile\android
$env:ANDROID_HOME = (Join-Path $env:LOCALAPPDATA 'Android\Sdk')
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:JAVA_HOME = 'C:\Program Files\Eclipse Adoptium\jdk-21.0.11.10-hotspot'
$env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:5000/api'   # local dev for USB+adb reverse
$env:NODE_ENV = 'development'
.\gradlew.bat :app:assembleDebug --no-daemon -PreactNativeArchitectures=arm64-v8a "-Dorg.gradle.project.expo.android.cmakeObjectPathMax=200"
```

### Result
- **FAILED** during `:react-native-screens:generateCodegenSchemaFromJavaScript`.
- Error: `this and base files have different roots: S:\mobile\node_modules\@react-native\codegen\lib\cli\combine\combine-js-to-schema-cli.js and E:\Ricoz\Retail Counter & Cash Handling  Supplies\mobile\node_modules\react-native-screens\android.`
- Cause: mapped drive (`S:`) mixed with real path (`E:`) for node_modules/codegen inputs in this RN/Gradle setup.
- Debug APK was **not produced** (`mobile/android/app/build/outputs/apk/debug` not present).

### Cleanup
- `subst S: /D` executed (mapping removed).

## Blocker / safe alternatives (not executed)
1. **Physical short-path copy build** (as existing Android release guide already documents): copy repo to `C:\rcs-build` (no spaces/`&`) and build there. This copies files but does not move/rename the real project. **Do not copy secrets unnecessarily; keep keystore outside Git; do not copy production `.env` values into debug build.**
2. **Run Metro + Expo dev client / Expo Go flow** where supported (requires compatible dev client and device). Native debug APK still needs native build.
3. Fix path-root mismatch by building entirely from one canonical path (short physical path) rather than `subst` over original long path.

I did not perform the short-path copy build automatically because it duplicates the workspace (disk/time) and should be done with explicit operator awareness; no destructive action was taken.

## Physical device test instructions (exact commands) — run when phone is connected

### A. Connect and verify device
```powershell
# 1) Connect phone by USB, enable Developer Options + USB debugging, accept RSA prompt
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" devices -l
# Expected: <serial> device ...
```

### B. Start local backend (isolated local DB, synthetic data)
```powershell
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
# Use local .env with local MongoDB only, e.g.:
# MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_supplies_local_demo
# NODE_ENV=development APP_ENVIRONMENT=development
# EMAIL_PROVIDER=mock PRODUCT_IMAGE_PROVIDER=local
npm run dev:backend
# Verify:
# Invoke-RestMethod http://localhost:5000/api/health/ready
```

### C. USB reverse (recommended; no Wi-Fi exposure)
```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:5000 tcp:5000
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse tcp:8081 tcp:8081
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" reverse --list
```
App API URL for this mode: `http://127.0.0.1:5000/api` (inside phone reaches laptop via adb reverse).

### D. Install debug APK (after successful build)
```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" install -r "E:\Ricoz\Retail Counter & Cash Handling  Supplies\mobile\android\app\build\outputs\apk\debug\app-debug.apk"
```

### E. Launch
```powershell
& "$env:LOCALAPPDATA\Android\Sdk\platform-tools\adb.exe" shell monkey -p com.retailcashsupplies.mobile -c android.intent.category.LAUNCHER 1
```

### F. If using trusted Wi-Fi instead of USB
- Use laptop LAN IP: `EXPO_PUBLIC_API_URL=http://<LAPTOP-LAN-IP>:5000/api`
- Same private network only. Allow Windows Firewall inbound TCP 5000 on **Private** profile only.
- **Never expose MongoDB 27017.**

## Workflow checklist to execute on real device (NOT executed)
- [ ] App launches (cold start)
- [ ] Registration with synthetic user (local DB only)
- [ ] Login / logout
- [ ] Catalogue loads
- [ ] Product search
- [ ] Product details
- [ ] Product comparison
- [ ] Customer enquiry submission
- [ ] Profile view/update
- [ ] Error handling / loading / offline-network behavior

## Evidence status
| Item | Status |
|---|---|
| ADB installed | PASS (verified) |
| Device detected | FAIL/BLOCKED (no device connected) |
| Backend connectivity from device | NOT TESTED |
| Correct dev API URL configured | PREPARED (`http://127.0.0.1:5000/api` for USB reverse) |
| Debug APK built | BLOCKED (build failed due path-root mismatch with subst) |
| APK installed | NOT TESTED |
| App launched | NOT TESTED |
| Workflows | NOT TESTED on device |

**No physical-device test was claimed as passed.**
