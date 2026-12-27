# Deployment Guide

This guide reflects the repository’s actual architecture and deployment pattern.

## 1) Intended deployment architecture

The project is designed for:

- Frontend: Vercel
- Backend: Render
- Database: MongoDB (local for development; MongoDB Atlas is the production recommendation)

This is consistent with the repo’s README and backend configuration.

## 2) What is currently required in the cloud

### Render (backend)

Create a Render Web Service for the backend:

- Service type: Web Service
- Root Directory: `backend`
- Build command (exact, safe with `NODE_ENV=production` at build time):

```bash
npm run build:render
```

Equivalent explicit commands: `npm install --include=dev --no-audit --no-fund && npm run build && npm prune --omit=dev --no-audit --no-fund`. `typescript` is a build-only devDependency: plain `npm install && npm run build` fails when `NODE_ENV=production` makes npm omit devDependencies. `build:render` installs devDependencies for `tsc`, compiles `dist/`, then prunes devDependencies so runtime starts with production dependencies only.

- Start command:

```bash
npm start
```

### Vercel (frontend)

Create a Vercel project for the frontend:

- Root Directory: `frontend`
- Build command:

```bash
npm run build
```

- Install command: default Vercel Node install
- Important: enable the Vercel setting to include files outside the root directory if required by the repo dependency layout

## 3) Environment variables by name

### Render environment variables

Set these in the Render dashboard:

- `NODE_ENV=production`
- `APP_ENVIRONMENT=production`
- `TRUST_PROXY_HOPS=1` only after verifying Render's single reverse-proxy hop on staging; leave unset (`0`) otherwise. Never set `true`/unbounded proxy trust.
- `PORT` (Render usually supplies this automatically; do not hardcode it)
- `MONGODB_URI` = your MongoDB connection string
- `JWT_SECRET` = strong random secret, at least 32 characters
- `CLIENT_URL` = exact deployed Vercel frontend origin, for example `https://your-app.vercel.app`
- `ADMIN_SETUP_SECRET` = required only if you want to use `/api/auth/seed-admin` for first admin setup
- `EMAIL_PROVIDER` = `disabled` until an approved email provider is configured
- `PRODUCT_IMAGE_PROVIDER` = `disabled` until approved persistent media storage is configured
- For approved Resend: `EMAIL_FROM`, `RESEND_API_KEY`
- For approved Brevo: `EMAIL_FROM`, `BREVO_API_KEY`
- For approved Cloudinary: `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`,
  `CLOUDINARY_API_SECRET`, and optionally `CLOUDINARY_FOLDER`

Do not expose or commit secret values in source code.

Provider adapters are prepared but are not configured or activated. Keep provider credentials in
the backend service's secret environment only; never add them to Vercel or mobile configuration.
See `documentation/PROVIDER_INTEGRATION.md` and `documentation/STAGING_ENVIRONMENT.md`.

### Vercel environment variables

Set these in the Vercel dashboard:

- `NEXT_PUBLIC_API_URL=https://<render-service>.onrender.com/api`
- `NEXT_PUBLIC_APP_NAME="Retail Counter & Cash Handling Supplies"`

Example:

```env
NEXT_PUBLIC_API_URL=https://retail-cash-api.onrender.com/api
NEXT_PUBLIC_APP_NAME="Retail Counter & Cash Handling Supplies"
```

## 4) Database recommendation

For production, use MongoDB Atlas instead of a local development database.

The backend does not run legacy product-price migrations during startup, and Mongoose automatic
index creation is disabled for production. Before a production release, review the required
indexes and apply any missing indexes deliberately after an approved backup. Do not run the
local-only legacy-price migration against Atlas.

Recommended steps:

1. Create or reuse a database named `retail_cash_supplies`
2. Create a MongoDB user with only the required permissions
3. Put the Atlas connection string in Render’s `MONGODB_URI`
4. Include the database name in the URI path, such as:

```text
mongodb+srv://<user>:<password>@<host>/<database>?retryWrites=true&w=majority
```

5. Allow Render outbound IPs in Atlas Network Access

## 5) CORS and production origin rules

The backend enforces CORS using `CLIENT_URL`:

- `CLIENT_URL` must match the actual Vercel frontend origin in production
- Multiple approved origins can be comma-separated if needed
- The backend will reject untrusted origins

This is implemented in `backend/src/server.ts`.

## 6) Frontend and backend connection in production

The frontend reads `NEXT_PUBLIC_API_URL` and constructs the API base from it.

If this value is wrong, the frontend cannot call the deployed backend correctly.

The correct production pattern is:

```env
NEXT_PUBLIC_API_URL=https://<render-service>.onrender.com/api
```

## 7) Do I need to update Render and Vercel?

### Short answer

Yes, if you want to deploy the app to the cloud, you need to configure both services in their dashboards. The repo itself is already structured for this pattern, but the cloud services are not configured from the codebase alone.

### Answer category

- Render update required: Yes
- Vercel update required: Yes
- No repo code change required solely for deployment architecture: Yes

### Why

- The code expects a deployed backend origin and a deployed frontend origin
- The backend checks `CLIENT_URL` in production
- The frontend reads `NEXT_PUBLIC_API_URL` during production builds
- The repo does not include a live Render or Vercel dashboard configuration

## 8) Exact deployment steps

### Render steps

1. Log in to Render
2. Create a new Web Service
3. Connect the GitHub repo
4. Choose the repository and set Root Directory to `backend`
5. Use build command:

```bash
npm run build:render
```

   (equivalent to `npm install --include=dev --no-audit --no-fund && npm run build && npm prune --omit=dev --no-audit --no-fund`; required because `NODE_ENV=production` omits the TypeScript devDependency)

6. Use start command:

```bash
npm start
```

7. Add environment variables:
   - `NODE_ENV=production`
   - `MONGODB_URI=<Atlas-or-production-mongo-uri>`
   - `JWT_SECRET=<strong secret>`
   - `CLIENT_URL=https://<your-vercel-app>.vercel.app`
   - `ADMIN_SETUP_SECRET=<optional strong secret>`
8. Save and deploy
9. Verify the Render health endpoint:

```text
https://<render-service>.onrender.com/api/health
```

### Vercel steps

1. Log in to Vercel
2. Import the project
3. Set Root Directory to `frontend`
4. Use build command:

```bash
npm run build
```

5. Add environment variables:
   - `NEXT_PUBLIC_API_URL=https://<render-service>.onrender.com/api`
   - `NEXT_PUBLIC_APP_NAME="Retail Counter & Cash Handling Supplies"`
6. Ensure repo-level dependency behavior is accounted for (the frontend references the repo root package)
7. Deploy the project
8. Verify the site loads and the frontend calls the backend successfully

## 9) Redeploy rules

Redeploy only after:

- code changes that affect runtime behavior
- environment variable updates
- backend URL changes
- database or authentication config changes

For ordinary local work, you do not need to redeploy continuously. Redeploy only when the application or config changes are ready for production.

## 10) Production verification checklist

After deployment, verify all of these:

- frontend loads on the Vercel domain
- backend health returns `200` on Render
- `NEXT_PUBLIC_API_URL` points to the live backend
- `CLIENT_URL` on the backend matches the live Vercel frontend URL
- MongoDB is reachable from Render
- admin login works only for authorized users
- catalogue pages load
- enquiry form submits successfully
- no secret values are committed to the repo

## 11) Current deployment status in this workspace

No live Render or Vercel dashboard access was provided in this environment, so actual cloud deployment results cannot be claimed as verified.

The repo is correctly structured for Render + Vercel deployment, and the required settings are known, but they still need to be set in the actual cloud dashboards.

## 12) Final deployment conclusion

The project is code-complete for the approved local milestone scope and deployable with the intended Render + Vercel architecture, but actual cloud deployment requires live dashboard configuration and credentials that are outside the local repo itself.

## 13) Native mobile app distribution

The Expo app under `mobile/` is a separate native client that reuses the Render API. It is not deployed through Vercel and no mobile store release is configured in this repository.

Before creating a store-ready Android/iOS build:

1. Set `EXPO_PUBLIC_API_URL` to the production Render API URL ending in `/api`. This value is bundled into the app and must be public, with no credentials.
2. Set unique Android `android.package` and iOS `ios.bundleIdentifier` values in `mobile/app.json`, chosen and controlled by the app owner.
3. Configure an Expo application/build profile and the required signing credentials in the Expo account.
4. Build and test the resulting Android/iOS artifacts on target devices before distribution.

Local development uses Expo Go or an emulator and is documented in `PROJECT_RUN_GUIDE.md`. An Android bundle export is not the same as a signed installable store release.
