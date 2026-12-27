import mongoose from 'mongoose';
import { ENV } from '../config/env';
import { connectDB, redactConnectionError } from '../config/db';
import { Product } from '../models/Product';

export function assertLegacyPriceMigrationTarget(nodeEnv: string, mongoUri: string): void {
  if (nodeEnv !== 'test') {
    throw new Error('Legacy product price migration is restricted to NODE_ENV=test.');
  }

  let databaseUri: URL;
  try {
    databaseUri = new URL(mongoUri);
  } catch {
    throw new Error('Legacy product price migration requires a valid local MongoDB URI.');
  }

  const databaseName = decodeURIComponent(databaseUri.pathname.replace(/^\/+/, '').split('/')[0] || '');
  if (
    databaseUri.protocol !== 'mongodb:' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(databaseUri.hostname) ||
    !databaseName.endsWith('_test')
  ) {
    throw new Error('Legacy product price migration is restricted to a loopback MongoDB _test database.');
  }
}

export async function migrateLegacyProductPrices(nodeEnv: string, mongoUri: string): Promise<number> {
  assertLegacyPriceMigrationTarget(nodeEnv, mongoUri);

  const result = await Product.collection.updateMany(
    { pricePaise: { $exists: false }, price: { $exists: true } },
    [
      {
        $set: {
          legacyPrice: '$price',
          legacyCurrency: { $ifNull: ['$currency', 'USD'] },
          pricePaise: null,
          priceAvailable: false,
          currency: 'INR',
        },
      },
      { $unset: 'price' },
    ]
  );
  return result.modifiedCount;
}

async function main(): Promise<void> {
  assertLegacyPriceMigrationTarget(ENV.NODE_ENV, ENV.MONGODB_URI);
  await connectDB();
  try {
    const migratedCount = await migrateLegacyProductPrices(ENV.NODE_ENV, ENV.MONGODB_URI);
    console.log(`[Migration] Updated ${migratedCount} legacy product record(s) in the isolated test database.`);
  } finally {
    await mongoose.disconnect();
  }
}

if (require.main === module) {
  void main().catch((error: unknown) => {
    console.error('[Migration] Refused or failed:', JSON.stringify(redactConnectionError(error)));
    process.exitCode = 1;
  });
}
