# Zero-Budget Deployment and Demonstration Plan

Prepared: 2026-12-22
Scope: planning and local-environment audit only. No application source was changed, no tests
were run against a database in this audit, and no cloud resource, account setting, deployment,
payment method, or provider was activated.

## Executive decision

**A ₹0 local development and demonstration workflow is feasible with the tools already installed.**
It is the recommended next step. A continuously available public production service, durable
cloud backups, real email delivery, and persistent hosted image uploads cannot be guaranteed
for ₹0.

Do not treat “Free” or a free trial as a promise of production availability or permanent pricing.
Current usage terms, account eligibility, tax, currency conversion, and any payment-method prompt
must be checked before using an external service. Under the owner's absolute no-spend rule, stop
if a service requests payment details, billing activation, an upgrade, or any charge authorization.

## 1. Current project and local environment

### Project status

- The working branch is `continue/mobile-phases-2-7`; `HEAD` is `a9758b1`, matching
  `origin/continue/mobile-phases-2-7` (0 ahead, 0 behind).
- Phase 1–7 work remains local and uncommitted. The pre-audit worktree had 66 modified tracked
  paths and 25 untracked paths. This report is the only file created for Phase 8B.
- The Phase 7 reports record backend API tests **113/113**, backup/restore rehearsal **11/11**,
  frontend tests **3/3**, frontend production build (16 routes), mobile typecheck and tests
  **6/6**, and mobile lint with **0 errors and 14 existing warnings**. These are prior test
  results, not tests rerun during this audit.
- No remote staging environment or physical-device acceptance has been verified.

### Installed tools observed

- Node.js `v22.21.0`, npm `10.9.4`, JDK 21, MongoDB Server 8.2 and `mongosh` are installed.
- Backend, frontend and mobile `node_modules` directories are present.
- Android SDK, platform tools, build tools, Android platform files and `mobile/android/gradlew.bat`
  are present. The Phase 5 signed APK exists at
  `mobile/releases/Retail-Cash-Supplies-v1.0.0-phase5.apk`.
- `adb devices` reported **no attached or authorized Android device**.
- A MongoDB process was listening on `127.0.0.1:27017` at audit time. Its data contents were not
  inspected. Confirm that this is the intended local instance before using it.
- EAS CLI is not installed on PATH. It is not required for local Gradle builds.
- The repository path contains spaces and `&`; prior Android release build work needed a physical
  build copy under a short path such as `C:\rcs-build`. Avoid using destructive copy/cleanup
  commands or putting signing material in that copy.

## 2. What can and cannot be done for ₹0

| Capability | ₹0 assessment |
|---|---|
| Local MongoDB, API, website, admin UI, local images, mock auth emails and enquiry workflows | **Feasible now**, using installed software and synthetic data. Existing hardware, electricity and internet are outside the hosting-price calculation. |
| Automated local tests and backup rehearsal | **Feasible now**, pointed only at dedicated loopback `_test` databases. The backup utility is a local rehearsal tool, not Atlas backup. |
| Android development/debug testing over USB or trusted Wi-Fi | **Feasible locally**, without Google Play or EAS, after attaching/authorizing a phone. |
| Standalone APK built locally | **No EAS payment required.** A staging release APK still needs a valid API URL and the current mobile URL guard rejects HTTP/private LAN addresses outside development mode. A code/config correction or HTTPS endpoint is needed for a standalone release APK targeting a local laptop. |
| Atlas M0 + Render Free + Vercel Hobby | Advertised base tier prices are $0, but not a dependable business deployment. Limits, account verification, commercial eligibility, service interruptions and possible payment prompts remain. No guarantee of zero account-specific cost. |
| Temporary public demonstration | A Cloudflare Quick Tunnel is currently documented as temporary, no-account/no-domain, and for testing/development. It publicly exposes the local service to anyone with its URL, has no uptime guarantee, and is not production hosting. Do not start it without separate approval. |
| Real email delivery, durable public images, resilient backups, uptime/SLA | **Not guaranteed for ₹0.** Keep mock email/local image storage and local encrypted backups for development only. |

## 3. Local development commands

Do not overwrite existing `.env` files. They are ignored local configuration. Configure the local
backend `.env` with these *development-only* values, using newly generated local secrets and no
production URI:

```env
NODE_ENV=development
APP_ENVIRONMENT=development
MONGODB_URI=mongodb://127.0.0.1:27017/retail_cash_supplies_local_demo
JWT_SECRET=<unique local random value, at least 32 characters>
CLIENT_URL=http://localhost:3000
ADMIN_SETUP_SECRET=<different unique local random value, at least 32 characters>
EMAIL_PROVIDER=mock
PRODUCT_IMAGE_PROVIDER=local
```

In `frontend/.env.local`, set:

```env
NEXT_PUBLIC_API_URL=http://localhost:5000/api
```

Keep the mobile API URL out of a production build. Use `http://<laptop-LAN-IP>:5000/api` only for
development/debug testing on a trusted network; the release URL guard intentionally rejects
private/LAN HTTP addresses.

### Start the local stack

1. Check that the local MongoDB listener is available:

   ```powershell
   Test-NetConnection 127.0.0.1 -Port 27017
   ```

   MongoDB was already listening on this port when this report was prepared. Do not start another
   server on the same port. If it is not running, start the installed MongoDB service or start
   `mongod` with a known local data directory bound to `127.0.0.1` only. Do not point it to
   production data or reuse an unknown data directory for tests.

2. With the development values configured, seed only the separate local demo database:

   ```powershell
   Set-Location 'E:\Ricoz\Retail Counter & Cash Handling  Supplies'
   npm run seed:backend
   ```

   The seed requires development/test mode and a loopback MongoDB URI. It creates/upserts its
   labelled demo categories/products; it does not provision customer accounts or enquiries.
   Never run this command with an Atlas URI or on production.

3. Open two PowerShell terminals at the repository root and start the backend and website:

   ```powershell
   Set-Location 'E:\Ricoz\Retail Counter & Cash Handling  Supplies'
   npm run dev:backend
   ```

   ```powershell
   Set-Location 'E:\Ricoz\Retail Counter & Cash Handling  Supplies'
   npm run dev:frontend
   ```

4. Open `http://localhost:3000`; check API readiness at
   `http://localhost:5000/api/health/ready`.

5. In development/test, mock email action links are printed to the backend console. **They are
   not delivered to an inbox.** Do not forward or publish that console output because it contains
   single-use action tokens. Use only synthetic accounts and addresses such as
   `demo@example.test`.

6. To test administrator workflows, provision a disposable local administrator using the
   `/api/auth/seed-admin` endpoint and the local-only `ADMIN_SETUP_SECRET`, then use that account
   only with the local demo database. Do not reuse production credentials.

### Local test commands

Run the API test suite only against a dedicated loopback database whose name ends in `test`:

```powershell
Set-Location 'E:\Ricoz\Retail Counter & Cash Handling  Supplies'
$env:NODE_ENV = 'test'
$env:APP_ENVIRONMENT = 'test'
$env:MONGODB_URI = 'mongodb://127.0.0.1:27017/retail_cash_phase8b_test'
npm --prefix backend run test:api
```

Build and run focused front-end and mobile checks:

```powershell
npm --prefix backend run build
npm --prefix frontend run build
npm --prefix frontend test
npm --prefix mobile run typecheck
npm --prefix mobile test
npm --prefix mobile run lint
```

The backend API suite removes the synthetic records it creates but does not make an arbitrary
database safe. Always use the dedicated `_test` database above. The backup rehearsal creates and
removes specifically named disposable test databases; run it only against a dedicated local
MongoDB instance after reviewing
[`DATABASE_BACKUP_RECOVERY.md`](./documentation/DATABASE_BACKUP_RECOVERY.md). Never pass an Atlas,
production, or business-data URI to test/restore scripts.

## 4. Data handling and security boundaries

- **Demo seed:** The source guard requires `NODE_ENV=development` or `test` and a loopback MongoDB
  URI. It refuses remote hosts and refuses to overwrite a conflicting non-demo SKU. Keep the demo
  database name distinct from any business database.
- **Staging guard:** `APP_ENVIRONMENT=staging` requires the URI database name
  `retail_cash_supplies_staging`. This checks the database name, not the cluster host, cluster
  ownership or credentials. Use a staging-only URI and database user; never use production
  credentials.
- **Vendor data:** Local development uploads are validated JPEG/PNG/WebP files up to 5 MB and are
  stored under `backend/uploads/products/`, not a temporary Render filesystem. The folder is
  gitignored. CSV/image request bodies are held in memory while processed; the application does
  not use that temporary request buffer as durable vendor storage. Use synthetic content for
  testing and do not import real vendor/customer records.
- **Mock email:** Mock email is restricted to development/test. It logs the token-bearing message
  locally and is not actual delivery. Hosted staging defaults to `EMAIL_PROVIDER=disabled`.
- **Frontend/mobile secrets:** `NEXT_PUBLIC_*` and `EXPO_PUBLIC_*` values are bundled and public.
  They may contain API URLs only, never JWT/database/admin/provider secrets.
- **Production indexes:** Mongoose auto-indexing is disabled at production startup. Staging/test
  index creation is enabled; production indexes require deliberate review and approval.
- **Local security:** Local demo accounts and local HTTP are not suitable for real personal,
  vendor, or customer data. Restrict laptop firewall access to trusted private networks and never
  expose MongoDB port 27017 to the LAN or internet.

## 5. Android testing without EAS or Play Store

### Debug app using USB reverse forwarding

This is the preferred local phone test: phone API traffic is forwarded to the laptop over USB,
avoiding LAN firewall setup. It requires a device, USB debugging approval, and a working Android
SDK/JDK. It is a development/debug session, not a standalone release APK.

1. Connect the phone, enable USB debugging, accept the device prompt, and confirm:

   ```powershell
   adb devices
   ```

2. In the mobile PowerShell session, configure a development URL and launch the local native
   debug app. `APP_ENVIRONMENT=staging` gives the debug app a separate Android package; it does
   not turn this into a release build.

   ```powershell
   Set-Location 'E:\Ricoz\Retail Counter & Cash Handling  Supplies\mobile'
   $env:APP_ENVIRONMENT = 'staging'
   $env:EXPO_PUBLIC_API_URL = 'http://127.0.0.1:5000/api'
   adb reverse tcp:5000 tcp:5000
   adb reverse tcp:8081 tcp:8081
   npx expo run:android --device
   ```

   Keep the Expo/Metro process running while testing. If Gradle/CMake hits the known repository
   path issue caused by spaces and `&`, use a physical short-path build copy as described in
   [`ANDROID_RELEASE_GUIDE.md`](./documentation/ANDROID_RELEASE_GUIDE.md); do not use a junction
   or overwrite the repository.

### Same-Wi-Fi development option

For a development/debug session without USB forwarding, use the laptop's private LAN IPv4 address
in `EXPO_PUBLIC_API_URL` (for example `http://192.168.x.x:5000/api`), keep the backend bound for
LAN access, and allow inbound ports only on Windows' **Private** firewall profile. Do not use
public Wi-Fi or create a broad firewall rule. React Native's native HTTP client does not use
browser CORS; a web page opened on the phone may require the exact LAN frontend origin in
`CLIENT_URL`.

### Standalone staging APK limitation

Local Gradle can build APKs without EAS and direct install does not require Google Play. However,
the present mobile URL validator rejects `http://`, localhost and private-LAN addresses whenever
the bundle is not in development mode. Consequently a release-mode staging APK cannot currently
target the laptop's local HTTP backend. To test a release APK, either:

1. approve a narrowly scoped staging-only configuration change that permits a local target while
   continuing to reject it for production; or
2. use a separately approved HTTPS temporary endpoint for a synthetic-data demonstration.

Neither option was performed. The existing Phase 5 APK is production-configured and must not be
used for local/staging write tests. A signed local staging APK can coexist with production because
its package is `com.retailcashsupplies.mobile.staging` versus
`com.retailcashsupplies.mobile`; email deep links still need a separate staging scheme before
provider-based mobile link testing.

Once one of those URL options is approved and the staging URL passes validation, the local Gradle
release procedure (no EAS and no Play Store) is:

```powershell
# Work from a physical short-path copy because the repository path has spaces and '&'.
Set-Location 'C:\rcs-build\mobile'
$env:APP_ENVIRONMENT = 'staging'
$env:NODE_ENV = 'production'
$env:EXPO_PUBLIC_API_URL = 'https://<approved-staging-host>/api'
npx expo prebuild --platform android
Set-Location 'C:\rcs-build\mobile\android'
.\gradlew.bat assembleRelease --no-daemon -PreactNativeArchitectures=arm64-v8a `
  -Dorg.gradle.project.expo.android.cmakeObjectPathMax=200
```

The generated release APK is under
`C:\rcs-build\mobile\android\app\build\outputs\apk\release\app-release.apk`. Use the existing
external release keystore configuration from the Android guide; never copy keystore files into
Git. Install only after verifying that its API URL is staging:

```powershell
adb install -r 'C:\rcs-build\mobile\android\app\build\outputs\apk\release\app-release.apk'
adb shell monkey -p com.retailcashsupplies.mobile.staging 1
```

This is a future procedure, not a build performed in Phase 8B. Gradle may need to download build
dependencies over the internet; do not approve any paid build service or billing prompt.

## 6. Free cloud options: comparison and cautions

Prices and quotas below were checked against the linked official pages on 2026-12-22. Prices are
published in USD, before any applicable taxes, and are not an INR quote. No payment information
was entered. **Do not proceed if your account asks for payment details or billing activation.**

| Service | Advertised free allowance | Important limits and zero-budget assessment |
|---|---|---|
| MongoDB Atlas Free (M0) | $0, 512 MB storage; one free cluster per project | Shared resources and small capacity; no configurable capacity or private endpoints. Do not rely on free-tier backup: the optional M0 backup is a paid private preview (up to $3/month, requires payment method), so it violates the budget rule. Atlas states data may be in a remote cluster, but durability/backup and account-specific access are not equivalent to production guarantees. If setup requests payment details, stop. Safe only as a disposable, synthetic-data test target if account terms and access are acceptable. |
| Render Free Web Service | $0 compute; workspace includes 750 free instance hours per month | Spins down after 15 minutes idle; wake-up commonly takes about a minute. Free filesystem is ephemeral and lost on restart/redeploy/spin-down; no persistent disk. Exhausted bandwidth without payment method suspends service; exhausted build minutes stop new builds. Not production-suitable or reliable for live vendor operations. |
| Vercel Hobby | $0; published allowances include 100 GB data transfer, 1M CDN requests, and 1M function invocations/month (with other caps) | Usage may pause when limits are exceeded. Verify the current plan's eligibility for a business application and your account/project settings; do not assume Hobby is eligible for commercial workflows. Do not add a payment method or upgrade. Could be considered for a non-sensitive preview only after eligibility and Preview-only variable isolation are verified. |
| Cloudflare Quick Tunnel | Temporary `trycloudflare.com` URL; no account or purchased domain required | Officially for testing/development; no uptime guarantee, URL changes each run, 200 in-flight requests maximum. Anyone who knows the URL can reach the forwarded service unless an access option is configured. This is public exposure of the laptop, not hosted staging or business service. No tunnel is installed or running here. |
| Local MongoDB + local web/API | No provider subscription | Uses existing laptop/software; laptop and network must remain available, and local disk failure is not covered. Best fit for internal demonstrations and test data. |
| GitHub Pages/static hosting | May host static content on eligible accounts | Cannot run this Express/MongoDB-backed application as deployed. Repository publishing is also explicitly not authorized. Not a complete-app alternative. |

Free-service use is not guaranteed cost-free if an account has pre-existing billing settings,
overages, policy restrictions, paid add-ons, taxes, or an accidental plan change. For an absolute
₹0 ceiling, prefer local-only work and do not attach payment methods to staging services.

## 7. Vendor and boss demonstration options

1. **Laptop-only local demo — recommended now.** Start local MongoDB, API and web UI; seed only the
   labelled demo catalogue. Show catalogue, search, product pages, comparison, enquiries and admin
   workflows. Use synthetic records, point out that mock email is console-only, and explain that
   images live on the laptop. The laptop must stay running and online.
2. **Phone on the same Wi-Fi or USB — recommended after attaching a device.** Run the debug app
   with the local API URL or USB reverse forwarding. No Play Store, EAS or cloud deployment is
   required. It is a development test and not a standalone remotely usable mobile release.
3. **Temporary public demo — optional, higher risk.** A temporary tunnel can expose the local web
   app and API for a short demonstration. It requires public HTTP access to the laptop, the
   laptop/terminal to remain running, and careful coordination of temporary frontend/API URLs and
   CORS. Share with a small trusted audience, use synthetic data only, and terminate the tunnel
   immediately after the session. A random URL is not authentication. This remains blocked until
   separately approved and must not be treated as vendor access or production.
4. **Actual external vendor/business use — not available under this plan.** It needs a reviewed
   published build, stable HTTPS service, durable database and image storage, reliable backups,
   real transactional email or a documented alternative, account/security policy, and operational
   monitoring. Free-tier sleep, ephemeral files, quota suspensions, uncertain business eligibility
   and lack of recovery guarantees make a no-budget cloud stack unsuitable to promise for real
   operations.

## 8. Backup and recovery with no new spend

- Use the tested local encrypted backup utility only for disposable local test data. It requires a
  local URI, a source database ending `_test`, a restore target ending `_restore_test`, and a
  separately held passphrase of at least 20 UTF-8 bytes. The utility refuses to overwrite a
  non-empty target. The recorded isolated rehearsal passed 11/11.
- Keep any archive outside the Git repository; keep its passphrase separately. If an external
  drive you already own is available, retain a second encrypted copy there. Do not purchase one
  under the zero-budget rule.
- The local rehearsal utility is **not** a production/Atlas backup tool. Atlas Free backup is
  explicitly excluded because its current M0 backup option is billed and requires a payment
  method. There is no guaranteed zero-cost offsite backup or recovery-time objective in this plan.
- Never restore an archive to production or an existing database as part of testing.

## 9. Recommended zero-budget execution order

1. Preserve and review the current uncommitted Phase 1–7 work; do not clean, reset, stash, stage,
   commit or publish it without approval.
2. Confirm local MongoDB on loopback and use a separate local demo DB. Verify backend/frontend
   environment variables without copying production secrets.
3. Seed demo-only data and launch the laptop website/API. Verify health, account flows, mock-email
   behavior, catalogue, comparison, enquiries, admin CRUD, CSV and local images.
4. Run the local builds/tests with dedicated `_test` databases; perform a local encrypted backup
   rehearsal only against a disposable test instance.
5. Attach an Android phone and use USB reverse forwarding or trusted Wi-Fi for a debug-session
   test. Do not use the Phase 5 production APK for writes.
6. If remote demonstration is necessary, decide separately whether the security exposure of a
   temporary tunnel is acceptable. Use only synthetic data and stop the tunnel after the demo.
7. Revisit cloud staging only if the owner accepts the possibility of account verification,
   commercial-use restrictions, temporary outages and future costs. Under the current absolute
   no-spend restriction, do not enable paid backups, providers, upgrades or billing.

## Official sources checked

- MongoDB Atlas [pricing](https://www.mongodb.com/pricing), [Free cluster limits](https://www.mongodb.com/docs/atlas/reference/free-shared-limitations/), [backup options](https://www.mongodb.com/docs/atlas/backup-restore-cluster/) and [M0 backup pricing/limitations](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/).
- Render [pricing](https://render.com/pricing) and [Free instance limitations](https://render.com/docs/free).
- Vercel [pricing](https://vercel.com/pricing), [Hobby usage limits](https://vercel.com/docs/plans/hobby) and [deployment environments](https://vercel.com/docs/deployments/environments).
- Cloudflare [Quick Tunnels](https://developers.cloudflare.com/tunnel/get-started/quick-tunnels/).
- Provider reference only: [Resend pricing](https://resend.com/pricing), [Brevo pricing](https://www.brevo.com/pricing/) and [Cloudinary pricing](https://cloudinary.com/pricing). Provider activation is not needed for the local workflow.

## Approval gate

This report does not authorize implementation changes, APK builds, public tunnels, account creation,
payment-method entry, cloud provisioning, Git operations, or deployment. The next safe action is
owner review of this plan. A local debug phone test requires only an Android device to be attached;
any release-APK URL guard correction or public exposure requires separate explicit approval.
