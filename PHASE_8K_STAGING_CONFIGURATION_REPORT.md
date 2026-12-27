# Phase 8K — Staging Configuration Report

Date: 2026-12-24
Scope: Exact Render build/start commands, env template audit, staging API isolation (backend/frontend/mobile), proxy/rate-limit configuration, secret exposure checks, and owner/setup decisions. No cloud resources or deployments were created.

## 1. Render build verification (Priority B)

**Confirmed defect:** `npm install && npm run build` failed under `NODE_ENV=production` at `MODULE_NOT_FOUND: ./node_modules/typescript/bin/tsc` (119 packages, devDependencies omitted). Adding devDependencies then pruning left runtime `express` present and `dist/server.js` failing cleanly with the explicit `JWT_SECRET` startup guard.

**Implemented fix:** `backend/package.json` script:

```json
"build:render": "npm install --include=dev --no-audit --no-fund && npm run build && npm prune --omit=dev --no-audit --no-fund"
```

**Exact Render backend service commands (documented in `DEPLOYMENT_GUIDE.md`, `README.md`, `documentation/STAGING_ENVIRONMENT.md`):**
- Root Directory: `backend`
- Build command: `npm run build:render`
- Equivalent explicit command: `npm install --include=dev --no-audit --no-fund && npm run build && npm prune --omit=dev --no-audit --no-fund`
- Start command: `npm start` (`node dist/server.js`)
- Health check: `/api/health/ready`; Node `>=20.19.0`; `PORT` supplied by Render.

**Isolated verification (`C:\Users\IRAM\AppData\Local\Temp\opencode\render-build-check2`, fresh copy of `backend/package.json`, `package-lock.json`, `tsconfig.json`, `src/`):**
- `NODE_ENV=production npm run build:render` → exit 0, 44 compiled `dist` files.
- Post-build `node_modules/typescript` = absent; `node_modules/express` = present.
- No `typescript` moved into `dependencies`; no toolchain/version upgrades; no lockfile churn from Phase 8K.

## 2. Environment and secret audit (Priority I)

| Area | Finding | Status |
|---|---|---|
| Tracked `.env` files | `git ls-files` → only 3 tracked `.env.example` templates (`backend`, `frontend`, `mobile`); no tracked `.env`, `.env.local`, `.env.staging`, or `.env.production` | Clean |
| Tracked keystores / APK / AAB | `git ls-files` → 0 matches | Clean |
| `mobile/android/keystore.properties` | Exists locally (161 bytes), Git-ignored (`mobile/.gitignore:47:/android`), untracked; release keystore `C:\Users\IRAM\rcs-release\release.keystore` exists locally; **never printed, deleted, or rotated** | Safe locally, credential vaulting requires owner approval |
| Temp build dirs (`C:\b`, `C:\rcs-build`, `C:\n`, `C:\s`, `%TEMP%\opencode`) | No `keystore.properties` copies; only standard public `debug.keystore` in three `android/app` dirs | Clean |
| Build scripts printing secrets | None found (`git grep` for `storePassword`, `keyPassword`, `keystoreProperties`, private-key headers, provider key prefixes) | Clean |
| Frontend client env | All `NEXT_PUBLIC_*` are public config (`NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_APP_NAME`, `NEXT_PUBLIC_SITE_URL`, optional `NEXT_PUBLIC_GA_MEASUREMENT_ID`); no `JWT_SECRET` or private provider keys in frontend | Clean |
| Mobile client env | All `EXPO_PUBLIC_*` are public config (`EXPO_PUBLIC_API_URL`); signing secrets live only in ignored native `keystore.properties` | Clean |
| Backend required env | `MONGODB_URI`, `JWT_SECRET` (≥32 chars) fail clearly at startup; `APP_ENVIRONMENT=staging` requires DB name exactly `retail_cash_supplies_staging`; `CLIENT_URL` CORS allow-list has no wildcard | Clean |
| DB error logging | `backend/src/config/db.ts` now redacts `mongodb(+srv)://...` URIs in connection/runtime errors | Fixed |
| Env templates updated | `backend/.env.example` + `TRUST_PROXY_HOPS=0`; `backend/.env.staging.example` + `TRUST_PROXY_HOPS=0`; `frontend/.env.example` + `NEXT_PUBLIC_SITE_URL=`; `frontend/.env.staging.example` + placeholders and no-`JWT_SECRET`-in-frontend note; `mobile/.env.staging.example` + `APP_ENVIRONMENT=staging` and placeholder host; `mobile/.gitignore` unignores `!.env.staging.example` | Fixed |

**Secret exposure checks:** no secret values printed in this audit; `git grep` private-key/provider-key scan clean; `npm audit --omit=dev` → 0 vulnerabilities in backend, frontend, mobile.

## 3. Proxy trust and rate-limit configuration (Priority D)

- `backend/src/config/env.ts` exports `parseTrustProxyHops`: only `0` (default), `1`, or `2` accepted; `'true'`, unbounded values, and non-numeric strings fail fast at startup.
- `backend/src/server.ts` calls `app.set('trust proxy', ENV.TRUST_PROXY_HOPS)` **only** when `> 0`; default remains `false`.
- Staging template `documentation/STAGING_ENVIRONMENT.md` specifies `TRUST_PROXY_HOPS=1` **only after verifying Render's single reverse-proxy hop**; `.env.staging.example` defaults to `0` (safe local placeholder).
- Rate limits unchanged in strictness (auth 20/15min, email request 5, email token 10, admin upload 20, enquiry 15, feedback 10/15min). In-memory per-instance store documented as a future multi-instance concern; no paid Redis added.

## 4. Staging API isolation (Priority H)

| Surface | Before Phase 8K | After Phase 8K | Evidence |
|---|---|---|---|
| EAS `preview` profile | `EXPO_PUBLIC_API_URL=https://retail-cash-backend.onrender.com/api` (**production API**) | `APP_ENVIRONMENT=staging` + fail-closed `https://<SET_STAGING_API_HOST>/api` placeholder (rejected by `validateProductionApiUrl`) | `mobile/eas.json`; mobile config test PASS |
| EAS `staging` profile | Same placeholder (rejected), `APP_ENVIRONMENT=staging` | Unchanged fail-closed placeholder + `APP_ENVIRONMENT=staging` | mobile config test PASS |
| EAS `production` profile | Production Render API | **Unchanged** production Render API | mobile config test PASS |
| `mobile/.env.staging.example` | Only blank `EXPO_PUBLIC_API_URL`, ignored by `mobile/.gitignore` | `APP_ENVIRONMENT=staging` + placeholder host; unignored via `!.env.staging.example` | mobile config test PASS |
| Staging package / bundle / deep-link scheme | Distinct `com.retailcashsupplies.mobile.staging` and `.staging` iOS bundle ID, but **shared** `retailcashsupplies` scheme | Staging top-level + `android.scheme` + `ios.scheme` = `retailcashsupplies-staging`; production stays `retailcashsupplies` (Expo SDK 58 v58 app-config spec) | `mobile/app.config.ts`; mobile config test PASS; native `AndroidManifest.xml` note below |
| Release signing fallback | Silent `signingConfigs.debug` fallback for release tasks | `gradle.taskGraph.whenReady` fails closed with `GradleException` unless `keystore.properties` exists or `RCS_ALLOW_DEBUG_SIGNED_RELEASE=true` explicit opt-in; debug builds unaffected | `mobile/android/app/build.gradle` inspection; config test asserts guard present (Gradle task not executed in Phase 8K) |

**Important staging build caveats:**
- The checked-in native `mobile/android/app/src/main/AndroidManifest.xml` still declares the production scheme; staging scheme separation requires generating the staging native config via Expo prebuild/EAS managed config. **No new APK was built in Phase 8K.**
- The existing production APK `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk` (`CN=Retail Counter & Cash Handling Supplies`) and Phase 8I debug APK (`C:\b\android\app\build\outputs\apk\debug\app-debug.apk`, `CN=Android Debug`, SHA-256 `1745F118B35965209FAC905912169F1E7B68CEAF981326812CEFD5C5B635461D`) are untouched.
- `mobile/eas.json` `preview` and `staging` will fail closed until the owner supplies the approved staging HTTPS `/api` host. Never point staging at the production Render API.

## 5. Staging env checklist (setup actions, no credentials in this report)

**Render staging backend (`retail-cash-api-staging`):**
`NODE_ENV=production`, `APP_ENVIRONMENT=staging`, `TRUST_PROXY_HOPS=1` (after hop verification), `MONGODB_URI=<staging-only Atlas URI with DB retail_cash_supplies_staging>`, `JWT_SECRET=<unique ≥32 chars>`, `CLIENT_URL=<exact Vercel Preview origin>`, `ADMIN_SETUP_SECRET=<separate staging-only ≥32 chars>`, `EMAIL_PROVIDER=disabled`, `PRODUCT_IMAGE_PROVIDER=disabled`.
Build `npm run build:render`; Start `npm start`.

**Vercel Preview frontend:**
`NEXT_PUBLIC_API_URL=<staging backend HTTPS /api>`, `NEXT_PUBLIC_SITE_URL=<exact staging frontend origin>`. No `JWT_SECRET` or other private credential in Vercel Preview; `/admin/*` middleware validates via backend `/api/auth/me`.

**Mobile staging build environment:**
`APP_ENVIRONMENT=staging`, `EXPO_PUBLIC_API_URL=<staging backend HTTPS /api>` set explicitly in local/EAS staging env; separate staging APK/package/scheme; debug-signing release fallback disabled.

## 6. Owner approval / decisions

1. **Approve and set** Render staging build command `npm run build:render` and start `npm start`; verify single reverse-proxy hop before setting `TRUST_PROXY_HOPS=1`.
2. **Approve staging API host** and set it in Vercel Preview `NEXT_PUBLIC_API_URL` and mobile staging env; keep `preview`/`staging` EAS profiles fail-closed until then.
3. **Credential vaulting/rotation decision** for `mobile/android/keystore.properties` and `C:\Users\IRAM\rcs-release\release.keystore` (no rotation performed; production signing identity preserved).
4. **Auth architecture migration decision** (short-lived access + refresh rotation, HttpOnly/SameSite + CSRF, Bearer compatibility, per-session revocation) — documented only, not implemented.
5. **External setup** in `PHASE_8J_STAGING_HANDOVER_GUIDE.md` §8: DNS/HTTPS/certs, mail provider + SPF/DKIM/DMARC, Atlas backup/PITR/network/index review, real GA4 + consent, Search Console/Bing, uptime monitoring, physical Android device QA, Play Console/release signing/distribution, business/legal content.

## 7. Handover conclusion

**Conditionally ready for staging handover** once owner/setup items 1–2 and external staging prerequisites are completed; all local code/config fixes and regression tests pass. **Not ready for production deployment or public release.**
