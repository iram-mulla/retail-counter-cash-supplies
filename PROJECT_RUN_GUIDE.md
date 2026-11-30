# Project Run Guide

This guide reflects the actual repository configuration and is meant for a beginner using Windows + VS Code.

## 1) Prerequisites

Install these on your Windows PC before running the app:

- Node.js 18 or newer
- npm 9 or newer
- MongoDB Community Server 8.x or a running MongoDB instance
- VS Code
- PowerShell (built into Windows)

Check versions:

```powershell
node -v
npm -v
mongod --version
```

If `mongod` is not installed or the MongoDB service is not running, start MongoDB manually as shown below.

## 2) Clone and open the project

Open PowerShell in VS Code and navigate to the repo:

```powershell
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
```

## 3) Install dependencies

From the repo root, use `cd` rather than `npm --prefix` for installs. From this repository
path, `npm --prefix <workspace> install` can rewrite the workspace `package.json` and
reintroduce the removed self-dependency.

```powershell
cd backend; npm install; cd ..
cd frontend; npm install; cd ..
cd mobile; npm install; cd ..
```

What this does:
- installs the Express/TypeScript backend dependencies
- installs the Next.js frontend dependencies
- installs the Expo/React Native app dependencies

## 4) Configure environment variables

### Backend

Copy the example file:

```powershell
Copy-Item .\backend\.env.example .\backend\.env
```

Open `backend/.env` and set meaningful values:

```env
PORT=5000
NODE_ENV=development
MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_supplies
JWT_SECRET=replace-with-a-random-secret-of-at-least-32-characters
JWT_EXPIRES_IN=7d
CLIENT_URL=http://localhost:3000
ADMIN_SETUP_SECRET=replace-with-a-separate-random-secret-of-at-least-32-characters
```

Important:
- `JWT_SECRET` must be at least 32 characters
- `ADMIN_SETUP_SECRET` must also be at least 32 characters
- Do not use the example placeholders as secrets

### Frontend

Copy the example file:

```powershell
Copy-Item .\frontend\.env.example .\frontend\.env.local
```

Open `frontend/.env.local` and verify:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
NEXT_PUBLIC_APP_NAME="Retail Counter & Cash Handling Supplies"
```

## 5) Start MongoDB

Use one of these methods.

### Option A: Start the Windows MongoDB service

If MongoDB was installed as a Windows service:

```powershell
net start MongoDB
```

### Option B: Run MongoDB directly from PowerShell

If the service is unavailable, start MongoDB manually:

```powershell
$mongoDataPath = "E:\Ricoz\Retail Counter & Cash Handling  Supplies\mongodb_data"
$mongoLogPath = "E:\Ricoz\Retail Counter & Cash Handling  Supplies\mongodb_data\mongod.log"
New-Item -ItemType Directory -Force -Path $mongoDataPath | Out-Null
mongod --dbpath $mongoDataPath --logpath $mongoLogPath --bind_ip 127.0.0.1 --port 27017
```

This command keeps the MongoDB process running in that terminal. Leave it open.

## 6) Start the backend

Open a new terminal in VS Code.

Use Terminal 2 – Backend and run:

```powershell
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
npm run dev:backend
```

This runs:

```powershell
npm --prefix backend run dev
```

The backend starts on:

- http://localhost:5000
- Health endpoint: http://localhost:5000/api/health

## 7) Start the frontend

Open a new terminal in VS Code.

Use Terminal 3 – Frontend and run:

```powershell
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
npm run dev:frontend
```

This runs:

```powershell
npm --prefix frontend run dev
```

The frontend starts on:

- http://localhost:3000

## 7a) Start the mobile app (optional)

The mobile app uses native screens and the same backend API. Open another VS Code terminal from the repository root.

Copy the mobile environment example once:

```powershell
Copy-Item .\mobile\.env.example .\mobile\.env
```

In `mobile/.env`, use the API address appropriate for the simulator/device:

- Android emulator: `EXPO_PUBLIC_API_URL=http://10.0.2.2:5000/api`
- iOS simulator: `EXPO_PUBLIC_API_URL=http://localhost:5000/api`
- Physical phone: `EXPO_PUBLIC_API_URL=http://<your-computer-LAN-IP>:5000/api`
- Production: set the Render API base URL ending in `/api`

Start Expo:

```powershell
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
npm run dev:mobile
```

Scan the QR code with Expo Go. To launch directly on an available Android emulator, run `npm run android:mobile` from the repository root. Check the mobile TypeScript code in another terminal with:

```powershell
npm --prefix mobile run typecheck
```

Use the Expo Go app or an emulator to verify actual device UI and network access. Localhost addresses differ between the computer and physical devices; use the computer's LAN IP on a phone.

## 8) Local URLs to open in the browser

Open these URLs in a browser:

- Frontend: http://localhost:3000
- Backend health: http://localhost:5000/api/health
- Admin login: http://localhost:3000/login
- Product catalogue: http://localhost:3000/products
- Enquiry page: http://localhost:3000/enquiry

## 9) Seed the demo catalogue (optional but recommended)

The project includes a backend seed script. Run it after the database is live and the backend is started.

```powershell
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
npm run seed:backend
```

This runs:

```powershell
npm --prefix backend run seed
```

The seed script updates the demonstration categories and products and is safe for the local development database. It does not delete users or enquiries.

## 10) Run production builds

From the repo root:

```powershell
npm run build:backend
npm run build:frontend
```

These do the following:
- backend: TypeScript compile for the API
- frontend: Next.js production build and type check

## 11) Run automated tests

The repository includes an API test script.

From the repo root:

```powershell
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/retail_cash_supplies_test'
npm --prefix backend run test:api
Remove-Item Env:\MONGODB_URI
```

What this does:
- runs the backend API integration suite against an isolated test database
- verifies auth, categories, products, enquiries and validation

Expected result from the checked repo:
- 34 passed, 0 failed

## 12) Stop the running servers

To stop a running dev server in PowerShell, press:

```powershell
Ctrl + C
```

If you launched MongoDB in a foreground terminal, stop it with:

```powershell
Ctrl + C
```

If MongoDB is running as a Windows service, stop it with:

```powershell
net stop MongoDB
```

## 13) Recommended terminal layout

Use three terminals:

**Terminal 1 – Database**
```powershell
mongod --dbpath "E:\Ricoz\Retail Counter & Cash Handling  Supplies\mongodb_data" --logpath "E:\Ricoz\Retail Counter & Cash Handling  Supplies\mongodb_data\mongod.log" --bind_ip 127.0.0.1 --port 27017
```

**Terminal 2 – Backend**
```powershell
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
npm run dev:backend
```

**Terminal 3 – Frontend**
```powershell
cd "E:\Ricoz\Retail Counter & Cash Handling  Supplies"
npm run dev:frontend
```

## 14) Important notes

- The backend reads `backend/.env` for runtime configuration
- The frontend reads `frontend/.env.local` for `NEXT_PUBLIC_API_URL`
- The project is not a full PRD commerce platform; the current verified scope is the approved milestone catalogue + enquiry + admin workflows
- If you need a production deployment, configure Render and Vercel separately as described in `DEPLOYMENT_GUIDE.md`
