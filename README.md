# Retail Counter & Cash Handling Supplies

India-focused B2B catalogue and enquiry platform for retail counter and cash-handling supplies. This repository remains the existing Next.js, Express, TypeScript and MongoDB application; localization does not add checkout, payments or later milestones.

## Market settings

The shared market configuration is in [`backend/src/config/market.ts`](./backend/src/config/market.ts) and is imported by both applications:

- Country: India (`IN`); currency: INR (`₹`); locale: `en-IN`
- Time zone: `Asia/Kolkata`; timestamps are stored in UTC
- Indian mobile and PIN validation; GSTIN format validation only
- Business contact details remain clearly labelled placeholders until supplied by the administrator

Product prices are stored as integer paise (`pricePaise`) in MongoDB. REST responses expose `price` in rupees and the persisted paise value. The frontend formats rupee amounts with `Intl.NumberFormat('en-IN')`. Prices are illustrative and do not include configured tax, shipping or other charges.

## Stack and scope

- Frontend: Next.js 14, React 18, TypeScript, Tailwind CSS, Lucide React, Zod
- Backend: Node.js, Express, TypeScript, REST APIs, Zod, bcryptjs, JWT
- Database: MongoDB and Mongoose
- Existing milestone features: catalogue, categories, product details, comparison, customer accounts, enquiries and admin management
- Not included: shopping cart, checkout, payment gateway, advanced order tracking or mobile application

## Local setup

Prerequisites: Node.js 18+, npm 9+, and MongoDB.

1. Install dependencies:
   ```powershell
   npm install --prefix backend
   npm install --prefix frontend
   ```
2. Copy `backend\.env.example` to `backend\.env`. Set a unique random `JWT_SECRET` and a separate `ADMIN_SETUP_SECRET` (each at least 32 characters). Do not use the example placeholders as secrets.
3. Configure `frontend\.env.local` with `NEXT_PUBLIC_API_URL=http://localhost:5000/api`.
4. Start MongoDB using `mongodb://127.0.0.1:27017/retail_cash_supplies`.
5. Seed the demonstration catalogue (safe to rerun):
   ```powershell
   npm run seed:backend
   ```
   The seed updates demonstration categories and products only; it does not delete or create customer accounts or enquiries.
6. Start the API and frontend in separate terminals:
   ```powershell
   npm run dev:backend
   npm run dev:frontend
   ```

The frontend is served at `http://localhost:3000`; API health is at `http://localhost:5000/api/health`.

## Deployment settings

The monorepo deploys as two services; no application stack changes or committed secrets are required.

- **Vercel:** choose the Next.js framework preset and set the Root Directory to `frontend`. Enable **Include source files outside of the Root Directory in the Build Step**, because the frontend package references the repository-root package. Use `npm run build` as the build command. Set the Production environment variable `NEXT_PUBLIC_API_URL` to the Render API base URL ending in `/api` (for example, `https://<render-service>.onrender.com/api`).
- **Render:** create a Node web service with Root Directory `backend`, build command `npm install && npm run build`, and start command `npm start`. Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), and `CLIENT_URL` to the exact Vercel site origin. Multiple explicitly approved origins can be comma-separated. Render supplies `PORT`; do not hardcode it. `ADMIN_SETUP_SECRET` is needed only if provisioning an administrator through `/api/auth/seed-admin`.
- **MongoDB Atlas:** reuse or create the `retail_cash_supplies` database, create a database user with only the required database permissions, and put the Atlas connection string in Render's `MONGODB_URI` setting. Include `/retail_cash_supplies` in the URI path. Configure Atlas Network Access for the Render service's outbound IPs; do not put database credentials in frontend settings or source control.

The API health URL is `https://<render-service>.onrender.com/api/health`. On production, health reports `503` if MongoDB is disconnected. Configure the Render environment variables and Atlas network access before starting the service. First startup also runs the documented non-dropping legacy-price migration; do not point it at a live database until its existing product data has been reviewed and backed up. Do not run the seed script against a reused production database.

## Administrator provisioning

Public registration always creates a customer account. Create the first administrator using `POST /api/auth/seed-admin` with `name`, `email`, `password` and the configured `setupSecret`. Provisioning is disabled unless a separate secret of at least 32 characters is configured, is rate-limited, and cannot promote an existing customer. Do not commit credentials or secrets.

## Data safety and demonstrations

The database connection migrates legacy product amounts without converting them: old values are preserved in hidden legacy fields, marked unavailable for display and assigned INR only as the application's current currency. Rerunning the seed explicitly replaces its known demo catalogue entries with clearly labelled illustrative INR amounts. No collections are dropped.

Product specs, compatibility, stock and prices require supplier confirmation. No RBI, bank or other regulatory approval is claimed. GSTIN checks validate format only, not registration or active status. Applicable GST is not calculated automatically.

See [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md), [`DATABASE_SCHEMA.md`](./DATABASE_SCHEMA.md), [`DEVELOPMENT_PLAN.md`](./DEVELOPMENT_PLAN.md), [`TESTING_REPORT.md`](./TESTING_REPORT.md), [`PROGRESS_REPORT.md`](./PROGRESS_REPORT.md), [`PROJECT_COMPLETION_REPORT.md`](./PROJECT_COMPLETION_REPORT.md), [`ADMIN_PANEL_TEST_GUIDE.md`](./ADMIN_PANEL_TEST_GUIDE.md) and [`COMMERCE_FUTURE_PLAN.md`](./COMMERCE_FUTURE_PLAN.md). The commerce plan is design-only; checkout, payments and order tracking are not implemented.
