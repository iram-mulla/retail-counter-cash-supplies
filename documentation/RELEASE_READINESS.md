# Release Readiness

Last updated: 2026-12-01
Branch: `continue/mobile-phases-2-7`
Backup branch: `backup/pre-phase-completion`

## Verdict

The mobile app, backend integration and automated verification are **code-complete for the
catalogue/enquiry milestone**. The confirmed production URL is configured, a local release
keystore is in place, and a signed standalone APK/AAB can be produced without EAS.

Store release is **not ready** because the deployed Render backend predates the Phase 4 routes,
the production catalogue is empty, physical-device QA has not been performed, and business/legal
content is still provisional.

No production deployment, database write, push or store submission was performed.

## Phase summary

| Phase | Status | Evidence |
|---|---|---|
| 1 — Catalogue provenance and demo-data safety | Implemented locally | Demo source/availability UI, safe local-only seed and API-test database guards; 50/50 API tests pass |
| 2 — Mobile setup | Complete | Expo SDK 58 + Expo Router + TypeScript; config valid; Expo Doctor 20/20 |
| 3 — Native UI | Complete | All screens implemented; Android production export succeeds |
| 4 — Backend integration | Complete in code, **not deployed** | Three endpoints implemented; 50/50 API tests pass locally |
| 5 — Testing | Automated complete | Typecheck, lint, unit, API, builds and export pass; physical-device matrix pending |
| 6 — Android delivery | Local signed build configured | External keystore, production URL, standalone APK/AAB build |
| 7 — Documentation | Complete | `documentation/` guides and this report |

## Completed and verified

- Native Expo Router app with onboarding, guest browsing, auth, catalogue, categories, search,
  product detail, comparison, enquiries, profile editing, settings and connectivity handling.
- Secure session storage (`expo-secure-store`); no secrets or database credentials in the bundle.
- Confirmed public API: `https://retail-cash-backend.onrender.com/api`, used by release builds.
- Release URL guard rejects placeholders, HTTP, localhost and private LAN addresses.
- Release signing uses a keystore outside Git; credentials are not committed or logged.
- Android permissions are limited to `INTERNET` and `ACCESS_NETWORK_STATE`; overlay, vibration
  and legacy external-storage permissions are explicitly blocked.
- No cart, checkout, payment or order-tracking features were added.
- Existing Next.js frontend builds; existing Express backend builds and passes its suite.
- Production MongoDB data untouched; integration tests use an isolated temporary database.
- Demo records are clearly identified, availability is unverified, and seeding cannot target a
  remote MongoDB URI. Non-demo SKU conflicts are preserved and stop the seed.
- Legacy mobile prototype (`mobile/App.tsx`, `mobile/index.ts`, `mobile/src/`) preserved unused.
- Identifiers set to `com.retailcashsupplies.mobile` for Android and iOS.

## Release deliverables

| Artifact | Location | Status |
|---|---|---|
| Signed APK | `mobile/releases/Retail-Counter-Cash-Supplies-v1.0.0.apk` | See `documentation/ANDROID_RELEASE_GUIDE.md` and build log |
| Signed AAB | `mobile/releases/Retail-Counter-Cash-Supplies-v1.0.0.aab` | See `documentation/ANDROID_RELEASE_GUIDE.md` and build log |

Artifacts are Git-ignored and must be distributed outside the repository.

## Required before store release

| # | Item | Owner / input needed |
|---|---|---|
| 1 | Deploy the Phase 4 backend routes to Render (`main` currently lacks them) | Backend owner — explicit approval required |
| 2 | Seed the empty Atlas catalogue (4 categories and products) after a backup | Backend owner — explicit approval required |
| 3 | Physical-device matrix: home Wi-Fi, 4G/5G, unrelated external Wi-Fi, airplane mode | QA/mobile owner |
| 4 | Administrator-approved privacy policy, terms, company contacts, address and GSTIN | Stakeholder |
| 5 | Back up `%USERPROFILE%\rcs-release\release.keystore` and its password | Company owner |
| 6 | Play Console listing, data-safety form and review | Stakeholder approval |
| 7 | Production MongoDB monitoring, backup/restore rehearsal | Backend owner |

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

- The deployed backend is pre-Phase-4: `GET /api/enquiries/my/:id` and `PATCH /api/auth/me`
  return the global 404, so enquiry detail and profile editing cannot work against production
  until the backend is redeployed.
- The Atlas catalogue has 0 categories and 0 products, so production browsing shows empty states.
- No physical Android device was attached; only automated checks and an emulator (if available)
  were used.
- 14 lint warnings remain (`react-hooks/set-state-in-effect`) on async data-loading effects;
  they are advisory, not build failures.
- Mobile installation uses `--legacy-peer-deps` because Expo 58 resolves `react-dom@19.3.1`
  against `react@19.3.0`. A future Expo patch should align these versions.
- Legal/contact content is placeholder until supplied.
- Business-day response messaging and quotations remain manual processes, as designed.
