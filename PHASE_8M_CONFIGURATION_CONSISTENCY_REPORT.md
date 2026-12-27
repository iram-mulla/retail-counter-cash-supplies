# Phase 8M Configuration Consistency Report

Date: 2026-12-25

## Scope
Source-confirmed consistency audit across backend/frontend/mobile manifests and env/config/docs. No external services changed. No secrets printed.

## Consistency checks

| Area | Evidence | Result |
|---|---|---|
| Backend build/start | `backend/package.json`: `build`=`tsc`, `build:render` installs dev deps + builds + prunes dev deps, `start`=`node dist/server.js`, Node `>=20.19.0`. `DEPLOYMENT_GUIDE.md` and `documentation/STAGING_ENVIRONMENT.md` match `build:render`. | PASS |
| Render isolated build simulation | Fresh temp copy (`C:\Users\IRAM\AppData\Local\Temp\opencode\phase8m-render-check`) with production-like install; `npm run build:render` exit 0, `dist/` produced (44 files), `typescript` absent after prune, `express` present. | PASS |
| Health/readiness | `backend/src/server.ts`: `/api/health/live` (liveness), `/api/health/ready` and `/api/health` (DB readiness, 503 when DB not connected). `documentation/STAGING_ENVIRONMENT.md`/handover require `/api/health/ready`. | PASS |
| Env contract | `backend/.env.example` + `backend/.env.staging.example` include `NODE_ENV`, `APP_ENVIRONMENT`, `MONGODB_URI`, `JWT_SECRET`, `TRUST_PROXY_HOPS`, `CLIENT_URL`, email/image provider vars. Staging example uses `APP_ENVIRONMENT=staging`, `TRUST_PROXY_HOPS=0`, placeholders `change-me`/blank. | PASS |
| DB safety | `backend/src/config/db.ts` rejects non-staging DB name when `APP_ENVIRONMENT=staging` (requires exact `retail_cash_supplies_staging`); blocks startup on missing URI in production. Auto-indexing enabled only for dev/test or explicit staging. | PASS |
| Frontend API config | `frontend/lib/api.ts` uses `NEXT_PUBLIC_API_URL`; prod requires configured URL; local dev falls back to `http://localhost:5000/api` only in development. No server secrets in `NEXT_PUBLIC_`. | PASS |
| Frontend build | `frontend/package.json` build `next build`; fresh `npm run build` passed (compiled successfully; middleware 34.3 kB). | PASS |
| Vercel/staging frontend | `frontend/.env.staging.example` contains `NEXT_PUBLIC_API_URL` + `NEXT_PUBLIC_SITE_URL` placeholders and notes `/admin` session validated server-side via backend `/api/auth/me` (no JWT secret duplicated). | PASS |
| Mobile API config | `mobile/config/env.ts` requires HTTPS non-local/public API in non-dev; rejects placeholders/local/private hosts. EAS `development` uses local emulator URL; `preview`/`staging` use guarded placeholder `https://<SET_STAGING_API_HOST>/api` with `APP_ENVIRONMENT=staging`; `production` uses `https://retail-cash-backend.onrender.com/api`. | PASS (guarded) |
| Mobile staging/prod separation | `mobile/app.config.ts`: staging => name `(Staging)`, slug `-staging`, scheme `retailcashsupplies-staging`, Android package/iOS bundle `.staging`. Production keeps base IDs/scheme. Expo config check confirms values. | PASS |
| Android signing guard | `mobile/android/app/build.gradle`: release signing reads `keystore.properties` when present; fails closed on release tasks when missing unless `RCS_ALLOW_DEBUG_SIGNED_RELEASE=true`. Debug unaffected. (No actual release build executed in 8M.) | PASS (source) |
| Gitignore/env coverage | Root `.gitignore` ignores `.env*` except examples, `mongodb_data/`, build outputs; `mobile/.gitignore` ignores env/signing/android/releases. Local ignored files present as expected. | PASS |
| Docs alignment | `documentation/STAGING_ENVIRONMENT.md` matches code (TRUST_PROXY_HOPS=0 default, build:render, staging DB name, no prod data copy). `DEPLOYMENT_GUIDE.md` matches Render build/start. `PHASE_8J_STAGING_HANDOVER_GUIDE.md` had stale build/proxy/mobile lines; corrected in Phase 8M to point to Phase 8L checklist/current source. | PASS after minor doc fix |

## Source-confirmed inconsistencies / risks
1. **Frontend local `.env.local` is production-pointing** (ignored, not tracked). Local Next dev/build must set explicit `NEXT_PUBLIC_API_URL` to avoid accidental prod targeting; this is an operator footgun, not a tracked leak.
2. **Phase 8J handover contained stale statements** (plain `npm install && npm run build`, missing TRUST_PROXY_HOPS explicit default, old mobile preview/deeplink/signing caveat text). Corrected in `PHASE_8J_STAGING_HANDOVER_GUIDE.md` with Phase 8M note; authoritative staging flow remains `PHASE_8L_STAGING_DEPLOYMENT_CHECKLIST.md`.
3. **Mobile EAS staging/preview API placeholders** are intentionally invalid; owner must set real staging API host before any staging mobile build. Correct fail-closed behavior.
4. **`frontend/middleware.ts` / admin session** relies on backend `/api/auth/me` and cookie; no JWT secret in frontend. Good. Ensure staging frontend points to staging backend only.
5. **No tracked staging env files with real values**; only examples/untracked templates exist.

## Commands/results
- Render build simulation: PASS (`build:render` exit 0, dist 44 files).
- Frontend build: PASS.
- Mobile Expo config (staging/prod): PASS (staging IDs/scheme/package suffix `.staging`; prod base IDs).
- Mobile export (staging, android): PASS (`EXPORT_EXIT=0`).
- Audits (`npm audit --omit=dev`): backend/frontend/mobile 0 vulnerabilities.
