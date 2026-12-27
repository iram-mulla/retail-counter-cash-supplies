# Phase 8O Technology Stack Compliance Report

Date: 2026-12-25
Scope: Independent verification that the **existing** application implements the supervisor's mandatory stack — **Next.js**, **Node.js + Express.js**, and **MongoDB** — from actual running source code (not merely package names). No replacement stack, no new application.

## Executive verdict

| Mandatory component | Verdict | Basis |
|---|---|---|
| Next.js (App Router + React + TypeScript + Tailwind) | **Compliant (source-verified, local build PASS)** | `frontend/app/**`, `frontend/middleware.ts`, `frontend/app/api/auth/session/route.ts`, `frontend/app/globals.css`, `frontend/tailwind.config.ts`, `frontend/postcss.config.js`; fresh `npm --prefix frontend run build` exit 0 |
| Node.js + Express.js (routes/controllers/services/middleware) | **Compliant (source-verified, local build + 145 API assertions PASS)** | `backend/src/server.ts`, `backend/src/routes/*.ts`, `backend/src/controllers/*.ts`, `backend/src/services/**`, `backend/src/middleware/*.ts`; `npm --prefix backend run build` exit 0, `test:api` 145 PASS/0 FAIL |
| MongoDB (Mongoose models, validation, indexes, safe queries, lifecycle, seed/migration/backup safety) | **Compliant locally with documented production gaps** | `backend/src/config/db.ts`, `backend/src/models/*.ts`, `backend/src/utils/queryParams.ts`, `backend/src/scripts/{seed,migrateLegacyProductPrices,databaseBackup}.ts`; isolated MongoDB 145/0 + backup rehearsal PASS; production Atlas index rollout/backup/PITR still external |

Companion app (not a substitute for the mandatory stack): React Native / Expo Router mobile client in `mobile/` (`mobile/package.json:5` `"main": "expo-router/entry"`, `mobile/app/_layout.tsx`, `mobile/app.config.ts`, `mobile/eas.json`).

## 1. Next.js frontend — actual source evidence

- **Package manifest:** `frontend/package.json:18-26` (`next ^15.5.31`, `react ^18.3.1`, `react-dom ^18.3.1`, `zod`), dev `tailwindcss ^3.4.17`, `postcss`, `autoprefixer`, `typescript`.
- **App Router structure:** `frontend/app/layout.tsx` (server root layout + `generateMetadata()` via `headers()`), `frontend/app/page.tsx`, `frontend/app/products/page.tsx`, `frontend/app/products/[slug]/page.tsx`, `frontend/app/categories/[slug]/page.tsx`, `frontend/app/compare/page.tsx`, `frontend/app/enquiry/page.tsx`, `frontend/app/login/page.tsx`, `frontend/app/register/page.tsx`, `frontend/app/forgot-password/page.tsx`, `frontend/app/reset-password/page.tsx`, `frontend/app/verify-email/page.tsx`, `frontend/app/admin/**`, `frontend/app/api/auth/session/route.ts`, `frontend/app/robots.ts`, `frontend/app/sitemap.ts`.
- **Next.js server features in use:** `frontend/next.config.mjs:9-16` (`outputFileTracingRoot`, `poweredByHeader: false`, `reactStrictMode: true`); `frontend/middleware.ts:11-37` (server-side `/admin*` gate calling the Express `/api/auth/session` verification endpoint); `frontend/app/api/auth/session/route.ts:22-50` (httpOnly session-cookie route handler); `frontend/app/sitemap.ts` (async server fetch + `revalidate`); `frontend/app/layout.tsx:20-40` (dynamic canonical/robots metadata).
- **TypeScript:** `frontend/tsconfig.json:2-24` (`strict: true`, `noEmit: true`, `jsx: "preserve"`, `paths: {"@/*": ["./*"]}`). `npm --prefix frontend test` compiles typed test/lib files with `--strict` (9 assertions PASS).
- **Tailwind CSS actually applied:** `frontend/app/globals.css:1-3` (`@tailwind base/components/utilities`), `frontend/postcss.config.js:1-6` (`tailwindcss` + `autoprefixer`), `frontend/tailwind.config.ts:5-49` (content globs + navy/theme tokens), used across `frontend/app/layout.tsx:51-60`, `frontend/components/layout/Navbar.tsx`, `frontend/components/ui/Badge.tsx:18-33`, etc.
- **Backend integration:** `frontend/lib/api.ts:1-85` targets `NEXT_PUBLIC_API_URL`, sends Bearer + `credentials: 'include'`, constructs typed API errors and resolves uploaded image URLs; `frontend/context/AuthContext.tsx:23-146` syncs session state and cookie.
- **Fresh local build evidence:** `npm --prefix frontend run build` exit 0; middleware bundle 34.3 kB; all routes compiled (static `/robots.txt`, `/sitemap.xml`; dynamic catalog/auth/admin + `/api/auth/session`).

## 2. Node.js + Express.js backend — actual source evidence

- **Runtime + scripts:** `backend/package.json:6-19` (`node >=20.19.0`, `dev` via `ts-node src/server.ts`, `build` via `tsc`, `start` `node dist/server.js`, `test:api`, `test:backup`, `seed`, `db:migrate-legacy-prices`, `db:backup`, `db:restore`), `backend/tsconfig.json:2-15` (`strict: true`, `ES2022`, `rootDir: src`, `outDir: dist`).
- **Real Express app:** `backend/src/server.ts:1-21,26-63,67-120,123-150` — bounded `trust proxy` (`parseTrustProxyHops`, `backend/src/config/env.ts:38-44`), `helmet`, per-request `X-Request-Id` + `res.locals.requestId`, structured JSON access logging with `requestId` and path-only logging (Phase 8O), allowlist CORS with credentials, `morgan`/body parsers/`cookieParser`, conditional static uploads, health/liveness/readiness, modular routers, `notFoundHandler` + `errorHandler`, graceful `SIGTERM`/`SIGINT` shutdown closing HTTP server + `mongoose.disconnect()` (Phase 8O).
- **Layered architecture:**
  - Routes (36 endpoints): `backend/src/routes/{auth,product,category,enquiry,feedback,admin,adminProduct,adminRoutes}.ts` — e.g. `backend/src/routes/productRoutes.ts:17-26`, `backend/src/routes/authRoutes.ts:29-48`, `backend/src/routes/adminRoutes.ts:10-19`.
  - Controllers: `backend/src/controllers/{auth,product,category,enquiry,feedback,admin,adminProduct}Controller.ts`.
  - Services: `backend/src/services/email/emailService.ts`, `backend/src/services/images/productImageService.ts` (magic-byte image validation), `backend/src/utils/jwt.ts`, `backend/src/utils/queryParams.ts`.
  - Middleware: `backend/src/middleware/{authMiddleware,adminQueryAuth,validate,errorMiddleware,rateLimiter,fileUpload}.ts` — `validate.ts:4-25` (Zod body validation), `authMiddleware.ts` (single deduplicated `authenticateRequest(required)` factory in Phase 8O), `errorMiddleware.ts` (centralized error mapping), `rateLimiter.ts` (in-memory `express-rate-limit`, now including `feedbackLimiter`), `fileUpload.ts` (multer memory storage, 5 MB image / 1 MB CSV limits).
- **Compiled output:** `backend/dist/server.js` regenerated by fresh `npm --prefix backend run build` (exit 0); `backend/.gitignore:11` excludes `backend/dist/`; Render uses `npm run build:render` (`backend/package.json:12`) — isolated simulation PASS in Phase 8O.

## 3. MongoDB / Mongoose — actual source evidence

- **Connection lifecycle:** `backend/src/config/db.ts:4-57` — `assertStagingDatabaseTarget` (staging requires exactly `retail_cash_supplies_staging`), `shouldAutoCreateIndexes` (production autoIndex off unless staging), `redactMongoUris`/`redactConnectionError`, `connectDB()` with `process.exit(1)` on connect failure and `disconnected`/`error` listeners, plus `backend/src/server.ts` graceful disconnect on shutdown (Phase 8O).
- **Models, validation, indexes:** `backend/src/models/User.ts`, `Category.ts`, `Product.ts`, `Enquiry.ts`, `Feedback.ts`, `EmailActionToken.ts` — required fields, enums, custom validators (`isValidPhone`, `isValidIndianPinCode`, `isValidGSTIN`, bcrypt pre-save hook `User.ts:97-105`), unique indexes (`email`, `slug`, `sku`, `tokenHash`), TTL index (`EmailActionToken.ts:36` `expires: 0`), virtual `price` (`Product.ts:159-163`), and **9 new query-supporting compound indexes added in Phase 8O**:
  - `Category.ts`: `{isActive:1,displayOrder:1,name:1}`
  - `Enquiry.ts`: `{userId:1,createdAt:-1}`, `{status:1,createdAt:-1}`
  - `Product.ts`: `{status:1,createdAt:-1}`, `{category:1,status:1}`, `{status:1,priceAvailable:1,pricePaise:1}`
  - `User.ts`: `{role:1}`, `{createdAt:-1}`
- **Safe queries:** `backend/src/utils/queryParams.ts:9-124` (`getScalarQueryParam` rejects operator objects/arrays, enums, CSV whitelists, bounded integers, `escapeRegex`), `backend/src/controllers/productController.ts:91-109,176-205`, `backend/src/controllers/enquiryController.ts:188-218`, `backend/src/controllers/enquiryController.ts` Phase 8O explicit ObjectId guards on `GET /api/enquiries/:id` and `PATCH /api/enquiries/:id/status`; `runValidators: true` on updates; capped skip/limit.
- **Seed / migration / backup safety:**
  - `backend/src/scripts/seed.ts:244-262,279-346`: dev/test + loopback only, `MOCK-` demo upserts, refuses to overwrite non-demo products, `disconnect()` in `finally`; Phase 8O redacted failure logs via `redactConnectionError`.
  - `backend/src/scripts/migrateLegacyProductPrices.ts:6-65`: `NODE_ENV=test` + loopback + `_test` DB guard, `pricePaise:null`, `priceAvailable:false`, disconnect in `finally`; Phase 8O redacted failure logs.
  - `backend/src/scripts/databaseBackup.ts:45-66,73-146,355-371,406-470,491-520`: loopback-only URI check, local `*test` backup target outside repo, AES-256-GCM + scrypt N=32768, atomic `.partial` + `link` + `rm`, GCM tag/manifest/count verification, restore restricted to empty `*restore_test` DB, inserts in batches of 250 then creates indexes; Phase 8O redacted CLI error output. Fresh `npm --prefix backend run test:backup` PASS (11 checks, 0 failures) on isolated loopback DBs dropped afterward.
- **Production caveats (not claimed compliant/live):** `autoIndex` disabled in production (`backend/src/config/db.ts:22-24`) so new indexes need an approved index migration; `databaseBackup.ts` is deliberately loopback/`*test`-only and is not a production Atlas backup client; no reconnect backoff beyond Mongoose defaults; no production Atlas/PITR verification. These are documented in `PHASE_8O_SUPERVISOR_DISCUSSION_ITEMS.md`.

## 4. Source-level compliance gaps found (handled or proposed)

| Area | Finding | Phase 8O action |
|---|---|---|
| Auth middleware duplication | `authenticate`/`optionalAuthenticate` duplicated JWT + DB `tokenVersion` logic | **Implemented:** merged into `authenticateRequest(required)` in `backend/src/middleware/authMiddleware.ts` and reuses `extractBearerToken` |
| Error/access logging correlation | `X-Request-Id` not present in JSON error bodies or access logs; 404 reflected `req.originalUrl`; raw Mongo errors could leak URIs | **Implemented:** `requestId` in error/404 JSON, structured access logs with `requestId` and path-only (no query strings), `redactMongoUris` in `errorMiddleware.ts`, static 404 message |
| Response consistency | Empty-category `GET /api/products` response omitted `limit`; CSV header errors were `string[]` vs zod `{field,message}[]` | **Implemented:** `limit` added in `backend/src/controllers/productController.ts`; CSV header errors normalized to `{field,message}[]` in `backend/src/controllers/adminProductController.ts` with matching frontend renderer update in `frontend/app/admin/products/page.tsx:273-280` |
| Validator strictness | `seedAdminSchema` accepted unknown keys and unbounded strings | **Implemented:** `.strict()` + length bounds in `backend/src/validators/authValidator.ts:43-51` |
| Index coverage | 8 hot query shapes lacked supporting compound indexes | **Implemented:** 9 compound indexes added across 4 Mongoose models |
| Duplicate Tailwind/PostCSS configs | `tailwind.config.js` (root), `frontend/tailwind.config.js`, `frontend/tailwind.config.ts`, `postcss.config.js` (root), `frontend/postcss.config.js` coexist | **Documented proposal only** — no deletions permitted under Phase 8O file-preservation requirement |
| Legacy mobile tree | `mobile/App.tsx`, `mobile/index.ts`, `mobile/src/**` (13 tracked files) unused by active `expo-router/entry` app | **Documented proposal only** — no deletions permitted |
| Frontend→backend source import | `frontend/lib/market.ts:1-7` imports `../../backend/src/config/market` | **Documented proposal only** (cross-package coupling) |
| Query-param Zod coverage across all 36 routes, shared rate-limit store, production index rollout, auth token-in-body migration, Atlas backup/DR | Architectural/production decisions | **Discussion only** — `PHASE_8O_SUPERVISOR_DISCUSSION_ITEMS.md` |

## 5. Fresh Phase 8O verification summary

Exact commands, environment, exit codes and counts are in `PHASE_8O_TESTING_AND_REGRESSION_REPORT.md`. Headline: backend build exit 0, API **145 PASS / 0 FAIL** on isolated `retail_cash_phase8o_test` (dropped), backup rehearsal PASS, frontend tests **9 PASS / 0 FAIL** + build exit 0, mobile typecheck exit 0 + **8 PASS / 0 FAIL** + lint 0 errors/14 warnings, Expo staging Android export exit 0, isolated Render `build:render` exit 0, production audits 0/0/0.

**Conclusion:** The supervisor's mandatory three-part stack is genuinely implemented and locally verified. No staging environment has been provisioned or verified, and **this report makes no production-readiness claim**.
