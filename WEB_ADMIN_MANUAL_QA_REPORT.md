# Web & Admin Manual QA Report

**Date:** 2026-12-23
**Environment target:** local only (localhost backend + localhost frontend + local MongoDB)
**Data policy:** synthetic accounts/data only; isolated local DB; no real emails; no production data.

## Execution status (honest)
- **Actual browser/manual click-through QA:** **NOT EXECUTED** in this session (no browser automation available; local dev servers were not started for interactive manual verification).
- **Physical-device mobile QA:** **NOT EXECUTED** (no device connected).
- **Automated/local evidence (not manual browser QA):** PASS from Phase 8C/8D runs.

## Automated evidence (existing, local)
| Check | Result | Notes |
|---|---|---|
| Backend API integration tests | PASS 113/113 | `NODE_ENV=test APP_ENVIRONMENT=test MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_phase8c_test npm --prefix backend run test:api`. Covers auth, verification/reset, catalogue/products/categories, filters/search/compare-related API behaviors, enquiries, admin flows, CSV import validation paths, guards/rate limits/validation. Isolated local test DB only. |
| Frontend tests | PASS 3/3 | `npm --prefix frontend test` |
| Frontend production build | PASS | `npm --prefix frontend run build` (16/16 routes) |
| Mobile tests/typecheck | PASS 6/6, typecheck PASS | Not web QA; included for completeness |
| Mobile security audit | PASS 0 vulns | After targeted plist override |

## Manual QA checklist (to run locally in browser) — NOT YET EXECUTED

### Preconditions
```powershell
# Local MongoDB only (already listening on 127.0.0.1:27017). Do NOT expose 27017.
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
# backend/.env: local MONGODB_URI (e.g. mongodb://127.0.0.1:27017/retail_cash_supplies_local_demo)
# NODE_ENV=development APP_ENVIRONMENT=development EMAIL_PROVIDER=mock PRODUCT_IMAGE_PROVIDER=local
# JWT_SECRET / ADMIN_SETUP_SECRET = local random values (>=32 chars), not production secrets
npm run dev:backend
# new terminal
npm run dev:frontend
```
Use browser at `http://localhost:3000`. API at `http://localhost:5000/api` (localhost only).

### Customer flows
- [ ] Registration (synthetic user, e.g. `qa.customer@example.test`) — expect success; mock verification written to backend console only.
- [ ] Login / logout.
- [ ] Catalogue browsing and product details.
- [ ] Search and filters.
- [ ] Product comparison.
- [ ] Customer enquiry submission (synthetic data).
- [ ] Forgot/reset/verify email screens (mock email flow; no real email).

### Admin flows (local admin only)
- [ ] Create local admin via seeded/setup flow using local `ADMIN_SETUP_SECRET` (do not use production creds).
- [ ] Admin login.
- [ ] Product/category management (create/edit/delete test records in local demo DB).
- [ ] Enquiry management.
- [ ] CSV import preview and validation (dry-run then confirm; synthetic rows only).

### Responsive/layout checks
- [ ] Desktop + mobile viewport (DevTools): home, catalogue, product detail, compare, enquiry, login/register, admin tables/forms.

### Negative/security checks
- [ ] Invalid login shows safe error.
- [ ] Protected admin pages require admin auth.
- [ ] Invalid form inputs show validation.
- [ ] Network/API failure shows user-facing error state (stop backend temporarily).
- [ ] No production API/DB used (confirm `.env.local` / backend env point to local).

## Observations / risks (from code inspection)
- Frontend depends on `NEXT_PUBLIC_API_URL`; local `.env.local` must point to `http://localhost:5000/api`.
- Email delivery is mock in dev/test; real delivery unconfigured (expected). Do not send real emails.
- Product image local storage is dev-only and not durable for hosted prod.
- Cross-origin auth cookie behavior should be verified in deployed HTTPS environment (not part of local QA).

## Final status
- **Manual browser QA:** NOT PASSED/NOT RUN (blocked by lack of interactive browser execution in this session).
- **Automated local regression/tests:** PASS (see table).
- No production data touched. No real emails sent.
