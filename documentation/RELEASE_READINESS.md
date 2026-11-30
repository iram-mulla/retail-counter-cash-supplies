# Release Readiness

Last updated: 2026-12-01
Branch: `continue/mobile-phases-2-7`
Backup branch: `backup/pre-phase-completion`

## Verdict

The mobile app, backend integration and automated verification are **code-complete for the
catalogue/enquiry milestone**. Store release is **not ready** because production configuration,
signing and physical-device validation are outstanding and require information or approval that
is not available in this environment.

No production deployment, database migration or store submission was performed.

## Phase summary

| Phase | Status | Evidence |
|---|---|---|
| 2 — Mobile setup | Complete | Expo SDK 58 + Expo Router + TypeScript; config valid; Expo Doctor 20/20 |
| 3 — Native UI | Complete | All screens implemented; Android production export succeeds |
| 4 — Backend integration | Complete | Three endpoints implemented; 44/44 API tests pass |
| 5 — Testing | Automated complete | Typecheck, lint, unit, API, builds and export pass; physical-device matrix pending |
| 6 — Android delivery | Configuration complete, build pending | `eas.json` profiles and identifiers ready; no EAS account/signing/real URL |
| 7 — Documentation | Complete | `documentation/` guides and this report |

## Completed and verified

- Native Expo Router app with onboarding, guest browsing, auth, catalogue, categories, search,
  product detail, comparison, enquiries, profile editing, settings and connectivity handling.
- Secure session storage (`expo-secure-store`); no secrets or database credentials in the bundle.
- Release URL guard rejects placeholders, HTTP, localhost and private LAN addresses.
- No cart, checkout, payment or order-tracking features were added.
- Existing Next.js frontend builds; existing Express backend builds and passes its suite.
- Existing MongoDB data untouched; integration tests use isolated temporary records.
- Root dependency cleanup: mobile/Expo packages no longer live in the root `package.json`; the
  circular `file:..` self-dependencies were removed from all workspaces.
- Legacy mobile prototype (`mobile/App.tsx`, `mobile/index.ts`, `mobile/src/`) preserved unused.
- Identifiers set to `com.retailcashsupplies.mobile` for Android and iOS.

## Required before release

| # | Item | Owner / input needed |
|---|---|---|
| 1 | Real Render HTTPS API URL ending in `/api` | Backend/deployment owner |
| 2 | Replace the placeholder in `mobile/eas.json` (preview + production) | Mobile owner |
| 3 | EAS account, `eas init` project link and signing credentials | Expo/Play Console owner |
| 4 | Build preview APK and production AAB; test installation | Mobile owner |
| 5 | Physical-device matrix on 4G/5G and external Wi-Fi | QA/mobile owner |
| 6 | Administrator-approved privacy policy, terms and company contact details | Stakeholder |
| 7 | Play Console listing, data-safety form and review | Stakeholder approval |
| 8 | Production MongoDB backup/restore rehearsal and monitoring | Backend owner |

The Render URL must be supplied, not guessed. `mobile/eas.json` deliberately contains
`https://<YOUR_RENDER_SERVICE>.onrender.com/api` as a visible, documented placeholder, and the
release URL validator will refuse to run with it.

## Explicit approvals required

- Production deployment (backend/frontend) and any live database change.
- Google Play submission and public release.
- Any future cart, checkout, payment or order-tracking scope.

## Rollback and safety

- Work is isolated on `continue/mobile-phases-2-7`; `backup/pre-phase-completion` marks the
  starting point (`f6ccd97`) for the pre-completion state.
- The mobile app is additive (`mobile/`); the website and backend remain the existing
  applications. Reverting the branch does not drop MongoDB data.
- Test data is created and deleted by `backend/src/scripts/testApi.ts`; production data is not
  modified by development commands.

## Known limitations / risks

- The real production API URL and EAS project do not exist in this repository, so the release
  path is untested end to end.
- Root and workspace lockfiles were regenerated after removing self-dependencies; mobile
  installation uses `--legacy-peer-deps` because Expo 58 currently resolves `react-dom@19.3.1`
  against `react@19.3.0`. A future Expo patch should align these versions.
- 14 lint warnings remain (`react-hooks/set-state-in-effect`) on async data-loading effects;
  they are advisory, not build failures.
- Legal/contact content is placeholder until supplied.
- Business-day response messaging and quotations remain manual processes, as designed.
