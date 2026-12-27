import { randomBytes } from 'crypto';
import { rm } from 'fs/promises';
import os from 'os';
import path from 'path';
import { BSON, MongoClient } from 'mongodb';
import { createEncryptedBackup, restoreEncryptedBackup } from './databaseBackup';
import { redactConnectionError } from '../config/db';

function assert(condition: boolean, message: string): void {
  if (!condition) throw new Error(message);
  console.log(`[PASS] ${message}`);
}

async function run(): Promise<void> {
  const suffix = randomBytes(8).toString('hex');
  const sourceName = `retail_cash_backup_${suffix}_test`;
  const targetName = `retail_cash_restore_${suffix}_restore_test`;
  const configuredUri =
    process.env.RCS_BACKUP_TEST_MONGODB_URI ||
    'mongodb://127.0.0.1:27018/retail_cash_backup_test';
  const sourceUrl = new URL(configuredUri);
  if (
    sourceUrl.protocol !== 'mongodb:' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(sourceUrl.hostname)
  ) {
    throw new Error('Backup integration tests require a loopback MongoDB URI.');
  }
  sourceUrl.pathname = `/${sourceName}`;
  const targetUrl = new URL(sourceUrl);
  targetUrl.pathname = `/${targetName}`;
  const sourceUri = sourceUrl.toString();
  const targetUri = targetUrl.toString();
  const archivePath = path.join(os.tmpdir(), `retail-cash-backup-${suffix}.rcsbak`);
  const passphrase = randomBytes(32).toString('base64url');
  const client = new MongoClient(sourceUri, { serverSelectionTimeoutMS: 5000 });
  let testError: unknown;

  if (
    !/(?:^|[_-])test$/i.test(sourceName) ||
    !/(?:^|[_-])restore_test$/i.test(targetName) ||
    !archivePath.startsWith(os.tmpdir())
  ) {
    throw new Error('Backup integration test safety checks failed.');
  }

  try {
    await client.connect();
    const source = client.db(sourceName);
    const fixtures = [
      {
        collection: 'products',
        document: {
          _id: new BSON.ObjectId(),
          sku: `BACKUP-${suffix}`,
          pricePaise: 12345,
          updatedAt: new Date('2026-01-02T03:04:05.000Z'),
        },
      },
      {
        collection: 'categories',
        document: { _id: new BSON.ObjectId(), slug: `backup-${suffix}`, isActive: true },
      },
      {
        collection: 'users',
        document: {
          _id: new BSON.ObjectId(),
          email: `backup-${suffix}@example.test`,
          password: '$2a$test-hash',
        },
      },
      {
        collection: 'enquiries',
        document: {
          _id: new BSON.ObjectId(),
          userId: new BSON.ObjectId(),
          message: `Restore fixture ${suffix}`,
        },
      },
    ];
    for (const fixture of fixtures) {
      await source.collection(fixture.collection).insertOne(fixture.document);
    }

    let weakPassphraseRejected = false;
    try {
      await createEncryptedBackup(sourceUri, `${archivePath}.weak.rcsbak`, 'short');
    } catch (error) {
      weakPassphraseRejected =
        error instanceof Error &&
        error.message === 'Set RCS_BACKUP_PASSPHRASE to a unique secret of at least 20 bytes.';
    }
    assert(weakPassphraseRejected, 'Backup rejects weak passphrases before connecting to MongoDB');

    const backedUp = await createEncryptedBackup(sourceUri, archivePath, passphrase);
    assert(
      backedUp.collections === 4 && backedUp.documents === 4,
      'Encrypted snapshot includes products, categories, users, and enquiries'
    );
    const archiveContent = await (await import('fs/promises')).readFile(archivePath);
    assert(
      !archiveContent.includes(Buffer.from(`backup-${suffix}@example.test`)) &&
        !archiveContent.includes(Buffer.from(`BACKUP-${suffix}`)),
      'Archive encrypts application data instead of exposing plaintext'
    );

    let wrongPasswordRejected = false;
    try {
      await restoreEncryptedBackup(targetUri, archivePath, randomBytes(32).toString('base64url'));
    } catch {
      wrongPasswordRejected = true;
    }
    assert(wrongPasswordRejected, 'Restore rejects an incorrect backup passphrase before writing data');

    const restored = await restoreEncryptedBackup(targetUri, archivePath, passphrase);
    const target = client.db(targetName);
    assert(
      restored.collections === 4 && restored.documents === 4,
      'Restore reports all four collections and documents written'
    );
    for (const fixture of fixtures) {
      const restoredDocument = await target.collection(fixture.collection).findOne({
        _id: fixture.document._id,
      });
      assert(!!restoredDocument, `Restore retains ${fixture.collection} records and BSON identifiers`);
    }
    const restoredProduct = await target.collection('products').findOne({ sku: `BACKUP-${suffix}` });
    assert(
      restoredProduct?.pricePaise === 12345 &&
        restoredProduct.updatedAt instanceof Date &&
        restoredProduct.updatedAt.toISOString() === '2026-01-02T03:04:05.000Z',
      'Restore preserves numeric values and BSON dates'
    );

    let nonEmptyTargetRejected = false;
    try {
      await restoreEncryptedBackup(targetUri, archivePath, passphrase);
    } catch (error) {
      nonEmptyTargetRejected =
        error instanceof Error && error.message === 'Restore target is not empty. No data was changed.';
    }
    assert(nonEmptyTargetRejected, 'Restore refuses to overwrite an existing target database');
    console.log('\nBACKUP TEST RESULTS: PASS');
  } catch (error) {
    testError = error;
  } finally {
    for (const databaseName of [sourceName, targetName]) {
      try {
        await client.db(databaseName).dropDatabase();
      } catch (error) {
        if (!testError) testError = error;
      }
    }
    try {
      await client.close();
    } catch (error) {
      if (!testError) testError = error;
    }
    try {
      await rm(archivePath, { force: true });
    } catch (error) {
      if (!testError) testError = error;
    }
  }
  if (testError) throw testError;
}

run().catch((error: unknown) => {
  console.error('[Database backup test]', JSON.stringify(redactConnectionError(error)));
  process.exitCode = 1;
});
