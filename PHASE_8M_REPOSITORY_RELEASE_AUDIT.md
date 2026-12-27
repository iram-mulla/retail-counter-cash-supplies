# Phase 8M Repository Release Audit

Date: 2026-12-25
Branch: `continue/mobile-phases-2-7` (tracks `origin/continue/mobile-phases-2-7`; local worktree ahead in uncommitted changes)
HEAD: `a9758b1`
Initial worktree snapshot (before Phase 8M edits): `C:\Users\IRAM\AppData\Local\Temp\opencode\phase8m-initial-status.txt` (143 entries: 0 staged, 74 tracked modified, 0 tracked deleted, 119 untracked)

## Scope and safety
- Read-only audit + fresh local regressions on isolated test DBs/synthetic data.
- No commits/pushes/PRs/merges/rebases/tags/releases; no destructive Git; no deploy/provisioning; no production DB/data access; no secret values printed.
- Small source-confirmed doc correction applied: `PHASE_8J_STAGING_HANDOVER_GUIDE.md` updated to align stale Render build / proxy / mobile profile notes with current source (`backend/package.json` build:render, `documentation/STAGING_ENVIRONMENT.md`, `mobile/eas.json`, `mobile/app.config.ts`, `mobile/android/app/build.gradle`).

## Repository file classification (evidence-based)

### Tracked files (177)
- Source/config: backend `src/**`, frontend `app/**`/`components/**`/`context/**`/`lib/**`/`middleware.ts`, mobile `App.tsx`/`app/**`/`components/**`/`config/**`/`context/**`/`lib/**`/`services/**`, manifests (`package.json` files, `mobile/app.json`, `mobile/app.config.ts`, `mobile/eas.json`, `mobile/tsconfig*.json`, `mobile/babel.config.js`, `mobile/eslint.config.mjs`).
- Docs/runbooks: `README.md`, `DEPLOYMENT_GUIDE.md`, `DATABASE_SCHEMA.md`, `PROJECT_RUN_GUIDE.md`, testing/deployment/planning reports, `documentation/*` (including `STAGING_ENVIRONMENT.md`, `DATABASE_BACKUP_RECOVERY.md`, `PROVIDER_INTEGRATION.md`, `ANALYTICS_MONITORING_POLICY.md`, Android release guide), `FINAL_SIR_21_POINT_STATUS.md`, Phase 8A-8L reports.
- Tests/fixtures (synthetic): `backend/src/scripts/testApi.ts`, `backend/src/scripts/testDatabaseBackup.ts`, `frontend/tests/*.test.ts`, `mobile/tests/unit.test.ts`, `mobile/tests/QA_CHECKLIST.md`.
- Env examples (tracked, placeholders only): `backend/.env.example`, `frontend/.env.example`, `mobile/.env.example`.
- Build/generated tracked source: none indicating secrets; `backend/src/**` is source (TS). No tracked APK/AAB/keystore/.pem/.p12/.jks/.sql/.dump/.bson/archive.

### Untracked non-ignored (119)
- Primarily Phase 5-8 local working/report files and local env staging examples: `PHASE_*.md` (including Phase 8J/8K/8L reports/checklists), `PHASE_8M_*` deliverables created in this phase, `backend/.env.staging.example`, `frontend/.env.staging.example`, `mobile/.env.staging.example`, `backend/src/scripts/databaseBackup.ts` and backup test (present in worktree), `documentation/STAGING_ENVIRONMENT.md` updates, Android source files under `mobile/android/**` are **not** untracked non-ignored because `mobile/.gitignore` ignores `/android` (except tracked? none tracked).
- Sensitive-like untracked names (path+type only, no values): `backend/.env.staging.example`, `frontend/.env.staging.example`, `mobile/.env.staging.example` (templates; placeholder content confirmed). No untracked real `.env`, keystore, APK, AAB, SQL dump, or credential file found by name scan.

### Ignored local-only (expected)
- Root `.gitignore` ignores: `node_modules/`, `.env`/`.env.*` (except examples), `backend/dist/`, `backend/uploads/`, `frontend/.next/`, `frontend/out/`, `frontend/.test-build/`, logs, `.vscode/`, `.idea/`, `data/`, `mongodb_data/`, `*.pem`, etc.
- `mobile/.gitignore` additionally ignores: `.expo/`, `mobile/dist/`, native `/ios` `/android`, `*.jks`/`*.keystore`/`keystore.properties`/`*.p8`/`*.p12`/`*.key`/`*.mobileprovision`, `.env*` except examples, `*.tsbuildinfo`, `.test-build/`, `/releases/`.
- Local-only files present (names/sizes only): `backend/.env` (300 bytes, ignored), `frontend/.env.local` (128 bytes, ignored, contains production API URL per prior context; not tracked), `mobile/.env` (45 bytes, ignored), `mobile/android/keystore.properties` (161 bytes, ignored/untracked), `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` (29,815,299 bytes, ignored), `mongodb_data/storage.bson` (114 bytes, ignored path). None tracked.
- Ignored scan note: `git ls-files --others --ignored --exclude-standard` reported Windows "Filename too long" warnings under nested `mobile/node_modules/...` paths and a very large ignored count (includes node_modules/build caches). No secret file names surfaced outside expected ignored local files.

## Secrets / sensitive-data audit (path + type only)
- Tracked real `.env`: **none**. Tracked `.env` files are only `*.env.example`.
- Tracked secret/key/material patterns reviewed:
  - `DATABASE_SCHEMA.md`, `README.md`, `PROJECT_RUN_GUIDE.md`, `TESTING_REPORT.md`, `documentation/TESTING_AND_QA.md`: local loopback MongoDB URIs (`mongodb://127.0.0.1...`) and placeholder/test examples. **Harmless placeholder/local example** (no credentials).
  - `DEPLOYMENT_GUIDE.md:109`: MongoDB Atlas URI template `mongodb+srv://<user>:<password>@<host>/<database>?retryWrites=true&w=majority`. **Harmless placeholder**.
  - `backend/.env.example`: placeholder `MONGODB_URI` localhost and `JWT_SECRET=replace-with-a-random-secret...`. **Harmless placeholder**.
  - `backend/src/config/env.ts:69`: localhost default fallback for non-production only. **Code default, not secret**.
  - `backend/src/scripts/testApi.ts`: generated/random JWT secret handling and redaction-test strings (`user:secret@host` used to assert redaction). **Test fixture / possible false positive for secret scanner; no real secret**.
  - `mobile/app.json`, `mobile/android/app/src/debug/AndroidManifest.xml`: cleartext HTTP traffic permitted for local dev; debug manifest is local-dev config. **Configuration risk note, not a secret**.
  - No tracked `sk_live`, AIza, private key blocks, AKIA, certificates, real tokens, or production DB URIs found by pattern scan.
- `.gitignore` coverage: root and `mobile/.gitignore` cover `.env*` (except examples), keystore/signing files, releases, android native dir, node_modules, build outputs. Backend/frontend have no local `.gitignore` but root rules apply.
- Frontend `NEXT_PUBLIC_` usage (source): only `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_SITE_URL`/`NEXT_PUBLIC_VERCEL_URL`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`, `NEXT_PUBLIC_APP_NAME` observed. No server secret exposed via `NEXT_PUBLIC_`.

## Release-risk findings
- **High (process):** worktree is heavily dirty (143 entries). Release candidate cannot be safely tagged/pushed without owner-approved commit scope.
- **High (external):** staging/prod envs, DB, DNS/HTTPS, real provider credentials, keystore vault/rotation, and physical-device QA are not owner-approved/configured.
- **Medium (local-only sensitive):** ignored local files exist (`backend/.env`, `frontend/.env.local`, `mobile/.env`, `mobile/android/keystore.properties`, production APK, `mongodb_data`). All ignored/untracked as expected; must not be committed/copied.
- **Low (docs):** stale Phase 8J handover lines were corrected for build/proxy/mobile-profile accuracy; Phase 8J remains historical and points to Phase 8L checklist.

## Evidence commands (fresh)
- `git ls-files` count = 177; tracked env files only examples; no tracked keystore/APK/AAB/dump.
- `git status --short` count = 143 (pre-existing).
- `git check-ignore -v mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` => ignored by `mobile/.gitignore:/releases/`.
- `git check-ignore -v mongodb_data/storage.bson` => ignored by root `.gitignore:mongodb_data/`.
- Secret pattern scan over tracked text files => only local/placeholder/test-redaction matches listed above.
- Production dependency audits: backend/frontend/mobile `npm audit --omit=dev` => 0 vulnerabilities.
