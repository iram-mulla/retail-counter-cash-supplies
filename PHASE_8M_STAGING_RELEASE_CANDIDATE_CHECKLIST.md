# Phase 8M Staging Release Candidate Checklist

Date: 2026-12-25
Status: **PREPARATION ONLY — NOT EXECUTED.** No staging resources were created/modified, no deploys run, no production access used.

## Hard gates (must be true before any external staging action)
- [ ] Owner approves commit/publish scope for this dirty worktree (143 entries at audit start). No push/PR/merge performed.
- [ ] Owner approves staging resource creation and any cost (Atlas, Render, Vercel, Expo/EAS if used).
- [ ] No production DB/URLs/secrets/data copied into staging.
- [ ] No real customer/vendor data; synthetic data only.
- [ ] All secrets entered only in provider dashboards/secret stores; never in chat/Git.

## 1) MongoDB Atlas staging (isolated)
- [ ] Create separate staging project/cluster (or approved equivalent) and DB name exactly `retail_cash_supplies_staging`.
- [ ] Create least-privilege staging DB user (readWrite on staging DB only; no prod role).
- [ ] Restrict network access to staging Render egress / approved IPs only.
- [ ] Confirm URI points to staging DB name; do not reuse prod URI/user.
- [ ] Confirm no production data restore/copy. Start empty.
- [ ] Verify indexes after first staging boot (auto-index allowed only for explicit staging): users email unique/token hashes/sparse unique where defined; products SKU/slug unique; categories slug unique; enquiries/feedback indexes as defined; TTL indexes for token expiry.
- [ ] Record backup/PITR tier/retention decision (owner). Local `databaseBackup.ts` is loopback rehearsal only, not Atlas backup.

## 2) Render staging backend
- [ ] Create NEW Render web service (separate from prod).
- [ ] Root directory: `backend`.
- [ ] Build command: `npm run build:render`.
- [ ] Start command: `npm start`.
- [ ] Health check path: `/api/health/ready` (liveness also `/api/health/live`).
- [ ] Env vars (staging values only):
  - `NODE_ENV=production`
  - `APP_ENVIRONMENT=staging`
  - `MONGODB_URI=<staging Atlas URI containing /retail_cash_supplies_staging>`
  - `JWT_SECRET=<unique >=32 chars>`
  - `TRUST_PROXY_HOPS=0` initially (set `1` only after verifying single trusted Render proxy hop; never `true`/unbounded)
  - `CLIENT_URL=<exact staging frontend origin(s), comma-separated if needed, no wildcard/prod origin>`
  - `ADMIN_SETUP_SECRET=<separate unique >=32 chars, only if bootstrap needed>`
  - `EMAIL_PROVIDER=disabled` (until approved)
  - `EMAIL_FROM=`, `RESEND_API_KEY=`, `BREVO_API_KEY=` blank unless approved
  - `PRODUCT_IMAGE_PROVIDER=disabled` (until approved)
  - `CLOUDINARY_*` blank unless approved isolated staging media
- [ ] Do not set prod secrets/URLs.
- [ ] After deploy: confirm `/api/health/ready` returns 200 and DB connected; confirm DB name is staging.

## 3) Vercel staging frontend (Preview)
- [ ] Deploy reviewed branch/commit as Vercel Preview (not production domain).
- [ ] Root directory: `frontend`. Build: `npm run build`.
- [ ] Env vars (Preview only):
  - `NEXT_PUBLIC_API_URL=https://<staging-render-host>/api` (explicit staging backend)
  - `NEXT_PUBLIC_APP_NAME=Retail Counter & Cash Handling Supplies (Staging)`
  - `NEXT_PUBLIC_SITE_URL=https://<staging-preview-host>`
  - `NEXT_PUBLIC_GA_MEASUREMENT_ID` omitted unless approved staging analytics property+consent
- [ ] Confirm no prod API URL in staging frontend.
- [ ] Confirm `/admin/*` middleware validates against staging backend (`/api/auth/me`), not prod.

## 4) Mobile Expo / Android staging
- [ ] Do NOT use production APK or EAS `production` profile for staging writes.
- [ ] Use EAS `staging` (or local staging build) with `APP_ENVIRONMENT=staging` and `EXPO_PUBLIC_API_URL=https://<verified-staging-api-host>/api`.
- [ ] Replace `<SET_STAGING_API_HOST>` placeholder only after staging backend verified.
- [ ] Confirm built artifact identity: package `com.retailcashsupplies.mobile.staging`, scheme `retailcashsupplies-staging`, name includes Staging.
- [ ] Confirm bundle contains only staging HTTPS API URL (no prod Render URL, no localhost/private IP).
- [ ] Confirm release signing guard behavior before any release-signed artifact: `keystore.properties` required for release tasks unless explicitly approved `RCS_ALLOW_DEBUG_SIGNED_RELEASE=true` for local debug-signed test only.
- [ ] No keystore generation/rotation/copy into chat. No Play upload.

## 5) Physical device test plan (owner-approved device only)
- [ ] Install staging APK on approved physical Android device; record model/Android version/network.
- [ ] Smoke: launch, API connectivity to staging only, catalogue load/search/filter/detail.
- [ ] Auth: register/login/logout (synthetic user), invalid session handling.
- [ ] Enquiry: submit enquiry; verify appears in staging admin.
- [ ] Admin: login, product/category CRUD, availability/price update, enquiry/feedback status updates, dashboard stats/reports.
- [ ] Deep links: verify staging scheme does not open production app.
- [ ] Confirm no production data/endpoints used; capture only sanitized evidence.

## 6) Staging smoke/acceptance (after deploy, synthetic data)
- [ ] `GET /api/health/ready` 200 on staging.
- [ ] CORS allows only staging frontend origin(s).
- [ ] Register/login/profile on staging.
- [ ] Catalogue/categories/search/filter/detail/compare.
- [ ] Enquiry + feedback submission and admin visibility.
- [ ] Admin product/category create/edit/delete, CSV import dry-run/confirm.
- [ ] Email disabled => verification/recovery endpoints return documented unavailable response (no real send).
- [ ] Image upload disabled => documented unavailable response.
- [ ] Rate limit/auth guards respond correctly.
- [ ] Confirm all created records only in `retail_cash_supplies_staging`.

## 7) Rollback / stop conditions
- Stop immediately if any prod URL/DB/user/secret appears in staging config.
- Stop if CORS allows prod origin or unknown origin.
- Stop if staging writes observed in prod or prod data appears in staging.
- Rollback = disable staging service / revert staging env to safe disabled state; do not touch prod.
- Do not mark staging verified from local evidence alone.
