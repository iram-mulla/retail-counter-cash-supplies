# Phase 8I Android Build Report

Date: 2026-12-24
Branch: `continue/mobile-phases-2-7` (dirty/pre-existing work preserved)

## Result: DEBUG APK BUILT SUCCESSFULLY (independent short-path temp workspace)

| Field | Value |
|---|---|
| APK path | `C:\b\android\app\build\outputs\apk\debug\app-debug.apk` |
| Package / applicationId | `com.retailcashsupplies.mobile` |
| Variant / build type | `debug` |
| versionName / versionCode | `1.0.0` / `1` |
| minSdkVersionForDexing | `24` |
| Size | `181,277,848` bytes (172.9 MiB) |
| SHA-256 | `1745F118B35965209FAC905912169F1E7B68CEAF981326812CEFD5C5B635461D` |
| Build command | `.\gradlew.bat assembleDebug --console=plain --no-daemon` |
| Build env | `APP_ENVIRONMENT=development`, `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api`, `CI=1` |
| Build outcome | `BUILD SUCCESSFUL in 10m 12s` (351 actionable tasks: 131 executed, 220 up-to-date) |
| Build workspace | `C:\b` (independent short-path copy, outside original project) |

## Isolation and safety
- Source copied from `mobile/` into `C:\b` with **its own independent `npm install` / `C:\b\node_modules`** (no junction to the original project's `node_modules`).
- Excluded from the temp workspace: `.git`, original `node_modules`, `.expo`, `.next`, `.gradle`, `.cxx`, `build` outputs, and all env/secret files (`.env`, `.env.local`, etc.). Only `.env.example` / `.env.staging.example` were copied.
- `C:\b\android\local.properties` was created in the temp workspace only, containing solely `sdk.dir=C:\Users\IRAM\AppData\Local\Android\Sdk`.
- Lockfile, Expo SDK (`58.0.0`), React Native, and Gradle/AGP versions preserved from the project; no dependency or version changes in the repository.
- APK content scan (`assets/*`, `res/raw/*`, `classes*.dex`): only the expected dev-emulator API string `10.0.2.2` in `classes.dex`; **no** `JWT_SECRET`, `MONGODB_URI`, `mongodb+srv`, `onrender.com`, or API key tokens found.
- Existing production APK untouched: `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` (29,815,299 bytes, LastWriteTime `2026-12-22 01:31:30`). No production APK was replaced or modified.
- No repo source/build files were modified to enable this build; `-DCMAKE_OBJECT_PATH_MAX=128` was applied only to `C:\b\android\app\build.gradle` in the temp workspace.

## Windows path blockers encountered and resolved (temp workspace only)
1. **Phase 8H baseline (original long path + junction):** `:react-native-screens:buildCMakeDebug[arm64-v8a]` resolved the original path containing `&`, failing with `clang++: error: no such file or directory` / `'_Cash_Handling__Supplies' is not recognized`. Build failed in 22m 30s. Do not repeat.
2. **Phase 8I first short path (`C:\rcs-build\independent`):** independent `node_modules`, but CMake/Ninja object path reached 339 chars (relative 265) and failed with `Filename longer than 260 characters` on `safeareacontext` codegen `.cpp.o`. Build failed in 5m 47s.
3. **Phase 8I shorter path (`C:\b`):** initial failure from stale autolinking config pointing back to the original `E:\Ricoz\...` path (`this and base files have different roots`). Cleared generated `build/`, `app/build/`, `app/.cxx/`, `.gradle/` in `C:\b` and regenerated from local `C:\b\node_modules`.
4. **Remaining Windows MAX_PATH in CMake:** `ninja: error: mkdir(safeareacontext_autolinked_build/.../ComponentDescriptors.cpp.o)` with full path 260 chars. Added `-DCMAKE_OBJECT_PATH_MAX=128` to the temp `C:\b\android\app\build.gradle`; CMake still emitted hashed paths above 128 chars for `safeareacontext`, so only the two long codegen packages (`react-native-safe-area-context`, `react-native-screens`) were moved to `C:\n` and `C:\s` and linked back with **internal junctions inside the temp workspace** (`C:\b\node_modules\...` -> `C:\n`, `C:\s`). This keeps CMake/Ninja canonical paths short with zero link to the original project, yielding the successful build above.

## Physical device status
- `adb devices` returned `List of devices attached` with **no connected devices**.
- **No physical Android device testing was performed** (no install/launch/login/catalogue/enquiry/compare/profile/deep-link verification on hardware). The debug APK exists in the temp workspace and remains available for a manual device pass.

## Recommended durable path for future Android builds
- For local Windows builds, use a short independent workspace path (or WSL2/Linux) with `ANDROID_HOME`/`sdk.dir` and `CMAKE_OBJECT_PATH_MAX` configured; do not build from the long `&`-containing project path or junction `node_modules` to it.
- Alternatively build via EAS/CI on Linux to eliminate Windows MAX_PATH/CMake path limitations, then validate on a real Android device.
