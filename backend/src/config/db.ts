import mongoose from 'mongoose';
import { ENV } from './env';
import { Product } from '../models/Product';

export const connectDB = async (): Promise<void> => {
  try {
    const conn = await mongoose.connect(ENV.MONGODB_URI);
    console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host}, database: ${conn.connection.name}`);
    const migration = await Product.collection.updateMany(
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
    if (migration.modifiedCount > 0) {
      console.log(`[MongoDB] Preserved ${migration.modifiedCount} legacy product prices; marked them unavailable pending confirmation.`);
    }
  } catch (error) {
    console.error('[MongoDB] Connection error:', error);
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('[MongoDB] Connection disconnected.');
});

mongoose.connection.on('error', (err) => {
  console.error('[MongoDB] Runtime error:', err);
});
