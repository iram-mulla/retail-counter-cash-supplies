# Testing Report

## Test environment

The API suite was run against a separate local database:

```text
mongodb://127.0.0.1:27017/retail_cash_supplies_test
```

It creates unique temporary API fixtures and removes them after the run. The demo seed was checked twice in this test database; it resulted in four categories and twelve demo products, with no user or enquiry records created.

## Commands

From the repository root in PowerShell:

```powershell
npm run build:backend
npm run build:frontend

$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/retail_cash_supplies_test'
npm run test:api
npm run seed:backend
npm run seed:backend
Remove-Item Env:\MONGODB_URI
```

Start MongoDB first. If the Windows MongoDB service is unavailable, create a local data directory and run `mongod --dbpath "$env:USERPROFILE\mongodb-test-data"` in a separate terminal.

## Automated coverage

- Health, category and product endpoints; search, category pagination and product detail
- Database-aware health readiness and CORS allow/deny behavior
- Product specification filtering, invalid filter rejection and literal matching
- INR rupee API values and integer-paise persistence
- Legacy price preservation without converting old values
- Customer registration, India location fields, password hashing, login and profile retrieval
- Invalid phone, PIN and GSTIN rejection
- Customer/admin authorization
- Product create, update and delete
- Guest and signed-in enquiries, customer association and enquiry status history
- Rejection of non-INR product currency

## Results

- `npm run build:backend` — **PASS**
- `npm run build:frontend` — **PASS** (optimized production build and type validation)
- `npm run test:api` — **PASS: 34 passed, 0 failed**
- `npm run seed:backend` run twice in the isolated database — **PASS** (four categories, twelve products; no users or enquiries added)
- Local HTTP smoke check — **PASS** (API health returned `ok`; four categories and twelve INR products; `/products` returned HTTP 200)
- `git diff --check` — **PASS**
- Live local MongoDB and demo seed — **PASS** (four categories and twelve demonstration products)
- Live API health — **PASS** (`ok`, database `connected`)
- Live homepage — **PASS** (HTTP 200)
- Live product catalogue — **PASS** (HTTP 200)

The homepage and forms were visually checked previously at mobile/desktop widths. The latest mobile filter drawer interactions have not yet been visually exercised; manually test them after starting both servers.

## Manual browser checklist

- At `/products`, open **Filters** on a phone-sized viewport; verify the drawer opens, filtering works, and **Show Results**, the close icon, and the backdrop close it.
- Repeat on a category page such as `/categories/counterfeit-detector-pens`.
- Try a specification field/value pair, then search, price and stock filters; verify clearing filters resets the listing.
- Add products to comparison and check price/specification differences.
- Submit a guest enquiry, then use an admin account to review it and update its status.
- In the admin area, create/edit a test product and category, then remove the test records.

## Scope note

This report verifies the requested first 45% milestone scope only. It is not a claim that the complete PRD—including conditional ordering, checkout, payment or future-enhancement work—is complete.
