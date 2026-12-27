# Phase 8S — Stock Availability Dropdown: End-to-End Verification with Matching Isolated Test Data

Date: 2026-12-26
Branch / HEAD: `continue/mobile-phases-2-7` / `a9758b1` (unchanged)
Frontend: `http://localhost:3000` (`frontend/.env.local` unchanged: `NEXT_PUBLIC_API_URL=http://localhost:5000/api`)
Backend: `http://localhost:5000/api` (temporarily pointed at isolated `retail_cash_stock_browser_test` for this test, then restored to the normal `retail_cash_supplies` database)

## 1. Reinvestigation of the complete flow (source-verified)

| Layer | File / evidence | Finding |
|---|---|---|
| A. Dropdown selection + React state | `frontend/app/categories/[slug]/page.tsx:41,272-285` | `<select value={stockStatus} onChange={(e) => { setStockStatus(e.target.value); setPage(1); }}>` renders five options from `CATEGORY_STOCK_OPTIONS`: `''`, `in_stock`, `low_stock`, `made_to_order`, `unverified`. Correct. |
| B. Frontend filtering / query construction | `frontend/lib/categoryStockFilter.ts:26-44`, `frontend/app/categories/[slug]/page.tsx:76-92` | `buildCategoryProductQuery()` sets `category=slug`, `stockStatus` only when non-empty, plus `search`, `brand`, `minPrice`, `maxPrice`, `specificationKey/Value`, `sortBy`, `page`, `limit=9`. No client-side filtering or hardcoded results. Correct. |
| C. API request | `frontend/lib/api.ts:1-48` | Calls `${NEXT_PUBLIC_API_URL}${endpoint}` = `http://localhost:5000/api/products?...`. Correct. |
| D. Backend controller + MongoDB filter | `backend/src/controllers/productController.ts:19,71-75,187-190`; `backend/src/utils/queryParams.ts` | `getCsvQueryParam(req.query.stockStatus, 'stockStatus', STOCK_STATUSES, 5)` validates against `['in_stock','low_stock','made_to_order','out_of_stock','unverified']`; `query.stockStatus = { $in: statuses }` is combined with category/brand/price/spec/search/sort/pagination. Correct. |
| E. Product schema + actual demo data | `backend/src/models/Product.ts:125-130`; `backend/src/scripts/seed.ts:330`; live DB `retail_cash_supplies` | Schema enum includes all five values, default `'unverified'`. Seed sets `stockStatus: 'unverified'` on all 12 demo products. Live DB read-only check: `4` categories, `12` products, `[{_id:'unverified',count:12}]`. **This is the actual cause of the reported symptom (E: correct filtering, missing verified stock-status data in the normal demo DB).** |
| F. Product cards / stock labels & empty state | `frontend/components/products/ProductCard.tsx:41-43`; `frontend/components/ui/Badge.tsx:40-83`; `frontend/app/categories/[slug]/page.tsx:416-456` | `StockBadge` maps `in_stock → In Stock`, `low_stock → Low Stock`, `made_to_order → Made To Order`, `unverified → Availability Unverified`. Empty state shows explanatory hint + "Show All Stock Levels" / "Reset All Filters". Correct — but **an empty-state message is not a demonstration of visible filtering**. |

Classification: **E (incorrect/missing stock-status data for the three middle options in the normal demo dataset)** — not A, B, C, D, or F. The 12 demo products remain `unverified` and were not modified.

## 2. Isolated synthetic fixture dataset (normal demo DB untouched)

A dedicated local test database `retail_cash_stock_browser_test` was created on loopback MongoDB `127.0.0.1:27017` with one explicitly labelled test category (`stock-filter-verification`, name `[ISOLATED TEST] Stock Availability Verification Category`) and four explicitly labelled synthetic fixtures (no fabricated vendor information, `dataOrigin: 'unverified'`):

| SKU | Name | `stockStatus` | Brand | Price (INR) |
|---|---|---|---|---:|
| `ISOTEST-IN-001` | `[ISOLATED TEST] In Stock Sample` | `in_stock` | IsoTest Brand A | 100 |
| `ISOTEST-LOW-001` | `[ISOLATED TEST] Low Stock Sample` | `low_stock` | IsoTest Brand B | 200 |
| `ISOTEST-MTO-001` | `[ISOLATED TEST] Made To Order Sample` | `made_to_order` | IsoTest Brand C | 300 |
| `ISOTEST-UNV-001` | `[ISOLATED TEST] Availability Unverified Sample` | `unverified` | IsoTest Brand D | 400 |

The local backend on port 5000 was temporarily restarted with `MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_stock_browser_test` so that the **unchanged frontend** (`http://localhost:3000/categories/stock-filter-verification`, `NEXT_PUBLIC_API_URL=http://localhost:5000/api`) exercised the real browser → Express → MongoDB flow against these four matching records.

## 3. Required five-option evidence table (actual browser + network + DB)

| Option | Selected correctly | API correct | Database results correct | Browser products correct | Result |
|---|---|---|---|---|---|
| All Stock Levels (`''`) | Yes (`select.value === ''`) | `GET http://localhost:5000/api/products?category=stock-filter-verification&sortBy=featured&page=1&limit=9` → 200, `total=4`, `totalPages=1` | 4 matching products (`in_stock`, `low_stock`, `made_to_order`, `unverified`) | `Showing 4 of 4 items`; 4 cards: `isotest-in-001`, `isotest-low-001`, `isotest-mto-001`, `isotest-unv-001`; badges `In Stock`, `Low Stock`, `Made To Order`, `Availability Unverified` | **PASS** |
| In Stock Only (`in_stock`) | Yes (`'in_stock'`) | `...&stockStatus=in_stock&sortBy=featured&page=1&limit=9` → 200, `total=1` | `ISOTEST-IN-001:in_stock` | `Showing 1 of 1 items`; only `isotest-in-001`, badge `In Stock` | **PASS** |
| Low Stock (`low_stock`) | Yes (`'low_stock'`) | `...&stockStatus=low_stock&sortBy=featured&page=1&limit=9` → 200, `total=1` | `ISOTEST-LOW-001:low_stock` | `Showing 1 of 1 items`; only `isotest-low-001`, badge `Low Stock` | **PASS** |
| Made to Order (`made_to_order`) | Yes (`'made_to_order'`) | `...&stockStatus=made_to_order&sortBy=featured&page=1&limit=9` → 200, `total=1` | `ISOTEST-MTO-001:made_to_order` | `Showing 1 of 1 items`; only `isotest-mto-001`, badge `Made To Order` | **PASS** |
| Availability Unverified (`unverified`) | Yes (`'unverified'`) | `...&stockStatus=unverified&sortBy=featured&page=1&limit=9` → 200, `total=1` | `ISOTEST-UNV-001:unverified` | `Showing 1 of 1 items`; only `isotest-unv-001`, badge `Availability Unverified` | **PASS** |

Sequential re-selection `in_stock → ''` also worked (`1 of 1 → 4 of 4`), confirming repeated changes and reset work. No empty state appeared for any of the five options with matching data.

## 4. Combination verification through the browser (exact requests and results)

| UI combination | Exact API request | Response `total` / SKUs | Browser result |
|---|---|---|---|
| `in_stock` + search `In Stock` | `...?category=stock-filter-verification&search=In+Stock&stockStatus=in_stock&sortBy=featured&page=1&limit=9` | 1 / `ISOTEST-IN-001` | 1 of 1, `isotest-in-001`, `In Stock` badge |
| `low_stock` + brand `IsoTest Brand B` | `...?category=stock-filter-verification&brand=IsoTest+Brand+B&stockStatus=low_stock&sortBy=featured&page=1&limit=9` | 1 / `ISOTEST-LOW-001` | 1 of 1, `isotest-low-001`, `Low Stock` badge |
| `made_to_order` + `minPrice=250` + `maxPrice=350` + `sortBy=price-asc` | `...?category=stock-filter-verification&stockStatus=made_to_order&minPrice=250&maxPrice=350&sortBy=price-asc&page=1&limit=9` | 1 / `ISOTEST-MTO-001` | 1 of 1, `isotest-mto-001`, `Made To Order` badge |
| All + `sortBy=price-desc` | `...?category=stock-filter-verification&sortBy=price-desc&page=1&limit=9` | 4 / `ISOTEST-UNV-001, ISOTEST-MTO-001, ISOTEST-LOW-001, ISOTEST-IN-001` | 4 of 4 in descending price order |
| `low_stock` + `specificationKey=Material` + `specificationValue=Cotton` | `...?category=stock-filter-verification&stockStatus=low_stock&specificationKey=Material&specificationValue=Cotton&sortBy=price-asc&page=1&limit=9` | 1 / `ISOTEST-LOW-001` | 1 of 1, `isotest-low-001` |
| Clear All | `...?category=stock-filter-verification&sortBy=featured&page=1&limit=9` | 4 / all four | 4 of 4, stock select reset to `''` |

**Pagination (browser UI):** 8 additional clearly labelled `[ISOLATED TEST] Pagination Sample` fixtures were temporarily added to the isolated DB only (total 12). Browser showed `Showing 9 of 12 items`, `Page 1 of 2`; clicking **Next** sent `GET /api/products?category=stock-filter-verification&sortBy=featured&page=2&limit=9` → 200 and rendered `Showing 3 of 12 items`, `Page 2 of 2`. Selecting `in_stock` from page 2 reset to page 1 and sent `...&stockStatus=in_stock&sortBy=featured&page=1&limit=9` → 200, `total=3`, all three `In Stock` cards displayed.

Backend integration suite additionally covers all five options and combinations with 6 synthetic fixtures (10 assertions in `backend/src/scripts/testApi.ts`).

## 5. Why the normal demo page still shows zero for the three middle options

On `http://localhost:3000/categories/money-counting-bands`, live DB `retail_cash_supplies` has 3 products, all `stockStatus: 'unverified'`. Exact API responses from that page:

- `GET /api/products?category=money-counting-bands&sortBy=featured&page=1&limit=9` → `total=3`
- `GET /api/products?category=money-counting-bands&stockStatus=in_stock&sortBy=featured&page=1&limit=9` → `total=0`
- `GET /api/products?category=money-counting-bands&stockStatus=low_stock&sortBy=featured&page=1&limit=9` → `total=0`
- `GET /api/products?category=money-counting-bands&stockStatus=made_to_order&sortBy=featured&page=1&limit=9` → `total=0`
- `GET /api/products?category=money-counting-bands&stockStatus=unverified&sortBy=featured&page=1&limit=9` → `total=3`

Those zeros are correct database results for the current demo data, **not** a successful demonstration of visible filtering. To see all five options display matching products in the normal demo UI, the owner must supply genuine supplier-confirmed stock availability data (or explicitly approve a labelled separate test dataset in the normal DB). Demo products were deliberately left `unverified`.

## 6. Cleanup, safety and unchanged configuration

- Isolated backend stopped; `retail_cash_stock_browser_test` dropped; original backend restarted with `npm --prefix backend run dev` using original `backend/.env`. Verified `/api/health/ready` 200 and `money-counting-bands` again showing `3 of 3` demo products, all `Availability Unverified`.
- `retail_cash_supplies` read-only final check: `4` categories, `12` products, `[{"_id":"unverified","count":12}]` — no existing products or categories deleted or modified.
- `frontend/.env.local` unchanged (109 bytes): `NEXT_PUBLIC_API_URL=http://localhost:5000/api`, `NEXT_PUBLIC_APP_NAME="Retail Counter & Cash Handling Supplies"`.
- No website URL, API URL/endpoint, category route, product route, MongoDB connection config, Render/Vercel config, or env var name changed. No commits, pushes, merges, deployments, paid services, or production data access.

## 7. Files modified in this phase

**No application source files were modified** — the flow was verified as correct once matching data was supplied. Only this evidence report was added: `PHASE_8S_STOCK_FILTER_END_TO_END_FIXTURE_VERIFICATION.md`. All prior Phase 8R changes remain intact and uncommitted.

## 8. Tests and builds executed (fresh, this phase)

- `npm --prefix backend run build` → exit 0
- `npm --prefix backend run test:api` (isolated `retail_cash_8s_final_test`, dropped) → **155 PASSED / 0 FAILED**
- `npm --prefix frontend test` → **13 PASS / 0 FAIL**
- `npm --prefix frontend run build` → exit 0
- `npm --prefix mobile run typecheck` → exit 0; `npm --prefix mobile test` → **8 PASS / 0 FAIL**; `npm --prefix mobile run lint` → 0 errors / 14 warnings
- Production dependency audits (prior phase, unchanged dependencies): 0 vulnerabilities in backend/frontend/mobile
