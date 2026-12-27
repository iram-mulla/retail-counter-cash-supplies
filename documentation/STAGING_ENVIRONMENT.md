# Staging Environment Preparation

Last updated: 2026-12-22

## Status

Staging has **not** been created or deployed. No GitHub push, Render/Vercel deployment, Atlas
change, production data copy, or provider call was made. This repository has no `render.yaml`,
`render.yml`, or `vercel.json`; local repository configuration cannot prove whether existing
services use automatic deployments. The current branch tracks
`origin/continue/mobile-phases-2-7` and matches its remote-tracking commit, but all Phase 2–7
changes are still uncommitted in the worktree. Staging cannot deploy this work from GitHub until
the owner separately approves publishing it. Existing dashboard settings and Atlas tier remain
unverified.

Local Phase 6 integration tests use a fresh loopback-only MongoDB data directory and a database
whose name ends in `_test`. Provider requests are mocked. This is local QA, not an external
staging deployment.

## Isolation requirements

External staging should use these separate resources:

1. A dedicated staging backend service in Render, separate from the current production service.
2. A Vercel Preview deployment for the reviewed non-production branch/commit. Do not assign or
   change the production domain.
3. A separate Atlas staging cluster/project and database user. Do not reuse the production
   connection string, production database user, or copy production records.
4. A separate strong JWT secret and separate environment-variable values for every service.
5. Keep `EMAIL_PROVIDER=disabled` and `PRODUCT_IMAGE_PROVIDER=disabled` in a hosted staging
   service. The mock email transport is restricted to development/test and cannot be selected in
   production Node mode. Activate isolated staging provider accounts only after a separate owner
   decision.
6. Confirm all staging CORS, email action links, frontend API URLs, health checks, and admin
   credentials target staging only before enabling write-flow QA.

Suggested isolated names (owners may choose alternatives):

- Database: `retail_cash_supplies_staging`
- Render service: `retail-cash-api-staging`
- Staging frontend: a Vercel Preview URL, not the live custom domain
- Staging sender: disabled until an owner-approved staging sender/provider is ready
- Staging images: disabled until an owner-approved isolated media configuration is ready

## Required staging backend environment variables

Configure these only in the new staging Render service, never in the current production service:

```text
NODE_ENV=production
APP_ENVIRONMENT=staging
# Keep at 0 until the actual Render reverse-proxy hop topology is verified on staging.
# Only then may the owner set 1 (bounded hop count); never set unbounded trust ("true").
TRUST_PROXY_HOPS=0
MONGODB_URI=<staging-only Atlas URI whose database is retail_cash_supplies_staging>
JWT_SECRET=<unique staging secret, at least 32 characters>
CLIENT_URL=<exact Vercel Preview origin, without a trailing slash>
ADMIN_SETUP_SECRET=<separate staging-only secret, at least 32 characters>
EMAIL_PROVIDER=disabled
PRODUCT_IMAGE_PROVIDER=disabled
```

`PORT` is supplied by Render. Build with `npm run build:render` (or
`npm install --include=dev --no-audit --no-fund && npm run build && npm prune --omit=dev --no-audit --no-fund`)
and start with `npm start`: `typescript` is a build-only devDependency, so plain
`npm install && npm run build` fails when `NODE_ENV=production` makes npm omit devDependencies.
`backend/.env.staging.example` lists the values without credentials;
blank database/origin values and the short placeholder secret intentionally prevent startup until
replaced. The backend refuses to connect when `APP_ENVIRONMENT=staging` but the URI database is
not exactly `retail_cash_supplies_staging`. `CLIENT_URL` is also the CORS allow-list; use only the
staging Preview origin(s), comma-separated if required, never a wildcard or production domain.
The first origin is used to construct email action links, so it must be the intended staging
frontend origin if a sender is later configured. Rate limiters use process memory per instance;
before scaling to multiple instances, plan a shared store (no paid service is enabled here).

The backend no longer mutates legacy product documents when connecting. Its legacy-price migration
is a separate command restricted to loopback MongoDB databases ending in `_test`; it cannot be
used to migrate Atlas or hosted staging. The demo seeder is also limited to development/test and
loopback databases. Schema indexes are created automatically in development, test and staging;
automatic index creation is disabled for `NODE_ENV=production` unless the app is explicitly
marked staging. Production indexes must be reviewed and applied deliberately after owner approval
and a current backup. Staging starts empty and should receive only deliberate staging records.
Never use production API keys or production database credentials in staging.

## Required staging frontend environment

Set `NEXT_PUBLIC_API_URL` to the staging backend's HTTPS `/api` URL and `NEXT_PUBLIC_SITE_URL` to
the exact staging frontend origin. Do not reuse the production Render URL. `frontend/.env.staging.example`
contains placeholders only. The frontend build embeds these public URLs, so changing them requires
a Preview rebuild. `/admin/*` middleware validates the same-origin httpOnly admin-session cookie by
calling the backend `/api/auth/me` server-to-server, so no `JWT_SECRET` needs to be duplicated into
the Vercel Preview environment (never prefix server secrets with `NEXT_PUBLIC_`).

## Local Android staging URL template

`mobile/.env.staging.example` sets `APP_ENVIRONMENT=staging` and a guarded `EXPO_PUBLIC_API_URL`
placeholder. Once the owner has approved and verified the staging backend, replace only the staging
host with its HTTPS `/api` URL in the local build environment and produce a separate staging APK.
The EAS `preview` profile no longer points at the production Render API; both `preview` and
`staging` fail closed until the staging API host is set explicitly. Do not use the Phase 5 APK
or the production `production` profile for staging writes.

## Cost and account prerequisites

- Render staging-service price depends on the selected service plan, region, and runtime limits;
  the owner must check the current dashboard before creating the service.
- Vercel branch Preview deployments are available on Hobby and higher plans, but the repository
  must be connected and a branch/commit must be deployed. Custom environments require an eligible
  paid plan.
- Atlas costs depend on cluster tier, region, storage and backup selection. A separate staging
  cluster can incur a charge. The existing tier is not visible from this workspace.
- Email and image provider accounts/quotas are separate decisions. No paid plan or provider is
  required for the local mocked tests.

Creation requires owner account access and explicit approval for each external resource/cost.
Do not send credentials in chat. No account login, external resource creation, push or deployment
is authorized by this guide.

## Staging verification sequence (after approval)

1. Verify the new backend health/readiness endpoints and confirm the connected DB name is staging.
2. Verify CORS accepts only the staging frontend origin.
3. Use a disposable staging admin and test registration, login, catalogue, comparison, enquiry,
   profile, product management and CSV import. With email disabled, confirm verification and
   recovery return the documented unavailable response; the successful token flow remains covered
   by the local mock transport tests. With uploads disabled, confirm the endpoint returns the
   documented unavailable response; mocked Cloudinary integration tests cover the adapter.
4. Only after separate approval and isolated credentials, enable a staging email sender or image
   account and repeat those provider-specific flows. Never reuse production provider credentials.
5. Check every MongoDB record created belongs to the staging database; verify there are no
   production database URLs or secret values in frontend/mobile bundles or logs.
6. Run Android write-flow checks only against the staging API. The Phase 5 APK embeds the
   production API and must not be used for writes; a staging-configured APK requires a separate
   local build after staging exists.
7. Record service logs, health status, errors, quotas and costs. Do not call staging "verified"
   until these checks have actually been performed.

## MongoDB Atlas backup options

The current production Atlas tier and backup status are **unknown** from this repository. Check
the Atlas cluster's tier and Backups page without changing settings before choosing a plan.

- Atlas M0 free-cluster backups are documented as optional private preview: one daily snapshot,
  retention of the latest four, no custom policy or on-demand snapshots. Atlas documents a charge
  of $0.10/day up to $3/month per free cluster, requires a payment method, and availability may
  vary by account/region.
- Flex and dedicated cluster backup options/retention differ. Dedicated-tier point-in-time
  recovery and retention depend on tier, cloud provider, region and configuration; confirm in the
  Atlas dashboard before enabling.
- Restoring replaces or creates target data according to the selected Atlas workflow. For safety,
  rehearse to a separate non-production cluster/database and verify products, categories, users
  and enquiries before considering any production recovery.
- No production Atlas setting, backup, restore or migration was touched in Phase 6.

## Phase 7 local guard verification

The API suite verifies that a staging process refuses any MongoDB URI whose database name is not
`retail_cash_supplies_staging`; demo seeding refuses remote or production targets; and the legacy
price migration refuses production mode, remote hosts and database names without the `_test`
suffix. The suite also checks the actual unique and TTL indexes in its isolated test database.
These local checks do not prove that an external staging resource has been created or configured.

References: [Atlas free-cluster backup](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/)
and [Atlas backup overview](https://www.mongodb.com/docs/atlas/backup-restore-cluster/).
