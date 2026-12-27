# Phase 8N Repository and Secret Safety Report

Date: 2026-12-25
Branch: `continue/mobile-phases-2-7` @ `a9758b1` (unchanged)

## Commands/evidence (no secret values printed)
- `git ls-files` (177 tracked files) checked for tracked env/secret/key/material names.
- `git status --porcelain=v1` (147 non-ignored changed path entries at Phase 8N start; 154 after adding 7 local audit reports) and `git status --porcelain=v1 --ignored` for ignored local files.
- `git check-ignore -v` for representative local-sensitive files.
- Tracked-file pattern scan for MongoDB URIs/private keys/AWS key prefix/Google API key prefix/live-token markers (path+type only).

## Findings
| Check | Result | Evidence (path/type only) |
|---|---|---|
| Tracked real `.env` files | PASS (none) | Tracked env files are examples only: `backend/.env.example`, `frontend/.env.example`, `mobile/.env.example`. Untracked templates: `backend/.env.staging.example`, `frontend/.env.staging.example`, `mobile/.env.staging.example` (placeholders). |
| Tracked JWT secrets / prod DB URI / private keys / signing credentials | PASS (none found) | No tracked `.env`, no tracked keystore/key/cert. Pattern hits were placeholders/local-test fixtures: Atlas URI template `DEPLOYMENT_GUIDE.md:109` (`<user>:<password>`), localhost URIs in docs/examples, redaction test string in `backend/src/scripts/testApi.ts` (synthetic `user:secret@host` fixture). |
| Customer/vendor data / DB dumps tracked | PASS (none tracked) | No tracked `.sql/.dump/.bson/.archive`. Ignored local `mongodb_data/storage.bson` exists locally (114B) and is ignored by root `.gitignore`. |
| APK/AAB tracked | PASS (none tracked) | Ignored local `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` (29,815,299B) ignored by `mobile/.gitignore:/releases/`. |
| Tracked build outputs | PASS | No tracked `backend/dist`, `frontend/.next`, `frontend/.test-build`, `mobile/.test-build`, `mobile/.expo` artifacts. |
| Untracked generated local artifacts | CAUTION | Untracked `mobile/.expo-export-check/` (47 generated Android export files) and ignored build dirs are local-only and excluded from release scope (see `PHASE_8N_RELEASE_SCOPE_MANIFEST.md`). Do not commit/copy. |
| Frontend-exposed env vars | PASS (public-only) | `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`/`NEXT_PUBLIC_VERCEL_URL`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_APP_NAME` only. No server secret uses `NEXT_PUBLIC_`. |
| Sensitive info in docs | PASS with caution | Docs contain localhost/example URIs and operational placeholders; no real credentials/keys found. Keep future edits from embedding real hosts/secrets. |
| Local prod-API config accidental staging/build risk | CAUTION | Ignored `frontend/.env.local` exists locally (128B) and is production-API oriented per prior Phase 8L context; it is not tracked. Risk: local dev/build may target prod if not overridden. Mitigation: never commit; always set explicit staging `NEXT_PUBLIC_API_URL` for staging/local-isolated runs; Vercel Preview must set staging env explicitly. |
| Ignored local sensitive files (names/metadata only) | Present, ignored | `backend/.env` (300B), `frontend/.env.local` (128B), `mobile/.env` (45B), `mobile/android/keystore.properties` (161B), `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` (29,815,299B), `mongodb_data/storage.bson` (114B), plus ignored build dirs. No deletions/changes made. |

## Ignored-file safety notes
- `.gitignore` covers `.env*` (examples excepted), keystore/signing material, mobile `/releases/`, `/android`, build outputs, `mongodb_data/`.
- `git status --ignored` emitted Windows "Filename too long" warnings under nested `mobile/node_modules/...`; ignored total reported 15 entries, 11 non-node_modules (includes expected local env/build/release/data dirs). No unexpected tracked sensitive file identified.

## Conclusion
Repository secret safety checks pass for tracked content. Residual risk is operational: dirty worktree, local ignored prod-pointing frontend env file, and local signing/material files must remain excluded from any future release scope.
