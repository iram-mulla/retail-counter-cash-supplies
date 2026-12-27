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

- Frontend: Next.js 15, React 18, TypeScript, Tailwind CSS, Lucide React, Zod 4
- Backend: Node.js, Express, TypeScript, REST APIs, Zod, bcryptjs, JWT
- Database: MongoDB and Mongoose
- Mobile app: Expo SDK 58, React Native, TypeScript, Expo Router, Expo SecureStore, NetInfo
- Existing milestone features: catalogue, categories, product details, comparison, customer accounts, enquiries and admin management
- Mobile app: native onboarding, sign-in/registration, product browsing, product details, quote enquiries and account screens; it reuses the existing REST backend
- Not included: shopping cart, checkout, payment gateway or advanced order tracking

## Local setup

Prerequisites: Node.js 20.19+, npm 9+, and MongoDB.

1. Install dependencies (run each from its own folder; npm `--prefix` installs from this
   repository path can rewrite the workspace `package.json`, so `cd` instead):
   ```powershell
   cd backend; npm install; cd ..\frontend; npm install; cd ..
   ```
2. Copy `backend\.env.example` to `backend\.env`. Set a unique random `JWT_SECRET` and a separate `ADMIN_SETUP_SECRET` (each at least 32 characters). Do not use the example placeholders as secrets.
3. Configure `frontend\.env.local` with `NEXT_PUBLIC_API_URL=http://localhost:5000/api`.
4. Start MongoDB using `mongodb://127.0.0.1:27017/retail_cash_supplies`.
5. Seed the demonstration catalogue (safe to rerun):
   ```powershell
   npm run seed:backend
   ```
   The seed is restricted to local MongoDB and refuses production mode or remote database hosts.
   It updates demo records only, refuses SKU conflicts with non-demo products, and does not create
   or delete customer accounts or enquiries. Demo product prices, specifications and availability
   are illustrative and must be verified with a supplier before being presented as real offers.
6. Start the API and frontend in separate terminals:
   ```powershell
   npm run dev:backend
   npm run dev:frontend
   ```

The frontend is served at `http://localhost:3000`; API health is at `http://localhost:5000/api/health`.
In `development` and `test`, registration, verification and password recovery use a local mock
email transport: one-time links are written to the backend console and are **not delivered to an
inbox**. Mock email is disabled in production and in other environments. No paid provider or
email credentials are configured. Before a production email release, an approved provider,
verified sender identity, provider credentials and production web/mobile link domains will be
required; store those credentials in Render environment variables, never in Git.

## Administrator catalogue and media

The existing admin pages support product and category create, edit and delete operations. New
products default to Draft, are marked as vendor-origin, and do not receive a demo disclaimer.
Vendor references are visible only to administrators. Product and category inputs are validated
by the API; product prices remain stored as integer paise.

Administrators can upload JPEG, PNG or WebP product images (maximum 5 MB) through
`POST /api/admin/product-images`. In development, validated files are saved under
`backend/uploads/products/` with generated filenames; this directory is gitignored. Uploads are
disabled outside development/test until persistent storage is configured. Local server disk is
not durable storage on Render and must not be used for production images.

The product admin page provides a CSV template and preview. Imports require a dry-run followed
by explicit confirmation, accept at most 500 validated rows, default to Draft, and never update
existing products. The CSV `images` and `specifications` columns contain JSON. If concurrent
catalogue changes cause a unique-key conflict during the final insert, review the catalogue before
retrying; the API reports whether a partial ordered insert is known or uncertain.

No image-hosting service is integrated. Before production uploads are enabled, choose and approve
a durable object-storage/CDN provider and configure its credentials and bucket/policy. No
Cloudinary account, paid service or production storage configuration has been activated.

## Mobile app setup

The Expo app is in `mobile/` and uses native React Native screens (Expo Router, SecureStore and NetInfo) rather than embedding or reusing the website UI. It calls the existing public REST API and never embeds MongoDB credentials, JWT secrets or admin credentials.

1. Install mobile dependencies from inside the folder (avoid `npm --prefix` installs from the
   repository root; npm can rewrite the workspace `package.json`):
   ```powershell
   cd mobile
   npm install
   cd ..
   ```
2. Copy the mobile environment example:
   ```powershell
   Copy-Item .\mobile\.env.example .\mobile\.env
   ```
3. Configure `EXPO_PUBLIC_API_URL` in `mobile/.env`:
   - **Physical devices, 4G/5G and any external Wi-Fi (recommended):** the deployed Render API base URL, `https://retail-cash-backend.onrender.com/api`. Release builds reject `http://`, `localhost` and private LAN addresses.
   - **Local backend development only:** Android emulator `http://10.0.2.2:5000/api`, iOS simulator `http://localhost:5000/api`, or the development computer's LAN IP for a physical device on the same network.
4. With the configured public API available, start Expo from the repository root:
   ```powershell
   npm run dev:mobile
   ```
   Scan the Expo QR code with Expo Go, or press `a` to open an Android emulator. A simulator/emulator is not included in this repository.
5. To launch directly on an available Android emulator:
   ```powershell
   npm run android:mobile
   ```
6. Verify the mobile project:
   ```powershell
   npm --prefix mobile run typecheck
   npm --prefix mobile test
   ```

`EXPO_PUBLIC_API_URL` is included in the mobile application bundle; it must contain only the public API origin/path, never credentials. Production builds must not depend on a laptop, Metro, `localhost` or a LAN address. The local `.env` is gitignored; the EAS preview/production profiles in `mobile/eas.json` use the production Render URL. The separate staging profile uses a guarded placeholder until an approved staging API URL exists and generates a distinct staging app identifier. See `documentation/DEVELOPMENT_PROGRESS.md` for current verification status and remaining production data steps.

## Deployment settings

The monorepo deploys as two services; no application stack changes or committed secrets are required.

- **Vercel:** choose the Next.js framework preset and set the Root Directory to `frontend`. Enable **Include source files outside of the Root Directory in the Build Step**, because the frontend package references the repository-root package. Use `npm run build` as the build command. Set the Production environment variable `NEXT_PUBLIC_API_URL` to the Render API base URL ending in `/api` (`https://retail-cash-backend.onrender.com/api`).
- **Render:** create a Node web service with Root Directory `backend`, build command `npm run build:render` (`npm install --include=dev --no-audit --no-fund && npm run build && npm prune --omit=dev --no-audit --no-fund`), and start command `npm start`. Set `NODE_ENV=production`, `MONGODB_URI`, `JWT_SECRET` (at least 32 characters), and `CLIENT_URL` to the exact Vercel site origin. Multiple explicitly approved origins can be comma-separated. Set `TRUST_PROXY_HOPS=1` only after verifying the single reverse-proxy hop on staging; never use unbounded `trust proxy`. Render supplies `PORT`; do not hardcode it. `ADMIN_SETUP_SECRET` is needed only if provisioning an administrator through `/api/auth/seed-admin`.
- **MongoDB Atlas:** reuse or create the `retail_cash_supplies` database, create a database user with only the required database permissions, and put the Atlas connection string in Render's `MONGODB_URI` setting. Include `/retail_cash_supplies` in the URI path. Configure Atlas Network Access for the Render service's outbound IPs; do not put database credentials in frontend settings or source control.

The API health URL is `https://retail-cash-backend.onrender.com/api/health`. On production, health reports `503` if MongoDB is disconnected. Configure the Render environment variables and Atlas network access before starting the service. The API no longer runs a legacy-price data migration when connecting. Its explicit migration command is restricted to loopback `_test` databases and cannot target Atlas. The production catalogue was previously observed empty; verify current state in the owner dashboard before any separately approved seed. Do not run the seed script against a reused production database.

The local product-image endpoint intentionally returns `503` in production until persistent
storage is configured; do not enable it by mounting Render's ephemeral filesystem. No database
migration or Atlas manual action is required for the optional vendor-reference field; it is not
indexed, and existing product documents remain valid.

## Administrator provisioning

Public registration always creates a customer account. Create the first administrator using `POST /api/auth/seed-admin` with `name`, `email`, `password` and the configured `setupSecret`. Provisioning is disabled unless a separate secret of at least 32 characters is configured, is rate-limited, and cannot promote an existing customer. Do not commit credentials or secrets.

## Data safety and demonstrations

The database connection migrates legacy product amounts without converting them: old values are preserved in hidden legacy fields, marked unavailable for display and assigned INR only as the application's current currency. Rerunning the seed explicitly replaces its known demo catalogue entries with clearly labelled illustrative INR amounts. No collections are dropped.

Product specs, compatibility, stock and prices require supplier confirmation. No RBI, bank or other regulatory approval is claimed. GSTIN checks validate format only, not registration or active status. Applicable GST is not calculated automatically.

See [`API_DOCUMENTATION.md`](./API_DOCUMENTATION.md), [`DATABASE_SCHEMA.md`](./DATABASE_SCHEMA.md), [`DEVELOPMENT_PLAN.md`](./DEVELOPMENT_PLAN.md), [`TESTING_REPORT.md`](./TESTING_REPORT.md), [`PROGRESS_REPORT.md`](./PROGRESS_REPORT.md), [`PROJECT_COMPLETION_REPORT.md`](./PROJECT_COMPLETION_REPORT.md), [`ADMIN_PANEL_TEST_GUIDE.md`](./ADMIN_PANEL_TEST_GUIDE.md) and [`COMMERCE_FUTURE_PLAN.md`](./COMMERCE_FUTURE_PLAN.md). The commerce plan is design-only; checkout, payments and order tracking are not implemented.
