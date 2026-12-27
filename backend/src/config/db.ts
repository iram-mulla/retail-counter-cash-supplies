import mongoose from 'mongoose';
import { ENV } from './env';

export function assertStagingDatabaseTarget(appEnvironment: string, mongoUri: string): void {
  if (appEnvironment !== 'staging') return;

  let databaseName = '';
  try {
    const uri = new URL(mongoUri);
    databaseName = decodeURIComponent(uri.pathname.replace(/^\/+/, '').split('/')[0] || '');
  } catch {
    throw new Error('Staging requires a valid MongoDB URI for the dedicated staging database.');
  }

  if (databaseName !== 'retail_cash_supplies_staging') {
    throw new Error(
      'APP_ENVIRONMENT=staging requires the retail_cash_supplies_staging database; refusing to connect.'
    );
  }
}

export function shouldAutoCreateIndexes(nodeEnvironment: string, appEnvironment: string): boolean {
  return nodeEnvironment !== 'production' || appEnvironment === 'staging';
}

// Never print raw connection errors: some Mongo/Mongoose errors echo the URI
// (including embedded credentials) in their message.
export function redactMongoUris(text: string): string {
  return text.replace(/mongodb(?:\+srv)?:\/\/[^\s"')]+/gi, '[redacted-mongodb-uri]');
}

export function redactConnectionError(error: unknown): { name: string; message: string } {
  const name = error instanceof Error ? error.name : 'UnknownError';
  const raw = error instanceof Error ? error.message : String(error);
  return { name, message: redactMongoUris(raw) };
}

export const connectDB = async (): Promise<void> => {
  try {
    assertStagingDatabaseTarget(ENV.APP_ENVIRONMENT, ENV.MONGODB_URI);
    const conn = await mongoose.connect(ENV.MONGODB_URI, {
      autoIndex: shouldAutoCreateIndexes(ENV.NODE_ENV, ENV.APP_ENVIRONMENT),
    });
    console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host}, database: ${conn.connection.name}`);
  } catch (error) {
    console.error('[MongoDB] Connection error:', JSON.stringify(redactConnectionError(error)));
    process.exit(1);
  }
};

mongoose.connection.on('disconnected', () => {
  console.warn('[MongoDB] Connection disconnected.');
});

mongoose.connection.on('error', (err) => {
  console.error('[MongoDB] Runtime error:', JSON.stringify(redactConnectionError(err)));
});
