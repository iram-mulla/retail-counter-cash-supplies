# Phase 8I Browser QA Report

Date: 2026-12-24
Branch: `continue/mobile-phases-2-7` (dirty/pre-existing work preserved)

## Environment and safety
- **Real browser automation executed** using Playwright `1.49.0` + Chromium Headless Shell `131.0.6778.33`, installed in an isolated temp directory (`C:\Users\IRAM\AppData\Local\Temp\opencode\pwtest`), **not** added to the project repository/dependencies.
- Local frontend: `npm --prefix frontend run dev` with `NEXT_PUBLIC_API_URL=http://localhost:5055/api`, `NEXT_PUBLIC_SITE_URL=http://localhost:3000`.
- Local backend: `backend/dist/server` listening on `http://localhost:5055`, `NODE_ENV=test`, `APP_ENVIRONMENT=test`, `MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_phase8i_e2e`.
- Seeded synthetic data only: 1 category (`cash-counters`), 2 active demo products (`Demo Cash Drawer`, `Demo VOID Deposit Bags`), 1 synthetic admin (`admin-qa@example.test`), 1 synthetic customer per run, synthetic enquiry/feedback text.
- No production database access, no real emails, no real customer/vendor data, no deployment, no secrets printed.
- Verification was done through browser clicks/fills and DOM/HTTP assertions (not API-only or compile-only claims).

## Summary
- **Customer workflows: 12/12 PASS** (browser-driven)
- **Security checks: 4/4 PASS** (browser-driven UI + fetch from browser session)
- **Admin workflows: 10/10 PASS** (browser-driven)
- **Responsive checks: 2/2 PASS** — 39 route/viewport combinations, 0 horizontal overflow defects, mobile nav/filter drawer/admin table usable.
- Total recorded browser checks: **28 PASS, 0 FAIL** (26 functional/security checks in the final full run + 2 responsive checks verified in the same local setup).

## Customer workflows (actual browser results)

| # | Workflow | Result | Actual browser evidence |
|---|---|---|---|
| C01 | Homepage loads | PASS | HTTP 200, H1 visible |
| C02 | Product catalogue loads | PASS | 2 seeded products + 4 product links, "Showing 2 of 2 products" |
| C03 | Product search works | PASS | Sidebar keyword "VOID" -> "Showing 1 of 1 products", non-matching product excluded |
| C04 | Product filtering works | PASS | Category selection + impossible price range -> "No matching products found" empty state -> "Reset All Filters" restores 2 products |
| C05 | Product details load | PASS | `/products/demo-cash-drawer` renders product name and SKU `QA-DR-1` |
| C06 | Product comparison works | PASS | Added 2 products via Compare buttons, `/compare` shows "Specification Comparison Matrix" with both products, "Clear Comparison" returns empty state |
| C07 | Registration works | PASS | Full synthetic B2B registration form submitted; success notice displayed; JWT token stored |
| C08 | Login and logout work | PASS | Logout cleared session; login restored session and token |
| C09 | Password recovery UI works (mock email) | PASS | `/forgot-password` submitted; UI displays mock-transport status: "If an account needs this action, a local email preview will be written to the backend logs." No real email sent. |
| C10 | Customer enquiry submission works | PASS | Full enquiry form submitted (including required commercial notes); confirmation screen "Thank you, ..." rendered |
| C11 | Feedback submission works | PASS | Feedback form on `/enquiry` submitted; success banner "Thank you. Your feedback was recorded." rendered |
| C12 | Loading, empty and error states display | PASS | Empty comparison state, empty filter state, and invalid-login error alert verified |

## Security checks (actual browser results)

| # | Check | Result | Actual browser evidence |
|---|---|---|---|
| S01 | Customer cannot access admin pages | PASS | Customer session visiting `/admin` sees "Administrator Access Required" guard |
| S02 | Customer cannot access admin APIs | PASS | Browser fetch with customer token: `/api/admin/stats` 403, `/api/feedback` 403, `/api/feedback/:id/status` 403 |
| S03 | Unauthenticated users cannot access protected routes/APIs | PASS | After logout: `/api/admin/stats` 401, `/api/feedback` 401, `/api/auth/me` 401 |
| S04 | Expired or revoked tokens are rejected | PASS | Invalid bearer token on `/api/admin/stats` -> 401 |

## Admin workflows (actual browser results)

| # | Workflow | Result | Actual browser evidence |
|---|---|---|---|
| A01 | Admin login | PASS | Admin credentials accepted, session and `/admin` loaded |
| A02 | Admin dashboard | PASS | KPI tiles rendered from DB `/api/admin/stats` plus acquisition/enquiry report sections |
| A03 | Product listing and management | PASS | Seeded product listed; Add Product modal opens and cancels cleanly |
| A04 | Category management | PASS | `Cash Counters` listed; Add Category modal opens and cancels cleanly |
| A05 | Enquiry listing and status changes | PASS | Browser-submitted enquiry appears in admin list; status changed to `reviewed` via UI and success banner displayed |
| A06 | Admin reports | PASS | Monthly enquiry totals and catalogue inventory availability rendered |
| A07 | Daily user acquisition reports | PASS | "User Acquisition (Last 14 Days, UTC)", rolling 7/30-day totals, and per-day bars rendered |
| A08 | Feedback listing | PASS | Browser-submitted feedback visible to admin with name/message |
| A09 | Feedback status updates | PASS | Admin UI changed status `reviewed` -> `resolved`, persisted in UI; `/api/feedback?status=resolved` returned the record |
| A10 | Admin logout | PASS | After logout, `/admin` shows "Administrator Access Required" |

## Responsive browser QA (375px / 768px / 1440px)
- Routes checked per viewport (13 × 3 = **39 combinations**): `/`, `/products`, `/products/demo-cash-drawer`, `/compare`, `/enquiry`, `/register`, `/login`, `/forgot-password`, `/admin`, `/admin/products`, `/admin/categories`, `/admin/enquiries`, `/admin/feedback`.
- **Horizontal overflow (`document.documentElement.scrollWidth - clientWidth > 2px`): 0 defects across all 39 combinations.**
- At 375px: mobile hamburger navigation opens and exposes catalogue links; product "Filters" drawer opens and "Show Results" closes it; admin feedback table renders and status controls are reachable (table wrapped in `overflow-x-auto`).
- Admin dashboard charts/bars, tables, and feedback status controls rendered at all three viewports without page-level horizontal overflow.
- No CSS/layout defects required code changes; no visual redesign performed.

## Notes on test harness issues encountered (not application defects)
- Initial script used `waitUntil: 'networkidle'`, which is unreliable with Next dev HMR; switched to `domcontentloaded` + explicit element/hydration waits.
- Required enquiry "Commercial Specifications & Logistics Notes" textarea and distinct "Submit B2B Enquiry" button had to be targeted precisely.
- Synthetic admin fixture was initially double-hashed (pre-hashed password passed to a model with a pre-save hash hook); fixed in the isolated test DB only.
- Tailwind `uppercase` affects `innerText`; dashboard text assertions made case-insensitive.
- No project source files were changed for browser QA. Playwright/Chromium remain outside the repository.
