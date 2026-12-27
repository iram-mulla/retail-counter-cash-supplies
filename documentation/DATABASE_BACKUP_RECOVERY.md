# Database Backup and Recovery

Last updated: 2026-12-22

## What is implemented

`backend/src/scripts/databaseBackup.ts` provides an encrypted local rehearsal utility. It is
deliberately **not** an Atlas backup client:

- It accepts only loopback MongoDB URIs (`localhost`, `127.0.0.1` or `::1`).
- Backup source database names must end in `_test`.
- Restore target database names must end in `_restore_test`.
- Restore refuses any target that already contains collections; it never drops or overwrites a
  database.
- Archives use BSON Extended JSON, gzip and AES-256-GCM. A key is derived with scrypt.
- `RCS_BACKUP_PASSPHRASE` must contain at least 20 UTF-8 bytes. Keep it separately from the
  archive and repository.
- Backup archives must use `.rcsbak` and be written outside the repository.

The archive retains collection options and indexes as well as BSON values. The test verifies
products, categories, users and enquiries, ObjectIds, dates and numbers; encrypted contents;
wrong-passphrase rejection; and refusing a second restore into a non-empty target.

## Safe local use

Start a local MongoDB instance containing disposable data only. Do not copy a production Atlas
URI into these commands. Set the passphrase in the current process from an approved local secret
store; do not put it in source control, a command line argument or a build log.

Example local test names and paths:

```powershell
$env:RCS_BACKUP_PASSPHRASE = '<retrieve a unique 20+ byte passphrase from your local secret store>'
npm --prefix backend run db:backup -- --uri 'mongodb://127.0.0.1:27019/retail_cash_local_test' --out "$env:USERPROFILE\rcs-backups\retail-cash-local.rcsbak"
```

Restore only into a new, empty, local test database:

```powershell
npm --prefix backend run db:restore -- --uri 'mongodb://127.0.0.1:27019/retail_cash_restore_test' --archive "$env:USERPROFILE\rcs-backups\retail-cash-local.rcsbak"
```

The restore process authenticates and validates the whole archive before connecting to MongoDB.
The target remains isolated and must be empty. A process or disk failure during the subsequent
write can leave a partial test restore; the tool intentionally will not overwrite it on retry.

## Automated restore rehearsal

With an isolated MongoDB listening on loopback:

```powershell
$env:RCS_BACKUP_TEST_MONGODB_URI = 'mongodb://127.0.0.1:27019/retail_cash_backup_test'
npm --prefix backend run test:backup
```

The test creates uniquely named disposable `_test` and `_restore_test` databases and removes
only those generated databases and its temporary encrypted archive. It does not use or inspect
the repository's `mongodb_data` directory.

## Production backup recommendation (manual decision)

Use the MongoDB Atlas managed backup/snapshot and point-in-time recovery options available for
the selected cluster tier. Confirm retention, restore granularity, region, access controls and
cost in the Atlas plan before enabling anything. Schedule and record restore rehearsals in an
isolated non-production cluster. Keep encryption keys/credentials separate and access-controlled.

No Atlas backup setting was changed and no production backup or restore was run in Phase 5.
Atlas M0 backup availability and pricing can change; consult the current official documentation
before choosing a tier:

- [Atlas free-cluster backups](https://www.mongodb.com/docs/atlas/backup/cloud-backup/free-cluster-backup/)
- [Atlas backup and restore overview](https://www.mongodb.com/docs/atlas/backup-restore-cluster/)

## Phase 6 Atlas status

The production cluster tier, region, backup status and retention policy remain **unknown** because
no Atlas dashboard access was available. Current official M0 documentation describes optional
private-preview daily backups retaining the latest four snapshots, a charge of $0.10/day up to
$3/month per free cluster, and a required payment method. M0 does not support custom policies or
on-demand snapshots. Availability may vary by account and region. Flex and dedicated-tier options
must be checked against the actual cluster and region.

Before deciding: open Atlas's cluster overview and Backups page, note the tier/region and whether
backups are enabled, and review the displayed retention and price without toggling any setting.
Prefer a separately approved staging cluster for restore rehearsal. Never provide the production
connection string in chat. See `documentation/STAGING_ENVIRONMENT.md` for the separate staging
requirements.

## Phase 7 migration and index safety

The API connection no longer runs a legacy-price data update on server startup. The explicit
`db:migrate-legacy-prices` command is guarded to `NODE_ENV=test`, a loopback MongoDB host and a
database name ending in `_test`. It is not a production or Atlas migration command. The API test
suite exercises it only against its disposable test database.

Mongoose schema indexes are initialized and inspected by the isolated API suite. This verifies
the unique user email, category slug and product SKU indexes, plus the single-use token hash and
TTL-expiry indexes. Automatic index creation is disabled for production startup and enabled in
isolated test/staging environments. Production Atlas indexes were not inspected and must be
reviewed/applied deliberately after owner approval and a current backup.
