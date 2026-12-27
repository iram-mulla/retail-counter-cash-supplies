# Phase 8O Testing and Regression Report

Date: 2026-12-25
Scope: **Fresh** Phase 8O local regressions only. Historical Phase 8L/8M/8N results (including the Phase 8L Playwright E2E 28/0 run and 142-assertion API run) are **not** cited as Phase 8O verification. All tests used synthetic data on isolated local MongoDB test databases; no production, staging, real-device, or deployed service was accessed.

## Environment and isolation guards

- Working directory: `E:\Ricoz\Retail Counter & Cash Handling  Supplies` (branch `continue/mobile-phases-2-7`, HEAD `a9758b1`, 0 staged).
- Local MongoDB on `mongodb://127.0.0.1:27017`; isolated DBs used: `retail_cash_phase8o_test` (API suite) and randomized `retail_cash_backup_*_test` / `retail_cash_restore_*_restore_test` (backup rehearsal). Both were **dropped** after their runs.
- API test guard `assertApiTestDatabase` (`backend/src/scripts/testApi.ts:104-127`) requires `NODE_ENV=test` and a DB name containing `test`; generated synthetic `JWT_SECRET` (`'o'*48`) used; `APP_ENVIRONMENT=test`, `CLIENT_URL=http://localhost:3000`.
- Backup test guard (`backend/src/scripts/testDatabaseBackup.ts`) requires a loopback URI and `*_test` / `*_restore_test` DB names; archive written to OS temp and removed in `finally`.
- Expo staging Android export wrote only to `C:\Users\IRAM\AppData\Local\Temp\opencode\phase8o-expo-export` (outside repo); isolated Render build wrote only to `C:\Users\IRAM\AppData\Local\Temp\opencode\phase8o-render-check` (outside repo).

## Fresh Phase 8O commands and exact results

| # | Exact command / env | Exit code | Count / outcome |
|---|---|---|---|
| 1 | `$env:NODE_ENV='test'; $env:APP_ENVIRONMENT='test'; $env:MONGODB_URI='mongodb://127.0.0.1:27017/retail_cash_phase8o_test'; $env:JWT_SECRET=('o'*48); $env:CLIENT_URL='http://localhost:3000'; npm --prefix backend run build` | **0** | `tsc` compiled cleanly, `backend/dist/server.js` regenerated |
| 2 | Same env; `npm --prefix backend run test:api` | **0** | **145 PASSED, 0 FAILED** (Phase 8N baseline 142 + 3 Phase 8O assertions) |
| 3 | Same env; `npm --prefix backend run test:backup` (default `RCS_BACKUP_TEST_MONGODB_URI` unset → port 27018) | **1** | `MongoServerSelectionError: connect ECONNREFUSED 127.0.0.1:27018`; no 27018 instance configured locally |
| 4 | `$env:NODE_ENV='test'; $env:APP_ENVIRONMENT='test'; $env:RCS_BACKUP_TEST_MONGODB_URI='mongodb://127.0.0.1:27017/retail_cash_backup_test'; npm --prefix backend run test:backup` | **0** | **11 [PASS] checks, 0 failures**, `BACKUP TEST RESULTS: PASS`; isolated source/restore DBs dropped and temp archive removed |
| 5 | `node -e "... c.db('retail_cash_phase8o_test').dropDatabase() ..."` | **0** | `DROPPED retail_cash_phase8o_test` |
| 6 | `npm --prefix frontend test` | **0** | 3 suites: `adminProducts.test` **3/3**, `analytics.test` **4/4**, `adminSession.test` **2/2** → **9 PASSED, 0 FAILED** |
| 7 | `npm --prefix frontend run build` | **0** | Next.js production build PASS (all app routes compiled; Middleware 34.3 kB; First Load JS shared 103 kB) |
| 8 | `npm --prefix mobile run typecheck` | **0** | `tsc --noEmit` clean |
| 9 | `npm --prefix mobile test` | **0** | **8 PASSED, 0 FAILED** (`MOBILE UNIT TEST RESULTS`) |
| 10 | `npm --prefix mobile run lint` | **0** | **0 errors, 14 warnings** (existing `react-hooks/set-state-in-effect` and related warnings) |
| 11 | In `mobile/`: `$env:APP_ENVIRONMENT='staging'; $env:EXPO_PUBLIC_API_URL='https://staging-api.invalid/api'; $env:EXPO_PUBLIC_APP_ENV='staging'; node ./node_modules/expo/bin/cli export --platform android --output-dir "C:\Users\IRAM\AppData\Local\Temp\opencode\phase8o-expo-export"` | **0** | Android Hermes bundle exported (`entry-*.hbc` 3.2 MB, `metadata.json` 3 KB); placeholder API host only, no APK/AAB built |
| 12 | Isolated copy of `backend/{package.json,package-lock.json,tsconfig.json,src}` → temp dir; `$env:NODE_ENV='production'; $env:APP_ENVIRONMENT='staging'; npm --prefix <temp> run build:render` | **0** | `npm install --include=dev` (185 packages), `tsc` build, `npm prune --omit=dev` all PASS |
| 13 | `npm --prefix backend audit --omit=dev --json`, same for `frontend`, `mobile` | **0** | Vulnerabilities: **backend 0/0/0/0**, **frontend 0/0/0/0**, **mobile 0/0/0/0** (critical/high/moderate/low) |
| 14 | `git grep -n -E 'sk-...|mongodb\+srv://user:pass@|AKIA...|PRIVATE KEY' -- '*.ts' '*.tsx' '*.js' '*.mjs' '*.json' '*.md' ':!*package-lock.json'` | **0** | **1 match**, documented placeholder `DEPLOYMENT_GUIDE.md:109`; **0 real secrets** |

## Phase 8O-specific regression assertions added

In `backend/src/scripts/testApi.ts` (3 new assertions, 142 → 145):
1. **Live DB admin role authority** — demote temporary admin in DB → `/api/admin/stats` and `/api/enquiries` return 403 with the original admin Bearer token → promote → 200.
2. **Dual-credential logout revocation** — login two different accounts, send Bearer of account A + cookie of account B to `POST /api/auth/logout` → 200, then both `/api/auth/me` calls return 401.
3. **Correlation ID and 404 safety** — `GET /api/does-not-exist?token=synthetic-secret` → 404 with `body.requestId === headers['x-request-id']` and no reflection of `synthetic-secret`.

Also verified indirectly by the 145/0 suite: malformed JSON 400, expired/forged/`alg:none` JWT 401, operator-object query rejection 400, strict scalar query param helpers, unique/TTL index creation, enquiry ObjectId validation, CSV error shape compatibility, and production-safe error masking paths.

## Git state preservation verification (after all Phase 8O edits)

- Branch: `continue/mobile-phases-2-7`; HEAD: `a9758b1` (unchanged).
- Staged: **0**; branch switches/commits/pushes/merges/deletions: **0**.
- Status entries at Phase 8O start: 154 (`74` modified tracked + `80` untracked path entries; `130` individual untracked files; `177` tracked repo files).
- Status entries after Phase 8O code edits (before this report's 6 reports): **159** (`79` modified tracked + `80` untracked path entries; `130` individual untracked files; `177` tracked repo files). No files were deleted or moved; 5 additional tracked files changed because Phase 8O edits touched tracked files that were previously clean.

## Not executed (out of scope / blocked)

- Browser Playwright E2E (historical Phase 8L evidence only — not claimed as Phase 8O).
- Physical Android device QA, actual Android release-signing build, APK generation.
- Staging/production deployment, cloud provisioning, Atlas backup/PITR drill, live HTTPS/cert verification, real email/provider activation.
- `TRUST_PROXY_HOPS` production value validation (remains `0` until proxy topology verified).

**Final Phase 8O decision:** **B. READY FOR OWNER REVIEW OF THE RELEASE SCOPE** — local build/test/regression evidence passes and sensitive files remain excluded, but no staging infrastructure has been provisioned or verified and owner decisions remain outstanding. This is **not** a production-readiness claim.
