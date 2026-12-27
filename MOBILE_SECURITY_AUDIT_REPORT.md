# Mobile Security Audit Report

**Date:** 2026-12-23
**Scope:** `mobile/` (Expo / React Native app) dependency audit and safe remediation
**Constraint:** No `npm audit fix --force`, no Expo/React Native version changes, no Android build-config changes, no commits/pushes.

## Commands run (inspection)
- `git status --short | Select-Object -First 20` (confirmed dirty pre-existing worktree preserved)
- `npm --prefix mobile audit --omit=dev`
- `npm --prefix mobile audit`
- `npm --prefix mobile ls plist simple-plist xcode @expo/config-plugins @expo/cli expo`
- `npm --prefix mobile explain plist`
- `npm view plist version` / `npm view simple-plist version`

## Audit findings (before fix)

`npm audit --omit=dev` and `npm audit` reported the same result: **12 high severity vulnerabilities** (all the same advisory chain).

| # | Affected package | Installed version | Severity / Advisory | Prod or dev/build-tool? | Introducing dependency chain | Actual impact on this project | Safe compatible upgrade |
|---|---|---:|---|---|---|---|---|
| 1 | `plist` | 3.1.1 | High — GHSA-rwwr-mcmf-whxp "plist has uncontrolled recursion in its binary property-list parser" (CVE/OSV advisory via GitHub) | **Build/config tooling (transitive)**. Declared in lockfile under Expo config toolchain; not a runtime app dependency imported by app code. | `expo-splash-screen@58.0.15` -> `@expo/config-plugins@58.0.14` -> `xcode@4.0.0` -> `simple-plist@1.3.1` -> `plist@^3.0.5` (also reachable via `expo@58.1.4` / `@expo/cli` / `@expo/config` / `@expo/prebuild-config` / `@expo/inline-modules` / `@expo/metro-config`) | **Low practical runtime impact for this Android app.** `plist` is used by Expo/iOS config tooling (`xcode`/`simple-plist`) when parsing binary property lists during config/prebuild/CLI workflows. It is not bundled into the React Native Android JS runtime and is not used by the app's customer/admin workflows. Exploitation would require processing a malicious binary plist through the affected local toolchain (local dev/build supply-chain/context), not a remote mobile-app user input path. | Yes (targeted). `plist@6.0.1` is available. Applied as npm override (see below). Upstream clean fix would require Expo toolchain packages to bump `simple-plist`/`xcode` dependency chain. |
| 2 | `simple-plist` | 1.3.1 | High (via vulnerable `plist`) | Build/config tooling (transitive) | `xcode@4.0.0` -> `simple-plist@^1.3.1` | Same as above; wrapper around `plist`. No Android runtime impact. | No direct safe package bump applied; resolved by overriding `plist` to patched 6.0.1. |
| 3 | `xcode` | 4.0.0 | High (via `simple-plist`/`plist`) | Build/config tooling (transitive) | `@expo/config-plugins@58.0.14` -> `xcode@^4.0.0` | Same as above; iOS project/config manipulation tool used by Expo config plugins. Not used in Android runtime. | No direct bump applied; transitive vulnerability cleared by `plist` override. |
| 4 | `@expo/config-plugins` | 58.0.14 | High (transitive via `xcode`) | Build/config tooling (Expo) | Direct dep of `expo@58.1.4`, `expo-splash-screen@58.0.15`, `@expo/cli`, `@expo/config`, `@expo/prebuild-config`, `@expo/inline-modules` | Build-time config plugin system. No app-runtime exploit path identified. | No version change; keep within Expo SDK 58-compatible set. Cleared by `plist` override. |
| 5 | `@expo/cli` | 58.1.26 | High (transitive) | Build/dev CLI tooling | `expo@58.1.4` -> `@expo/cli@^58.1.26` | Local CLI/build tooling only; not shipped in mobile app bundle. | No version change; cleared by `plist` override. |
| 6 | `expo` | 58.1.4 | High (transitive) | App framework package (declared dependency) but vulnerability is transitive through CLI/config toolchain | Root mobile dependency (`expo@~58.1.4`) | No direct runtime vulnerability in Expo itself per advisory; audit flag is due to vulnerable transitive config-tooling dependency. | No Expo version change (would be risky/incompatible). Cleared by `plist` override. |
| 7 | `@expo/config` | 58.0.13 | High (transitive) | Build/config tooling | `expo`, `@expo/cli`, `@expo/metro-config`, `@expo/prebuild-config`, `@expo/local-build-cache-provider` | Config loading only; no runtime app impact. | No version change; cleared by `plist` override. |
| 8 | `@expo/local-build-cache-provider` | 58.0.13 | High (transitive) | Build tooling | `expo@58.1.4` | Local build cache provider only. | No version change; cleared by `plist` override. |
| 9 | `@expo/metro-config` | 58.0.28 | High (transitive) | Build/dev bundling tooling | `expo`, `@expo/cli` | Metro bundling config only; not runtime. | No version change; cleared by `plist` override. |
| 10 | `@expo/inline-modules` | 0.2.11 | High (transitive) | Build/dev tooling | `@expo/cli` | CLI bundling/config tooling only. | No version change; cleared by `plist` override. |
| 11 | `@expo/prebuild-config` | 58.0.21 | High (transitive) | Build/prebuild tooling | `@expo/cli` | Prebuild/config generation only. | No version change; cleared by `plist` override. |
| 12 | `expo-splash-screen` | 58.0.15 | High (transitive via config-plugins) | Declared runtime package (splash screen) with vulnerable transitive build/config dependency | Root mobile dependency (`expo-splash-screen@~58.0.15`) | Splash-screen runtime module itself not identified as vulnerable by this advisory; the flag is due to transitive `@expo/config-plugins` -> `xcode` -> `simple-plist` -> `plist`. No user-facing runtime exploit path identified. | No package version change; cleared by `plist` override. |

## Remediation applied (safe / non-breaking)

### Change
- **File:** `mobile/package.json`
- **Change:** added npm override `"plist": "6.0.1"` under existing `overrides` (kept existing `cross-spawn`/`minimatch` overrides unchanged).
- **Why safe:** targets only the vulnerable transitive package; does not change Expo SDK, React Native, React, or Android native config. `plist@6.0.1` is the patched upstream major release.
- **Why not `npm audit fix --force`:** audit suggested `expo@46.0.21` (breaking/downgrade) which is incompatible and unacceptable.

### Install/update commands used
- `npm --prefix mobile install --package-lock-only` (lockfile resolution check) — completed, reported 0 vulnerabilities.
- `cd mobile; npm install` — updated local node_modules to apply override (`added 1 package, changed 1 package, and audited 769 packages`).

### Result after fix
- `npm --prefix mobile ls plist` => `plist@6.0.1 overridden` (under `simple-plist@1.3.1`).
- `npm --prefix mobile audit --omit=dev` => **found 0 vulnerabilities**.

## Post-fix verification (exact results)
- `npm --prefix mobile audit --omit=dev` — **PASS** (`found 0 vulnerabilities`).
- `npm --prefix mobile run typecheck` — **PASS** (`tsc --noEmit` exit 0).
- `npm --prefix mobile test` — **PASS** (`MOBILE UNIT TEST RESULTS: 6 PASSED, 0 FAILED`).
- `npm --prefix mobile run lint` — **PASS with existing warnings** (`0 errors, 14 warnings`; pre-existing warnings in tests/config/auth context; no new errors).
- Android export/build check (feasible without device): `cd mobile; node .\node_modules\expo\bin\cli export --platform android --output-dir .expo-export-check` — **PASS** (`Exported: .expo-export-check`, Android bundle `_expo/static/js/android/entry-*.hbc` produced).

## Residual risk / notes
- The `plist` override is a **targeted workaround** until Expo's upstream toolchain updates `simple-plist/xcode` dependency constraints. Future Expo SDK upgrades should be evaluated with compatibility testing.
- `plist@6.0.1` is a major version jump from 3.x; export succeeded and no Expo config/prebuild commands were required beyond export, but iOS prebuild workflows (not used for this Android-focused delivery) should be rechecked before iOS release work.
- No Android native build config files were changed.
- A local `.expo-export-check/` folder was generated during the export check (untracked build artifact). It was not deleted (to avoid deleting files) and should be cleaned/ignored by maintainer if desired.
