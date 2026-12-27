# AWS Amplify Readiness Report

**Project:** Retail Counter & Cash Handling Supplies (Next.js frontend in `frontend/`)
**Date:** 2026-12-23
**Mode:** Read-only assessment + safe local config preparation only. **No AWS account, Amplify app, GitHub connection, deployment, domain, or billable resource was created/used.**

## Decision summary
- **AWS Amplify Hosting is a plausible candidate for the Next.js frontend** (static + SSR routes exist). The app includes dynamic routes (`/categories/[slug]`, `/products/[slug]`) and uses client-side data fetching to the existing backend API.
- **Ready for a controlled deployment attempt only after owner approval and env setup.** Not production-ready by this audit alone.
- **Do not connect/deploy now** without explicit approval; Amplify/related AWS usage can incur charges depending on account/usage/limits.

## What was inspected
- `frontend/package.json` (Next 15.5.31, React 18, build script `next build`)
- `frontend/app/*` routes (App Router; 16 routes built, including 2 dynamic)
- `frontend/lib/api.ts` (uses `NEXT_PUBLIC_API_URL`; client-side fetch; no server-side secrets)
- `frontend/next.config.mjs` (added in Phase 8C)
- Root layout/pages for server/client patterns (`layout.tsx` is server component shell; interactive pages use `'use client'`)
- `README.md`, `DEPLOYMENT_GUIDE.md`, `ZERO_BUDGET_DEPLOYMENT_PLAN.md`
- Local production build result: `npm --prefix frontend run build` PASS

## Compatibility / readiness checks

| Check | Result | Notes |
|---|---|---|
| Next.js framework | PASS | Next.js `15.5.31` / React `18.3.1` in `frontend/package.json`. App Router used. |
| Build command | PASS | `npm run build` (`next build`) succeeds locally. |
| Output/runtime shape | PASS with note | Build produced static and dynamic routes (`/categories/[slug]`, `/products/[slug]` dynamic). Amplify must support Next.js SSR for dynamic routes. |
| Monorepo/root directory | PASS with config | App lives in `frontend/`. For Amplify, set **App root / monorepo root** to `frontend` (or equivalent). Added `frontend/next.config.mjs` with `outputFileTracingRoot` pointing to repo root for stable tracing in multi-lockfile workspace. |
| Lockfiles / install determinism | CAUTION | Multiple lockfiles exist (`package-lock.json` at root and in frontend/backend/mobile). Configure Amplify to install/build from `frontend` and use the intended lockfile. Avoid root-level install side effects. |
| Environment variables | ACTION REQUIRED | Required public env: `NEXT_PUBLIC_API_URL` = deployed backend API base ending `/api` (e.g. Render backend). Optional: `NEXT_PUBLIC_APP_NAME`. Do not put secrets in `NEXT_PUBLIC_*`. |
| Backend API URL / CORS | ACTION REQUIRED | Backend must allow Amplify frontend origin in `CLIENT_URL` (exact origin, comma-separated if needed). Current frontend defaults to local `http://localhost:5000/api` only in dev. |
| Server-side rendering | PASS (limited) | SSR/dynamic routes exist; no custom Node server required. Data fetching is mostly client-side via browser `fetch` to backend API. |
| API routes / middleware | PASS | No Next.js API routes or middleware requiring server secrets were found in frontend. Backend is separate Express service. |
| Image optimization | CAUTION | Frontend uses standard `<img>` in inspected components and local/API asset URL resolution (`resolveApiAssetUrl`). No `next/image` remote domain config required by current code. If `next/image` is added later, configure allowed domains. |
| Static assets/uploads | CAUTION | Product images may come from backend `/uploads/products/*` (local dev) or external URLs. Production needs durable image hosting (Cloudinary/etc.) already planned; local backend uploads are not durable on Render. |
| Auth/session model | PASS with note | Frontend stores token in localStorage and also sends cookies (`credentials: include`). Requires correct HTTPS, CORS, and cookie/SameSite/backend domain settings when deployed across origins. |
| Node version | ACTION REQUIRED | Backend requires Node >=20.19; frontend/mobile use modern Next/Expo. Pin Amplify build image/Node version to a compatible LTS (>=20.19) during setup. |

## Safe Amplify deployment preparation (instructions only — NOT executed)

1. **Owner approval first** (possible AWS charges). Confirm AWS account/billing owner and budget guardrails.
2. **Do not use production secrets in chat/repo.** Keep secrets in Amplify/Render env settings.
3. **Amplify app settings (proposed):**
   - Repository: GitHub `iram-mulla/retail-counter-cash-supplies` (connect only after approval).
   - Branch: only an approved branch/commit (do not deploy dirty/unreviewed work).
   - App root: `frontend`
   - Build command: `npm ci && npm run build` (or `npm install && npm run build` if lockfile strategy requires)
   - Output: Next.js SSR/managed by Amplify Hosting adapter (do not force static-only export).
   - Node: >=20.19 LTS.
4. **Environment variables (Amplify):**
   - `NEXT_PUBLIC_API_URL=https://<approved-backend-host>/api`
   - `NEXT_PUBLIC_APP_NAME=Retail Counter & Cash Handling Supplies` (optional)
5. **Backend CORS/env (Render/existing backend, separate approval):**
   - Set backend `CLIENT_URL` to exact Amplify frontend origin (and staging origin if used).
   - Keep `NODE_ENV=production`, strong `JWT_SECRET`, approved `MONGODB_URI`.
6. **Post-deploy verification (after approval):** homepage, catalogue, product detail, login/register, forgot/reset/verify email screens, admin auth guard, enquiry submission, API CORS, HTTPS, mobile/API compatibility.
7. **Rollback:** disable Amplify branch deployment / revert to previous working frontend hosting. Do not touch production DB.

## Recommended Amplify build spec (example only — review before use)
```yaml
version: 1
applications:
  - appRoot: frontend
    frontend:
      phases:
        preBuild:
          commands:
            - npm ci
        build:
          commands:
            - npm run build
      artifacts:
        baseDirectory: .next
        files:
          - '**/*'
      cache:
        paths:
          - node_modules/**/*
          - .next/cache/**/*
```
*Note:* Amplify’s Next.js SSR support may manage artifacts/runtime differently than static hosting. Confirm the current Amplify Next.js hosting settings in the AWS console/docs before applying.

## Risks / blockers
- **No AWS/Amplify access or approval** (blocker).
- **Backend origin/CORS must be updated** for the new frontend domain (requires approved backend env change).
- **Cross-origin auth cookies** may need SameSite/secure/domain review when frontend and backend are on different domains.
- **Local product image storage** is unsuitable for hosted production; durable image provider config still required.
- **Monorepo lockfile ambiguity** can cause install drift; pin root and install command.
- **Uncommitted local work** is present; deploying from GitHub would not include it until separately reviewed/committed/pushed with approval.

## Final status
- **Amplify readiness:** **Conditionally ready (frontend build passes locally; config prepared)**.
- **Deployment performed:** **No**.
- **Production readiness:** **Not claimed**.
