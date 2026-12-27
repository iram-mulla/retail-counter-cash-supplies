import http from 'http';
import mongoose from 'mongoose';
import type { IndexDescriptionInfo } from 'mongodb';
import express from 'express';
import jwt from 'jsonwebtoken';
import { rm } from 'fs/promises';
import { createHash, randomBytes } from 'crypto';
import { Category } from '../models/Category';
import { Enquiry } from '../models/Enquiry';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { Feedback } from '../models/Feedback';
import { EmailActionToken } from '../models/EmailActionToken';
import { ENV, parseJwtExpiresIn, parseTrustProxyHops } from '../config/env';
import { assertStagingDatabaseTarget, redactMongoUris, shouldAutoCreateIndexes } from '../config/db';
import { escapeRegex } from '../utils/queryParams';
import { signToken, verifyToken } from '../utils/jwt';
import { errorHandler } from '../middleware/errorMiddleware';
import { assertDemoSeedEnvironment } from './seed';
import {
  assertLegacyPriceMigrationTarget,
  migrateLegacyProductPrices,
} from './migrateLegacyProductPrices';
import {
  clearMockEmailMessages,
  getMockEmailMessages,
  hashEmailActionToken,
  isEmailTransportAvailable,
  isLocalEmailTransportAvailable,
  sendTransactionalEmail,
} from '../services/email/emailService';
import {
  getProductImageDirectory,
  isLocalProductImageStorageAvailable,
  isProductImageStorageAvailable,
} from '../services/images/productImageService';
import type { Express } from 'express';

process.env.JWT_SECRET = process.env.JWT_SECRET || randomBytes(32).toString('hex');
process.env.CLIENT_URL = 'http://localhost:3000';
const app = (require('../server') as { default: Express }).default;
const { connectDB } = require('../config/db') as typeof import('../config/db');

function request(
  server: http.Server,
  method: string,
  path: string,
  headers: Record<string, string> = {},
  body?: unknown
): Promise<{ status: number; headers: http.IncomingHttpHeaders; data: any }> {
  return new Promise((resolve, reject) => {
    const address = server.address() as { port: number };
    const req = http.request(
      {
        host: '127.0.0.1',
        port: address.port,
        method,
        path,
        headers: { 'Content-Type': 'application/json', ...headers },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
        res.on('end', () => {
          const raw = Buffer.concat(chunks).toString('utf8');
          let data: any = raw;
          try {
            data = JSON.parse(raw);
          } catch {
            // Preserve a non-JSON response for a useful assertion failure.
          }
          resolve({ status: res.statusCode || 0, headers: res.headers, data });
        });
      }
    );
    req.on('error', reject);
    if (body !== undefined) {
      req.write(Buffer.isBuffer(body) || typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

function multipartFile(
  field: string,
  filename: string,
  contentType: string,
  content: Buffer | string
) {
  const boundary = `----RetailCashTest${randomBytes(12).toString('hex')}`;
  const body = Buffer.concat([
    Buffer.from(
      `--${boundary}\r\nContent-Disposition: form-data; name="${field}"; filename="${filename}"\r\nContent-Type: ${contentType}\r\n\r\n`
    ),
    Buffer.isBuffer(content) ? content : Buffer.from(content),
    Buffer.from(`\r\n--${boundary}--\r\n`),
  ]);
  return {
    body,
    headers: { 'Content-Type': `multipart/form-data; boundary=${boundary}` },
  };
}

export function assertApiTestDatabase(nodeEnv: string, mongoUri: string): void {
  if (nodeEnv !== 'test') {
    throw new Error('API integration tests require NODE_ENV=test.');
  }

  let databaseUrl: URL;
  try {
    databaseUrl = new URL(mongoUri);
  } catch {
    throw new Error('API integration tests require a valid local MongoDB URI.');
  }

  if (
    databaseUrl.protocol !== 'mongodb:' ||
    !['localhost', '127.0.0.1', '[::1]'].includes(databaseUrl.hostname)
  ) {
    throw new Error('API integration tests are restricted to a local MongoDB database.');
  }

  const databaseName = decodeURIComponent(databaseUrl.pathname.replace(/^\/+/, '').split('/')[0] || '');
  if (!/(?:^|[_-])test(?:$|[_-])/i.test(databaseName)) {
    throw new Error('API integration tests require a dedicated database name ending in test.');
  }
}

async function runTests(): Promise<void> {
  console.log('--- STARTING INDIA LOCALIZATION API TESTS ---');
  clearMockEmailMessages();
  const suffix = Date.now().toString();
  const customerEmail = `customer-${suffix}@example.test`;
  const secondCustomerEmail = `customer2-${suffix}@example.test`;
  const adminEmail = `admin-${suffix}@example.test`;
  const adminPassword = `TestAdmin-${suffix}!`;
  let server: http.Server | undefined;
  let errorTestServer: http.Server | undefined;
  const originalNodeEnv = ENV.NODE_ENV;
  let categoryId: mongoose.Types.ObjectId | undefined;
  let testProductId: mongoose.Types.ObjectId | undefined;
  const testCategoryIds: mongoose.Types.ObjectId[] = [];
  const testUserIds: mongoose.Types.ObjectId[] = [];
  let createdFeedbackId: mongoose.Types.ObjectId | undefined;
  let passed = 0;
  let failed = 0;

  const assert = (condition: boolean, name: string, detail?: unknown): void => {
    if (condition) {
      console.log(` [PASS] ${name}`);
      passed += 1;
    } else {
      console.error(` [FAIL] ${name}`, detail || '');
      failed += 1;
    }
  };

  try {
    let nonTestEnvironmentBlocked = false;
    try {
      assertApiTestDatabase('development', 'mongodb://127.0.0.1:27018/retail_cash_supplies_test');
    } catch {
      nonTestEnvironmentBlocked = true;
    }
    assert(nonTestEnvironmentBlocked, 'API tests refuse to run outside NODE_ENV=test');

    let nonTestDatabaseBlocked = false;
    try {
      assertApiTestDatabase('test', 'mongodb://127.0.0.1:27018/retail_cash_supplies');
    } catch {
      nonTestDatabaseBlocked = true;
    }
    assert(nonTestDatabaseBlocked, 'API tests require a dedicated test database name');

    let remoteApiDatabaseBlocked = false;
    try {
      assertApiTestDatabase('test', 'mongodb+srv://example.invalid/retail_cash_supplies_test');
    } catch {
      remoteApiDatabaseBlocked = true;
    }
    assert(remoteApiDatabaseBlocked, 'API tests refuse remote MongoDB databases');

    assertApiTestDatabase(ENV.NODE_ENV, ENV.MONGODB_URI);
    assert(
      isLocalEmailTransportAvailable('test') &&
        isLocalEmailTransportAvailable('development') &&
        !isLocalEmailTransportAvailable('production'),
      'Mock email transport is disabled in production mode'
    );
    assert(
      isProductImageStorageAvailable('development') &&
        isProductImageStorageAvailable('test') &&
        !isProductImageStorageAvailable('production'),
      'Local product image storage is disabled in production mode by default'
    );
    assert(
      isLocalProductImageStorageAvailable('development') &&
        isLocalProductImageStorageAvailable('test') &&
        !isLocalProductImageStorageAvailable('production'),
      'Local product image storage is disabled in production mode'
    );
    assert(
      escapeRegex('cash (a+)+.*$') === 'cash \\(a\\+\\)\\+\\.\\*\\$',
      'Regex metacharacters are escaped to literal text',
      escapeRegex('cash (a+)+.*$')
    );
    assert(
      app.get('trust proxy') === false && ENV.TRUST_PROXY_HOPS === 0,
      'Proxy trust stays disabled unless TRUST_PROXY_HOPS is explicitly configured'
    );
    let unboundedProxyRejected = false;
    let invalidJwtExpiryRejected = false;
    let zeroJwtExpiryRejected = false;
    let excessiveJwtExpiryRejected = false;
    try {
      parseTrustProxyHops('true');
    } catch {
      unboundedProxyRejected = true;
    }
    for (const invalidValue of ['never', '0d', '31d', '9999999999999999999999d']) {
      try {
        parseJwtExpiresIn(invalidValue);
      } catch {
        if (invalidValue === '0d') zeroJwtExpiryRejected = true;
        if (invalidValue === '31d' || invalidValue.startsWith('9999')) excessiveJwtExpiryRejected = true;
        if (invalidValue === 'never') invalidJwtExpiryRejected = true;
      }
    }
    assert(
      unboundedProxyRejected &&
        invalidJwtExpiryRejected &&
        zeroJwtExpiryRejected &&
        excessiveJwtExpiryRejected &&
        parseTrustProxyHops('1') === 1 &&
        parseJwtExpiresIn('12h') === '12h' &&
        parseJwtExpiresIn('30d') === '30d',
      'Proxy-hop and JWT expiry parsing reject unsafe/unbounded values and accept bounded explicit values'
    );
    assert(
      app.get('query parser') === 'extended',
      'Extended query parser is paired with strict scalar-only controller rejection (400 on bracketed operators)'
    );
    assert(
      redactMongoUris('Error: mongodb://user:secret@host:27017/db failed').includes('[redacted-mongodb-uri]') &&
        !redactMongoUris('Error: mongodb://user:secret@host:27017/db failed').includes('user:secret'),
      'Startup error logging redacts MongoDB URIs with embedded credentials'
    );
    const savedJwtSecret = ENV.JWT_SECRET;
    let weakSecretBlocked = false;
    let placeholderSecretBlocked = false;
    try {
      ENV.JWT_SECRET = 'too-short';
      signToken({ userId: 'x', role: 'customer', email: 'x@example.test' });
    } catch {
      weakSecretBlocked = true;
    }
    try {
      ENV.JWT_SECRET = 'change-me-to-a-unique-random-secret-of-at-least-32-characters';
      signToken({ userId: 'x', role: 'customer', email: 'x@example.test' });
    } catch {
      placeholderSecretBlocked = true;
    } finally {
      ENV.JWT_SECRET = savedJwtSecret;
    }
    const roundTripToken = signToken({ userId: 'unit-user', role: 'customer', email: 'unit@example.test' });
    assert(
      weakSecretBlocked &&
        placeholderSecretBlocked &&
        verifyToken(roundTripToken).userId === 'unit-user',
      'JWT signing and verification enforce a strong non-placeholder secret and HS256 round trip'
    );
    let expiredJwtRejected = false;
    let forgedJwtRejected = false;
    let unsignedJwtRejected = false;
    try {
      verifyToken(
        jwt.sign(
          { userId: 'unit-user', role: 'admin', email: 'unit@example.test' },
          ENV.JWT_SECRET,
          { algorithm: 'HS256', expiresIn: -1 }
        )
      );
    } catch {
      expiredJwtRejected = true;
    }
    try {
      verifyToken(
        jwt.sign(
          { userId: 'unit-user', role: 'admin', email: 'unit@example.test' },
          randomBytes(32).toString('hex'),
          { algorithm: 'HS256', expiresIn: '1h' }
        )
      );
    } catch {
      forgedJwtRejected = true;
    }
    try {
      verifyToken(
        jwt.sign(
          { userId: 'unit-user', role: 'admin', email: 'unit@example.test' },
          '',
          { algorithm: 'none' }
        )
      );
    } catch {
      unsignedJwtRejected = true;
    }
    assert(
      expiredJwtRejected && forgedJwtRejected && unsignedJwtRejected,
      'Expired, forged and unsigned (alg:none) JWTs are rejected'
    );

    const savedEmailConfig = {
      nodeEnv: ENV.NODE_ENV,
      provider: ENV.EMAIL_PROVIDER,
      from: ENV.EMAIL_FROM,
      resendKey: ENV.RESEND_API_KEY,
      brevoKey: ENV.BREVO_API_KEY,
    };
    try {
      ENV.NODE_ENV = 'production';
      ENV.EMAIL_PROVIDER = 'mock';
      ENV.EMAIL_FROM = 'no-reply@example.test';
      ENV.RESEND_API_KEY = '';
      ENV.BREVO_API_KEY = '';
      const productionMockDisabled = !isEmailTransportAvailable();
      ENV.EMAIL_PROVIDER = 'resend';
      const missingResendCredentialsDisabled = !isEmailTransportAvailable();
      ENV.EMAIL_PROVIDER = 'brevo';
      const missingBrevoCredentialsDisabled = !isEmailTransportAvailable();
      assert(
        productionMockDisabled &&
          missingResendCredentialsDisabled &&
          missingBrevoCredentialsDisabled,
        'Email delivery remains disabled for production mock mode and incomplete provider credentials'
      );

      ENV.NODE_ENV = savedEmailConfig.nodeEnv;
      ENV.EMAIL_PROVIDER = 'resend';
      ENV.EMAIL_FROM = 'no-reply@example.test';
      ENV.RESEND_API_KEY = 'test-resend-key';
      let resendRequestUrl = '';
      let resendRequestHeaders: HeadersInit | undefined;
      let resendRequestBody = '';
      const resendFetch: typeof fetch = async (input, init) => {
        resendRequestUrl = String(input);
        resendRequestHeaders = init?.headers;
        resendRequestBody = String(init?.body);
        return new Response(JSON.stringify({ id: 'mock-resend-message' }), { status: 200 });
      };
      await sendTransactionalEmail(
        {
          to: 'buyer@example.test',
          subject: 'Verify your account',
          text: 'Use the local test verification link.',
          idempotencyKey: 'test-action-id',
        },
        resendFetch
      );
      const resendHeaders = new Headers(resendRequestHeaders);
      assert(
        resendRequestUrl === 'https://api.resend.com/emails' &&
          resendHeaders.get('Authorization') === 'Bearer test-resend-key' &&
          resendHeaders.get('Idempotency-Key') === 'test-action-id' &&
          JSON.parse(resendRequestBody).from === 'no-reply@example.test' &&
          JSON.parse(resendRequestBody).to === 'buyer@example.test',
        'Resend adapter sends a plain-text message with server-side auth and idempotency'
      );

      let rejectedProviderError = '';
      try {
        await sendTransactionalEmail(
          { to: 'buyer@example.test', subject: 'test', text: 'test' },
          async () =>
            new Response(JSON.stringify({ message: 'secret must not leak' }), { status: 401 })
        );
      } catch (error) {
        rejectedProviderError = error instanceof Error ? error.message : '';
      }
      assert(
        rejectedProviderError.includes('HTTP 401') &&
          !rejectedProviderError.includes('secret') &&
          !rejectedProviderError.includes('test-resend-key'),
        'Email provider errors expose status only and do not leak response bodies or credentials'
      );

      ENV.EMAIL_PROVIDER = 'brevo';
      ENV.BREVO_API_KEY = 'test-brevo-key';
      let brevoRequestUrl = '';
      let brevoRequestHeaders: HeadersInit | undefined;
      let brevoRequestBody = '';
      const brevoFetch: typeof fetch = async (input, init) => {
        brevoRequestUrl = String(input);
        brevoRequestHeaders = init?.headers;
        brevoRequestBody = String(init?.body);
        return new Response(JSON.stringify({ messageId: 'mock-brevo-message' }), { status: 201 });
      };
      await sendTransactionalEmail(
        { to: 'buyer@example.test', subject: 'Reset password', text: 'Local test reset link.' },
        brevoFetch
      );
      assert(
        brevoRequestUrl === 'https://api.brevo.com/v3/smtp/email' &&
          new Headers(brevoRequestHeaders).get('api-key') === 'test-brevo-key' &&
        JSON.parse(brevoRequestBody).sender.email === 'no-reply@example.test' &&
          JSON.parse(brevoRequestBody).to[0].email === 'buyer@example.test',
        'Brevo adapter sends the supported transactional plain-text payload'
      );
    } finally {
      ENV.NODE_ENV = savedEmailConfig.nodeEnv;
      ENV.EMAIL_PROVIDER = savedEmailConfig.provider;
      ENV.EMAIL_FROM = savedEmailConfig.from;
      ENV.RESEND_API_KEY = savedEmailConfig.resendKey;
      ENV.BREVO_API_KEY = savedEmailConfig.brevoKey;
    }

    let productionSeedBlocked = false;
    try {
      assertDemoSeedEnvironment('production', 'mongodb://127.0.0.1:27017/retail_cash_supplies');
    } catch {
      productionSeedBlocked = true;
    }
    assert(productionSeedBlocked, 'Demo seed refuses production mode before connecting');

    assertDemoSeedEnvironment('test', 'mongodb://127.0.0.1:27017/retail_cash_supplies_test');

    let remoteDatabaseBlocked = false;
    try {
      assertDemoSeedEnvironment('development', 'mongodb+srv://example.invalid/retail_cash_supplies');
    } catch {
      remoteDatabaseBlocked = true;
    }
    assert(remoteDatabaseBlocked, 'Demo seed refuses remote MongoDB databases');

    let stagingDatabaseMismatchBlocked = false;
    try {
      assertStagingDatabaseTarget(
        'staging',
        'mongodb+srv://staging.invalid/retail_cash_supplies'
      );
    } catch {
      stagingDatabaseMismatchBlocked = true;
    }
    assert(
      stagingDatabaseMismatchBlocked,
      'Staging refuses a MongoDB URI that does not target the dedicated staging database'
    );
    assertStagingDatabaseTarget(
      'staging',
      'mongodb+srv://staging.invalid/retail_cash_supplies_staging'
    );
    assert(
      shouldAutoCreateIndexes('test', 'test') &&
        shouldAutoCreateIndexes('production', 'staging') &&
        !shouldAutoCreateIndexes('production', 'production') &&
        !shouldAutoCreateIndexes('production', 'development'),
      'Schema indexes auto-build in isolated test/staging but not in production or mislabelled production'
    );
    assertLegacyPriceMigrationTarget(
      'test',
      'mongodb://127.0.0.1:27017/retail_cash_supplies_test'
    );

    let legacyMigrationProductionBlocked = false;
    try {
      assertLegacyPriceMigrationTarget(
        'production',
        'mongodb://127.0.0.1:27017/retail_cash_supplies_test'
      );
    } catch {
      legacyMigrationProductionBlocked = true;
    }
    assert(
      legacyMigrationProductionBlocked,
      'Legacy price migration refuses production before connecting'
    );

    let legacyMigrationRemoteBlocked = false;
    try {
      assertLegacyPriceMigrationTarget(
        'test',
        'mongodb+srv://staging.invalid/retail_cash_supplies_test'
      );
    } catch {
      legacyMigrationRemoteBlocked = true;
    }
    assert(
      legacyMigrationRemoteBlocked,
      'Legacy price migration refuses remote MongoDB databases'
    );

    let legacyMigrationNonTestDbBlocked = false;
    try {
      assertLegacyPriceMigrationTarget(
        'test',
        'mongodb://127.0.0.1:27017/retail_cash_supplies'
      );
    } catch {
      legacyMigrationNonTestDbBlocked = true;
    }
    assert(
      legacyMigrationNonTestDbBlocked,
      'Legacy price migration refuses local databases without the _test suffix'
    );

    const errorTestApp = express();
    errorTestApp.get('/internal-error', (_req, _res, next) => {
      next(new Error('database connection details must not be exposed'));
    });
    errorTestApp.get('/duplicate', (_req, _res, next) => {
      next(
        Object.assign(new Error('duplicate key for customer@example.test'), {
          code: 11000,
          keyValue: { email: 'customer@example.test' },
        })
      );
    });
    errorTestApp.use(errorHandler);
    errorTestServer = http.createServer(errorTestApp);
    await new Promise<void>((resolve) => errorTestServer?.listen(0, '127.0.0.1', resolve));
    ENV.NODE_ENV = 'production';
    const productionError = await request(errorTestServer, 'GET', '/internal-error');
    const productionDuplicate = await request(errorTestServer, 'GET', '/duplicate');
    ENV.NODE_ENV = originalNodeEnv;
    assert(
      productionError.status === 500 &&
        productionError.data.message === 'Internal Server Error' &&
        !JSON.stringify(productionError.data).includes('database connection details'),
      'Production 500 responses hide internal error details'
    );
    assert(
      productionDuplicate.status === 409 &&
        productionDuplicate.data.message === 'A record with those details already exists.' &&
        !JSON.stringify(productionDuplicate.data).includes('customer@example.test'),
      'Duplicate-key responses do not disclose indexed values'
    );

    await connectDB();
    await Promise.all([User.init(), Category.init(), Product.init(), Enquiry.init(), EmailActionToken.init()]);
    const [userIndexes, categoryIndexes, productIndexes, tokenIndexes] = await Promise.all([
      User.collection.indexes(),
      Category.collection.indexes(),
      Product.collection.indexes(),
      EmailActionToken.collection.indexes(),
    ]);
    const hasUniqueIndex = (indexes: IndexDescriptionInfo[], field: string) =>
      indexes.some((index) => index.key[field] === 1 && index.unique === true);
    const hasTokenExpiryIndex = tokenIndexes.some(
      (index) => index.key.expiresAt === 1 && index.expireAfterSeconds === 0
    );
    assert(
      hasUniqueIndex(userIndexes, 'email') &&
        hasUniqueIndex(categoryIndexes, 'slug') &&
        hasUniqueIndex(productIndexes, 'sku') &&
        hasUniqueIndex(tokenIndexes, 'tokenHash') &&
        hasTokenExpiryIndex,
      'Isolated MongoDB creates unique identity/catalogue indexes and the email-token TTL index'
    );

    const category = await Category.create({
      name: `Test Cash Supplies ${suffix}`,
      slug: `test-cash-supplies-${suffix}`,
      description: 'Temporary API-test category.',
      displayOrder: 999,
    });
    categoryId = category._id as mongoose.Types.ObjectId;

    const legacySku = `LEGACY-${suffix}`;
    await Product.collection.insertOne({
      name: 'Temporary Legacy Price Product',
      slug: `temporary-legacy-price-${suffix}`,
      category: category._id,
      brand: 'Temporary Test',
      sku: legacySku,
      description: 'Temporary legacy price migration fixture.',
      shortDescription: 'Temporary migration fixture.',
      images: [],
      price: 234.56,
      currency: 'USD',
      packQuantity: 'Temporary test pack',
      minOrderQuantity: 1,
      stockStatus: 'out_of_stock',
      specifications: {},
      status: 'active',
    });
    await mongoose.disconnect();
    await connectDB();
    const unmigratedLegacyProduct = await Product.collection.findOne({ sku: legacySku });
    assert(
      unmigratedLegacyProduct?.price === 234.56 &&
        !Object.prototype.hasOwnProperty.call(unmigratedLegacyProduct, 'legacyPrice'),
      'Database connection does not run the legacy product price migration automatically'
    );
    const migratedLegacyCount = await migrateLegacyProductPrices(ENV.NODE_ENV, ENV.MONGODB_URI);
    const migratedLegacyProduct = await Product.collection.findOne({ sku: legacySku });
    assert(
      migratedLegacyCount >= 1 &&
        migratedLegacyProduct?.legacyPrice === 234.56 &&
        migratedLegacyProduct.legacyCurrency === 'USD' &&
        migratedLegacyProduct.pricePaise === null &&
        migratedLegacyProduct.priceAvailable === false &&
        migratedLegacyProduct.currency === 'INR' &&
        !Object.prototype.hasOwnProperty.call(migratedLegacyProduct, 'price'),
      'Legacy prices are retained as unavailable and are not converted'
    );

    const testProduct = await Product.create({
      name: 'Temporary India API Test Product',
      slug: `temporary-india-api-test-${suffix}`,
      category: category._id,
      brand: 'Test Demonstration',
      sku: `TEST-${suffix}`,
      description: 'Temporary API-test listing with no supplier claims.',
      shortDescription: 'Temporary India API-test product.',
      images: [],
      pricePaise: 1234,
      currency: 'INR',
      packQuantity: 'Pack details to be confirmed',
      minOrderQuantity: 1,
      stockStatus: 'out_of_stock',
      specifications: { 'Supplier data status': 'Not verified' },
      disclaimer: 'Temporary test record.',
    });
    testProductId = testProduct._id as mongoose.Types.ObjectId;

    await User.create({
      name: 'Temporary API Administrator',
      email: adminEmail,
      password: adminPassword,
      role: 'admin',
      country: 'India',
    });

    server = http.createServer(app);
    await new Promise<void>((resolve) => server?.listen(0, '127.0.0.1', resolve));

    const health = await request(server, 'GET', '/api/health');
    assert(
      health.status === 200 &&
        health.data.status === 'ok' &&
        health.data.database === 'connected' &&
        /^[0-9a-f-]{36}$/i.test(String(health.headers['x-request-id'])),
      'Readiness endpoint confirms MongoDB ping and returns an operational request ID'
    );
    const readiness = await request(server, 'GET', '/api/health/ready');
    const liveness = await request(server, 'GET', '/api/health/live');
    assert(
      readiness.status === 200 &&
        readiness.data.database === 'connected' &&
        liveness.status === 200 &&
        liveness.data.status === 'ok' &&
        !Object.prototype.hasOwnProperty.call(liveness.data, 'database'),
      'Separate readiness and liveness probes report dependency state correctly'
    );

    const originalAppEnvironment = ENV.APP_ENVIRONMENT;
    const originalClientUrl = ENV.CLIENT_URL;
    let stagingHealth: Awaited<ReturnType<typeof request>>;
    let stagingOrigin: Awaited<ReturnType<typeof request>>;
    let productionOrigin: Awaited<ReturnType<typeof request>>;
    try {
      ENV.APP_ENVIRONMENT = 'staging';
      ENV.CLIENT_URL = 'https://retail-cash-preview.vercel.app';
      stagingHealth = await request(server, 'GET', '/api/health/ready');
      stagingOrigin = await request(server, 'GET', '/api/health/live', {
        Origin: 'https://retail-cash-preview.vercel.app',
      });
      productionOrigin = await request(server, 'GET', '/api/health/live', {
        Origin: 'https://retail-cash.vercel.app',
      });
    } finally {
      ENV.APP_ENVIRONMENT = originalAppEnvironment;
      ENV.CLIENT_URL = originalClientUrl;
    }
    assert(
      stagingHealth!.data.environment === 'staging' &&
        stagingHealth!.status === 200 &&
        stagingOrigin!.headers['access-control-allow-origin'] ===
          'https://retail-cash-preview.vercel.app' &&
        !productionOrigin!.headers['access-control-allow-origin'],
      'Staging health reports the deployment environment and CORS allows only the configured Preview origin'
    );

    const allowedOrigin = await request(server, 'GET', '/api/health', {
      Origin: 'http://localhost:3000',
    });
    assert(
      allowedOrigin.headers['access-control-allow-origin'] === 'http://localhost:3000',
      'CORS allows the configured local frontend origin'
    );
    const untrustedOrigin = await request(server, 'GET', '/api/health', {
      Origin: 'https://untrusted.example',
    });
    assert(
      !untrustedOrigin.headers['access-control-allow-origin'],
      'CORS does not grant access to untrusted origins'
    );

    const registration = {
      name: 'Temporary API Customer',
      email: customerEmail,
      password: 'TestCustomer-Password1!',
      companyName: 'Temporary Test Retail Ltd',
      phone: '+91 98765 43210',
      country: 'India',
      state: 'Maharashtra',
      city: 'Pune',
      postalCode: '411001',
      businessAddress: 'Test Building, Market Road',
      gstin: '',
    };
    const registrationResponse = await request(server, 'POST', '/api/auth/register', {}, registration);
    if (registrationResponse.data.user?.id) {
      testUserIds.push(new mongoose.Types.ObjectId(registrationResponse.data.user.id));
    }
    assert(
      registrationResponse.status === 201 && registrationResponse.data.user.role === 'customer',
      'Registration creates a customer account',
      registrationResponse.data
    );
    const customerToken = registrationResponse.data.token;

    const storedCustomer = await User.findOne({ email: customerEmail }).select('+password');
    if (storedCustomer) testUserIds.push(storedCustomer._id as mongoose.Types.ObjectId);
    assert(
      !!storedCustomer?.password &&
        storedCustomer.password !== registration.password &&
        (await storedCustomer.comparePassword(registration.password)),
      'Registration stores a bcrypt hash and returns the registered customer profile'
    );
    assert(
      registrationResponse.data.user.country === 'India' &&
        registrationResponse.data.user.postalCode === '411001' &&
        registrationResponse.data.user.emailVerified === false &&
          registrationResponse.data.verificationEmailPreviewed === true,
      'Customer profile includes Indian business location fields',
      registrationResponse.data.user
    );

    const registrationEmail = getMockEmailMessages().find(
      (message) => message.to === customerEmail && message.subject.startsWith('Verify')
    );
    const verificationToken = registrationEmail?.text.match(/[?&]token=([a-f0-9]{64})/i)?.[1] || '';
    const storedVerificationToken = await EmailActionToken.findOne({
      userId: storedCustomer?._id,
      purpose: 'verify_email',
    }).select('+tokenHash');
    assert(
      !!verificationToken &&
        !!storedVerificationToken &&
        storedVerificationToken.tokenHash === hashEmailActionToken(verificationToken) &&
        storedVerificationToken.tokenHash !== verificationToken &&
        storedVerificationToken.expiresAt.getTime() > Date.now() &&
        storedVerificationToken.expiresAt.getTime() <= Date.now() + 30 * 60 * 1000 &&
        !!registrationEmail?.text.includes(`/verify-email#token=${verificationToken}`) &&
        !JSON.stringify(registrationResponse.data).includes(verificationToken),
      'Registration logs a one-time web/app link while storing only its hash and not returning the token'
    );

    const unverifiedLogin = await request(server, 'POST', '/api/auth/login', {}, {
      email: customerEmail,
      password: registration.password,
    });
    assert(
      unverifiedLogin.status === 200 && unverifiedLogin.data.user.emailVerified === false,
      'Unverified customers retain existing login behavior'
    );

    const wrongPurposeToken = await request(server, 'POST', '/api/auth/reset-password', {}, {
      token: verificationToken,
      password: 'NewTestPassword-42!',
    });
    assert(wrongPurposeToken.status === 400, 'Email verification tokens cannot be used for password recovery');

    const verifyResponse = await request(server, 'POST', '/api/auth/verify-email', {}, {
      token: verificationToken,
    });
    assert(
      verifyResponse.status === 200 &&
        verifyResponse.data.user.emailVerified === true &&
        (await User.findOne({ email: customerEmail }))?.emailVerified === true,
      'Email verification activates the account using the emailed token'
    );
    const reusedVerification = await request(server, 'POST', '/api/auth/verify-email', {}, {
      token: verificationToken,
    });
    assert(reusedVerification.status === 400, 'A verified email token cannot be reused');

    const expiredVerificationToken = randomBytes(32).toString('hex');
    await EmailActionToken.create({
      userId: storedCustomer?._id,
      purpose: 'verify_email',
      tokenHash: hashEmailActionToken(expiredVerificationToken),
      expiresAt: new Date(Date.now() - 1000),
    });
    const expiredVerification = await request(server, 'POST', '/api/auth/verify-email', {}, {
      token: expiredVerificationToken,
    });
    assert(expiredVerification.status === 400, 'Expired email verification tokens are rejected');

    const expiredResetToken = randomBytes(32).toString('hex');
    await EmailActionToken.create({
      userId: storedCustomer?._id,
      purpose: 'password_reset',
      tokenHash: hashEmailActionToken(expiredResetToken),
      expiresAt: new Date(Date.now() - 1000),
    });
    const expiredReset = await request(server, 'POST', '/api/auth/reset-password', {}, {
      token: expiredResetToken,
      password: 'NewTestPassword-42!',
    });
    assert(expiredReset.status === 400, 'Expired password reset tokens are rejected');

    const invalidRegistration = await request(server, 'POST', '/api/auth/register', {}, {
      ...registration,
      email: `invalid-${suffix}@example.test`,
      phone: '12345',
    });
    assert(invalidRegistration.status === 400, 'Invalid mobile number is rejected');

    const login = await request(server, 'POST', '/api/auth/login', {}, {
      email: customerEmail,
      password: registration.password,
    });
    assert(login.status === 200 && login.data.user.role === 'customer', 'Customer login succeeds');

    const customerHeaders = { Authorization: `Bearer ${customerToken}` };
    const profile = await request(server, 'GET', '/api/auth/me', customerHeaders);
    assert(
      profile.status === 200 && profile.data.user.state === 'Maharashtra',
      'Current customer profile returns Indian address fields',
      profile.data
    );

    const adminLogin = await request(server, 'POST', '/api/auth/login', {}, {
      email: adminEmail,
      password: adminPassword,
    });
    assert(adminLogin.status === 200 && adminLogin.data.user.role === 'admin', 'Administrator login succeeds');
    const adminHeaders = { Authorization: `Bearer ${adminLogin.data.token}` };

    const forbidden = await request(server, 'GET', '/api/admin/stats', customerHeaders);
    assert(forbidden.status === 403, 'Customer is denied access to admin APIs');

    const stats = await request(server, 'GET', '/api/admin/stats', adminHeaders);
    assert(stats.status === 200 && stats.data.stats.totalProducts >= 1, 'Dashboard stats use database records');

    const inactiveCategoryName = `Temporary Admin Category ${suffix}`;
    const createCategory = await request(server, 'POST', '/api/categories', adminHeaders, {
      name: inactiveCategoryName,
      description: 'Temporary API category for admin CRUD verification.',
      icon: 'Package',
      imageUrl: '',
      displayOrder: 20,
      isActive: false,
    });
    const createdCategoryId = createCategory.data.category?._id;
    if (createdCategoryId) testCategoryIds.push(new mongoose.Types.ObjectId(createdCategoryId));
    assert(
      createCategory.status === 201 && createCategory.data.category?.isActive === false,
      'Administrator can create an inactive category with validated fields'
    );
    const inactiveCategoriesPublic = await request(server, 'GET', '/api/categories?includeInactive=true');
    assert(
      inactiveCategoriesPublic.status === 401,
      'Inactive category listing requires administrator authentication'
    );
    const inactiveCategoriesAdmin = await request(
      server,
      'GET',
      '/api/categories?includeInactive=true',
      adminHeaders
    );
    assert(
      inactiveCategoriesAdmin.status === 200 &&
        inactiveCategoriesAdmin.data.categories.some((item: any) => item._id === createdCategoryId),
      'Administrator can list inactive categories'
    );
    const inactiveCategoryPublic = await request(
      server,
      'GET',
      `/api/categories/${createCategory.data.category?.slug}`
    );
    const inactiveCategoryAdmin = await request(
      server,
      'GET',
      `/api/categories/${createCategory.data.category?.slug}`,
      adminHeaders
    );
    assert(
      inactiveCategoryPublic.status === 404 && inactiveCategoryAdmin.status === 200,
      'Inactive category details are hidden from public requests and available to admins'
    );
    const updateCategory = await request(
      server,
      'PUT',
      `/api/categories/${createdCategoryId}`,
      adminHeaders,
      { name: `${inactiveCategoryName} Updated`, displayOrder: 21 }
    );
    assert(
      updateCategory.status === 200 &&
        updateCategory.data.category?.slug.endsWith('-updated') &&
        updateCategory.data.category?.displayOrder === 21,
      'Administrator can update a category and its generated slug'
    );
    const duplicateCategory = await request(server, 'POST', '/api/categories', adminHeaders, {
      name: `${inactiveCategoryName} Updated`,
      description: 'Duplicate category name should be rejected.',
    });
    assert(duplicateCategory.status === 409, 'Duplicate category names are rejected');
    const deleteCategory = await request(
      server,
      'DELETE',
      `/api/categories/${createdCategoryId}`,
      adminHeaders
    );
    assert(deleteCategory.status === 200, 'Administrator can delete an unused category');

    const categories = await request(server, 'GET', '/api/categories');
    assert(categories.status === 200 && categories.data.categories.some((item: any) => item._id === category._id.toString()), 'Category API returns database categories');

    const categoryResponse = await request(server, 'GET', `/api/categories/${category.slug}`);
    assert(categoryResponse.status === 200, 'Category slug lookup succeeds');

    const productList = await request(server, 'GET', `/api/products?category=${category.slug}`);
    assert(
      productList.status === 200 &&
        productList.data.products[0]?.currency === 'INR' &&
        productList.data.products[0]?.price === 12.34 &&
        productList.data.products[0]?.pricePaise === 1234,
      'Product API returns rupees while persisting integer paise',
      productList.data
    );
    const publicAllProducts = await request(server, 'GET', '/api/products?status=all');
    const adminAllProducts = await request(server, 'GET', '/api/products?status=all', adminHeaders);
    assert(
      publicAllProducts.status === 401 && adminAllProducts.status === 200,
      'Draft and archived product listing requires administrator authentication'
    );
    const invalidProductCategory = await request(server, 'POST', '/api/products', adminHeaders, {
      name: 'Temporary Product with Invalid Category',
      brand: 'Temporary Vendor',
      sku: `BAD-CAT-${suffix}`,
      category: 'no-such-category',
      description: 'This temporary product references no category.',
      shortDescription: 'Invalid category test.',
      price: 10,
      packQuantity: 'Pack of one',
    });
    assert(
      invalidProductCategory.status === 400,
      'Product creation rejects unknown category IDs or slugs'
    );
    const protectedCategoryDelete = await request(
      server,
      'DELETE',
      `/api/categories/${category._id}`,
      adminHeaders
    );
    assert(
      protectedCategoryDelete.status === 400,
      'Categories assigned to products cannot be deleted'
    );

    const categoryPageTwo = await request(
      server,
      'GET',
      `/api/products?category=${category.slug}&limit=1&page=2`
    );
    assert(
      categoryPageTwo.status === 200 &&
        categoryPageTwo.data.page === 2 &&
        categoryPageTwo.data.total === 2 &&
        categoryPageTwo.data.products.length === 1,
      'Product category listing supports pagination'
    );

    const searchQuery = new URLSearchParams({ search: 'Temporary India API Test' });
    const search = await request(server, 'GET', `/api/products?${searchQuery.toString()}`);
    assert(search.status === 200 && search.data.products.length >= 1, 'Product search returns matching database records');

    const specQuery = new URLSearchParams({
      specificationKey: 'Supplier data status',
      specificationValue: 'not verified',
    });
    const specificationFilter = await request(server, 'GET', `/api/products?${specQuery.toString()}`);
    assert(
      specificationFilter.status === 200 &&
        specificationFilter.data.products.some((item: any) => item.sku === testProduct.sku),
      'Specification filters match product fields without case sensitivity'
    );

    const literalSpecificationFilter = await request(
      server,
      'GET',
      '/api/products?specificationKey=Supplier%20data%20status&specificationValue=.*'
    );
    assert(
      literalSpecificationFilter.status === 200 &&
        literalSpecificationFilter.data.products.length === 0,
      'Specification filter values are treated as literal text'
    );

    const incompleteSpecificationFilter = await request(
      server,
      'GET',
      '/api/products?specificationKey=Supplier%20data%20status'
    );
    assert(incompleteSpecificationFilter.status === 400, 'Incomplete specification filters are rejected');

    const invalidSpecificationFilter = await request(
      server,
      'GET',
      '/api/products?specificationKey=%24where&specificationValue=x'
    );
    assert(invalidSpecificationFilter.status === 400, 'Unsafe specification field names are rejected');

    const literalSearchWildcard = await request(server, 'GET', '/api/products?search=.*');
    const literalSearchReDoS = await request(server, 'GET', `/api/products?search=${encodeURIComponent('(a+)+$')}`);
    assert(
      literalSearchWildcard.status === 200 &&
        literalSearchWildcard.data.products.length === 0 &&
        literalSearchReDoS.status === 200 &&
        literalSearchReDoS.data.products.length === 0,
      'Public product search treats regex metacharacters as literal text'
    );
    const emptySearch = await request(server, 'GET', '/api/products?search=');
    assert(
      emptySearch.status === 200 && emptySearch.data.products.length >= 1,
      'Empty product search returns the normal active catalogue'
    );
    const longSearch = await request(server, 'GET', `/api/products?search=${'a'.repeat(101)}`);
    const repeatedSearch = await request(server, 'GET', '/api/products?search=a&search=b');
    assert(
      longSearch.status === 400 && repeatedSearch.status === 400,
      'Overlong and array-valued product search parameters are rejected with 400'
    );
    const operatorStatus = await request(server, 'GET', '/api/products?status%5B%24ne%5D=null', adminHeaders);
    const unauthOperatorStatus = await request(server, 'GET', '/api/products?status%5B%24ne%5D=null');
    assert(
      operatorStatus.status === 400 && unauthOperatorStatus.status === 401,
      'MongoDB operator-object query parameters are rejected and non-active status stays admin-gated',
      { operatorStatus: operatorStatus.status, unauthOperatorStatus: unauthOperatorStatus.status }
    );
    const malformedJson = await request(server, 'POST', '/api/auth/login', {}, '{not-valid-json');
    const expiredAuth = await request(server, 'GET', '/api/auth/me', {
      Authorization: `Bearer ${jwt.sign(
        { userId: 'unit-user', role: 'admin', email: 'unit@example.test' },
        ENV.JWT_SECRET,
        { algorithm: 'HS256', expiresIn: -1 }
      )}`,
    });
    const forgedAuth = await request(server, 'GET', '/api/auth/me', {
      Authorization: `Bearer ${jwt.sign(
        { userId: 'unit-user', role: 'admin', email: 'unit@example.test' },
        randomBytes(32).toString('hex'),
        { algorithm: 'HS256', expiresIn: '1h' }
      )}`,
    });
    assert(
      malformedJson.status === 400 && expiredAuth.status === 401 && forgedAuth.status === 401,
      'Malformed JSON bodies return 400 while expired and forged Bearer JWTs return 401'
    );
    const invalidPagination = await Promise.all([
      request(server, 'GET', '/api/products?page=abc'),
      request(server, 'GET', '/api/products?page=0'),
      request(server, 'GET', '/api/products?limit=1000'),
      request(server, 'GET', '/api/products?limit=abc'),
    ]);
    assert(
      invalidPagination.every((res) => res.status === 400),
      'Invalid product pagination parameters are rejected with 400',
      invalidPagination.map((res) => res.status)
    );
    const invalidSort = await request(server, 'GET', '/api/products?sortBy%5B%24ne%5D=null');
    const invalidBrand = await request(server, 'GET', '/api/products?brand=A&brand=B');
    const invalidPrice = await Promise.all([
      request(server, 'GET', '/api/products?minPrice=-5'),
      request(server, 'GET', '/api/products?maxPrice=Infinity'),
      request(server, 'GET', '/api/products?minPrice=999&maxPrice=1'),
    ]);
    const invalidStockStatus = await request(server, 'GET', '/api/products?stockStatus=unknown');
    assert(
      invalidSort.status === 400 &&
        invalidBrand.status === 400 &&
        invalidPrice.every((res) => res.status === 400) &&
        invalidStockStatus.status === 400,
      'Invalid sort, brand, price and stock-status query parameters are rejected with 400',
      {
        invalidSort: invalidSort.status,
        invalidBrand: invalidBrand.status,
        invalidPrice: invalidPrice.map((res) => res.status),
        invalidStockStatus: invalidStockStatus.status,
      }
    );

    const brands = await request(server, 'GET', '/api/products/meta/brands');
    assert(brands.status === 200 && brands.data.brands.includes('Test Demonstration'), 'Brand metadata reflects products');

    const invalidCategoryBrands = await request(server, 'GET', '/api/products/meta/brands?category=unknown-category');
    assert(invalidCategoryBrands.status === 200 && invalidCategoryBrands.data.brands.length === 0, 'Unknown category brand filter returns no brands');

    const detail = await request(server, 'GET', `/api/products/${testProduct.slug}`);
    assert(detail.status === 200 && detail.data.product.sku === testProduct.sku, 'Product detail lookup succeeds');

    const createProduct = await request(server, 'POST', '/api/products', adminHeaders, {
      name: 'Temporary Admin-Created Product',
      brand: 'Test Demonstration',
      sku: `CREATE-${suffix}`,
      vendorReference: `VENDOR-${suffix}`,
      category: category._id.toString(),
      description: 'Temporary admin-created product for API verification.',
      shortDescription: 'Temporary API test product.',
      price: 99.95,
      currency: 'INR',
      packQuantity: 'Test pack',
      stockStatus: 'unverified',
      specifications: { 'Supplier data status': 'Not verified' },
    });
    assert(
      createProduct.status === 201 &&
        createProduct.data.product.price === 99.95 &&
        createProduct.data.product.pricePaise === 9995 &&
        createProduct.data.product.dataOrigin === 'vendor' &&
        createProduct.data.product.vendorReference === `VENDOR-${suffix}` &&
        createProduct.data.product.disclaimer === '' &&
        createProduct.data.product.stockStatus === 'unverified',
      'Admin product creation stores vendor data and INR price without a demo disclaimer',
      createProduct.data
    );
    const createdProductId = createProduct.data.product._id;
    const publicVendorProduct = await request(
      server,
      'GET',
      `/api/products/${createProduct.data.product.slug}`
    );
    const adminVendorProducts = await request(
      server,
      'GET',
      '/api/products?status=all',
      adminHeaders
    );
    assert(
      !Object.prototype.hasOwnProperty.call(publicVendorProduct.data.product, 'vendorReference') &&
        adminVendorProducts.data.products.some(
          (product: any) => product._id === createdProductId && product.vendorReference === `VENDOR-${suffix}`
        ),
      'Vendor references are private in public product responses and visible to admins'
    );

    const updateProduct = await request(server, 'PUT', `/api/products/${createdProductId}`, adminHeaders, {
      price: 11.5,
      stockStatus: 'low_stock',
    });
    assert(
      updateProduct.status === 200 &&
        updateProduct.data.product.price === 11.5 &&
        updateProduct.data.product.pricePaise === 1150 &&
        updateProduct.data.product.dataOrigin === 'vendor',
      'Product update preserves paise accuracy and ignores client source changes',
      updateProduct.data
    );
    const originOverride = await request(
      server,
      'PUT',
      `/api/products/${createdProductId}`,
      adminHeaders,
      { dataOrigin: 'demo' }
    );
    assert(
      originOverride.status === 400,
      'Clients cannot change a product data origin during updates'
    );

    const unauthorizedImage = multipartFile('image', 'image.png', 'image/png', Buffer.from('not-image'));
    const unauthorizedImageUpload = await request(
      server,
      'POST',
      '/api/admin/product-images',
      { ...customerHeaders, ...unauthorizedImage.headers },
      unauthorizedImage.body
    );
    assert(unauthorizedImageUpload.status === 403, 'Product image upload requires an administrator');

    const validPng = Buffer.from(
      'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/rS8AAAAASUVORK5CYII=',
      'base64'
    );
    const imageUploadForm = multipartFile('image', '../../unsafe-name.png', 'image/png', validPng);
    const imageUpload = await request(
      server,
      'POST',
      '/api/admin/product-images',
      { ...adminHeaders, ...imageUploadForm.headers },
      imageUploadForm.body
    );
    assert(
      imageUpload.status === 201 &&
        /^\/uploads\/products\/[a-f0-9-]{36}\.png$/i.test(imageUpload.data.imageUrl),
      'Administrator can upload a signature-verified image under a generated safe filename'
    );
    const imageProduct = await request(server, 'POST', '/api/products', adminHeaders, {
      name: 'Temporary Product with Local Image',
      brand: 'Temporary Vendor',
      sku: `IMAGE-${suffix}`,
      vendorReference: `IMAGE-REF-${suffix}`,
      category: category._id.toString(),
      description: 'Temporary product uses an uploaded local image.',
      shortDescription: 'Local image persistence test.',
      price: 14.25,
      packQuantity: 'Pack of one',
      images: [imageUpload.data.imageUrl],
      stockStatus: 'unverified',
    });
    assert(
      imageProduct.status === 201 &&
        imageProduct.data.product.images?.[0] === imageUpload.data.imageUrl,
      'Uploaded image paths can be saved on a vendor product'
    );
    const missingLocalImage = await request(
      server,
      'PUT',
      `/api/products/${imageProduct.data.product._id}`,
      adminHeaders,
      { images: ['/uploads/products/00000000-0000-4000-8000-000000000000.png'] }
    );
    assert(
      missingLocalImage.status === 400,
      'Products cannot reference missing local image files'
    );
    const servedImage = await request(server, 'GET', imageUpload.data.imageUrl);
    assert(
      servedImage.status === 200 && servedImage.headers['content-type'] === 'image/png',
      'Locally uploaded product images are served with an image content type'
    );

    const savedImageConfig = {
      provider: ENV.PRODUCT_IMAGE_PROVIDER,
      cloudName: ENV.CLOUDINARY_CLOUD_NAME,
      apiKey: ENV.CLOUDINARY_API_KEY,
      apiSecret: ENV.CLOUDINARY_API_SECRET,
      folder: ENV.CLOUDINARY_FOLDER,
    };
    const originalFetch = globalThis.fetch;
    let cloudinaryRequestUrl = '';
    let cloudinaryRequestBody: BodyInit | null | undefined;
    try {
      ENV.PRODUCT_IMAGE_PROVIDER = 'cloudinary';
      ENV.CLOUDINARY_CLOUD_NAME = 'test-cloud';
      ENV.CLOUDINARY_API_KEY = 'test-cloudinary-key';
      ENV.CLOUDINARY_API_SECRET = 'test-cloudinary-secret';
      ENV.CLOUDINARY_FOLDER = 'retail-cash-supplies/products';
      globalThis.fetch = async (input, init) => {
        cloudinaryRequestUrl = String(input);
        cloudinaryRequestBody = init?.body;
        return new Response(
          JSON.stringify({
            secure_url:
              'https://res.cloudinary.com/test-cloud/image/upload/v123/retail-cash-supplies/products/test.png',
          }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      };
      const cloudinaryUploadForm = multipartFile('image', 'product.png', 'image/png', validPng);
      const cloudinaryUpload = await request(
        server,
        'POST',
        '/api/admin/product-images',
        { ...adminHeaders, ...cloudinaryUploadForm.headers },
        cloudinaryUploadForm.body
      );
      const cloudinaryForm =
        cloudinaryRequestBody instanceof FormData ? cloudinaryRequestBody : undefined;
      const expectedCloudinarySignature = cloudinaryForm
        ? createHash('sha256')
            .update(
              ['folder', 'public_id', 'timestamp']
                .sort()
                .map((key) => `${key}=${String(cloudinaryForm.get(key))}`)
                .join('&') + 'test-cloudinary-secret'
            )
            .digest('hex')
        : '';
      assert(
        cloudinaryUpload.status === 201 &&
          cloudinaryUpload.data.imageUrl.startsWith('https://res.cloudinary.com/test-cloud/') &&
          cloudinaryRequestUrl === 'https://api.cloudinary.com/v1_1/test-cloud/image/upload' &&
          cloudinaryForm?.get('signature') === expectedCloudinarySignature &&
          cloudinaryForm?.get('api_key') === 'test-cloudinary-key' &&
          !Array.from(cloudinaryForm?.entries() || []).some(
            ([, value]) => value === 'test-cloudinary-secret'
          ),
        'Cloudinary upload is signed server-side and returns only a validated HTTPS asset URL'
      );
      const cloudinaryProduct = await request(server, 'POST', '/api/products', adminHeaders, {
        name: 'Temporary Product with Cloudinary Image',
        brand: 'Temporary Vendor',
        sku: `CLOUD-${suffix}`,
        vendorReference: `CLOUD-REF-${suffix}`,
        category: category._id.toString(),
        description: 'Temporary product uses a mocked Cloudinary image URL.',
        shortDescription: 'Cloudinary image persistence test.',
        price: 18.5,
        packQuantity: 'Pack of one',
        images: [cloudinaryUpload.data.imageUrl],
        stockStatus: 'unverified',
      });
      assert(
        cloudinaryProduct.status === 201 &&
          cloudinaryProduct.data.product.images?.[0] === cloudinaryUpload.data.imageUrl,
        'A remote provider image URL can be persisted with the MongoDB product record'
      );
    } finally {
      globalThis.fetch = originalFetch;
      ENV.PRODUCT_IMAGE_PROVIDER = savedImageConfig.provider;
      ENV.CLOUDINARY_CLOUD_NAME = savedImageConfig.cloudName;
      ENV.CLOUDINARY_API_KEY = savedImageConfig.apiKey;
      ENV.CLOUDINARY_API_SECRET = savedImageConfig.apiSecret;
      ENV.CLOUDINARY_FOLDER = savedImageConfig.folder;
    }

    const invalidImageForm = multipartFile(
      'image',
      'valid-extension.png',
      'image/png',
      Buffer.from('not an image')
    );
    const invalidImageUpload = await request(
      server,
      'POST',
      '/api/admin/product-images',
      { ...adminHeaders, ...invalidImageForm.headers },
      invalidImageForm.body
    );
    assert(invalidImageUpload.status === 415, 'Image uploads reject content that does not match supported image signatures');
    const oversizedImageForm = multipartFile(
      'image',
      'oversized.png',
      'image/png',
      Buffer.alloc(5 * 1024 * 1024 + 1, 0x41)
    );
    const oversizedImageUpload = await request(
      server,
      'POST',
      '/api/admin/product-images',
      { ...adminHeaders, ...oversizedImageForm.headers },
      oversizedImageForm.body
    );
    assert(oversizedImageUpload.status === 413, 'Image upload enforces the 5 MB size limit');

    const csvHeaders = [
      'name',
      'category',
      'brand',
      'sku',
      'vendorReference',
      'description',
      'shortDescription',
      'images',
      'price',
      'currency',
      'packQuantity',
      'minOrderQuantity',
      'stockStatus',
      'specifications',
      'isFeatured',
      'status',
    ];
    const csvCell = (value: string) => `"${value.replace(/"/g, '""')}"`;
    const csvProductValues = [
      'Imported Vendor Product',
      category.slug,
      'Verified Vendor',
      `CSV-${suffix}`,
      `REF-${suffix}`,
      'Vendor supplied description for CSV integration testing.',
      'CSV imported test product.',
      '[]',
      '25.50',
      'INR',
      'Pack of 5',
      '2',
      'unverified',
      '{"Material":"Paper"}',
      'false',
      'draft',
    ];
    const csvContent = `${csvHeaders.join(',')}\r\n${csvProductValues.map(csvCell).join(',')}\r\n`;
    const csvForm = multipartFile('file', 'vendor-products.csv', 'text/csv', csvContent);
    const productsBeforePreview = await Product.countDocuments({ category: category._id });
    const csvPreview = await request(
      server,
      'POST',
      '/api/admin/products/import?dryRun=true',
      { ...adminHeaders, ...csvForm.headers },
      csvForm.body
    );
    assert(
      csvPreview.status === 200 &&
        csvPreview.data.preview?.rowCount === 1 &&
        (await Product.countDocuments({ category: category._id })) === productsBeforePreview,
      'CSV dry-run validates rows without writing products'
    );
    const csvUnconfirmed = await request(
      server,
      'POST',
      '/api/admin/products/import',
      { ...adminHeaders, ...csvForm.headers },
      csvForm.body
    );
    assert(
      csvUnconfirmed.status === 400 &&
        !(await Product.exists({ sku: `CSV-${suffix}` })),
      'CSV import requires an explicit confirmation after preview'
    );
    const csvImport = await request(
      server,
      'POST',
      '/api/admin/products/import?confirm=true',
      { ...adminHeaders, ...csvForm.headers },
      csvForm.body
    );
    const importedCsvProduct = await Product.findOne({ sku: `CSV-${suffix}` }).select('+vendorReference');
    assert(
      csvImport.status === 201 &&
        csvImport.data.importedCount === 1 &&
        importedCsvProduct?.dataOrigin === 'vendor' &&
        importedCsvProduct.vendorReference === `REF-${suffix}` &&
        importedCsvProduct.pricePaise === 2550 &&
        importedCsvProduct.status === 'draft',
      'Confirmed CSV import persists validated vendor data in paise as a draft'
    );
    const duplicateCsvImport = await request(
      server,
      'POST',
      '/api/admin/products/import?confirm=true',
      { ...adminHeaders, ...csvForm.headers },
      csvForm.body
    );
    assert(
      duplicateCsvImport.status === 409 &&
        (await Product.countDocuments({ sku: `CSV-${suffix}` })) === 1,
      'CSV import never overwrites or duplicates an existing SKU'
    );
    const invalidCsvForm = multipartFile(
      'file',
      'invalid.csv',
      'text/csv',
      `${csvHeaders.join(',')}\r\n${csvProductValues.map((value, index) => csvCell(index === 2 ? '' : value.replace(`CSV-${suffix}`, `BAD-${suffix}`))).join(',')}\r\n`
    );
    const invalidCsvImport = await request(
      server,
      'POST',
      '/api/admin/products/import?confirm=true',
      { ...adminHeaders, ...invalidCsvForm.headers },
      invalidCsvForm.body
    );
    assert(
      invalidCsvImport.status === 400 &&
        !(await Product.exists({ sku: `BAD-${suffix}` })),
      'Invalid CSV rows are rejected before any product is written'
    );
    const preview500Rows = Array.from({ length: 500 }, (_, index) =>
      csvProductValues
        .map((value, column) => {
          if (column === 0) return `Preview Vendor Product ${index}`;
          if (column === 3) return `PREVIEW-${suffix}-${index}`;
          return value;
        })
        .map(csvCell)
        .join(',')
    );
    const csv500RowsForm = multipartFile(
      'file',
      'maximum-rows.csv',
      'text/csv',
      `${csvHeaders.join(',')}\r\n${preview500Rows.join('\r\n')}`
    );
    const productsBefore500RowPreview = await Product.countDocuments({ category: category._id });
    const csv500RowPreview = await request(
      server,
      'POST',
      '/api/admin/products/import?dryRun=true',
      { ...adminHeaders, ...csv500RowsForm.headers },
      csv500RowsForm.body
    );
    assert(
      csv500RowPreview.status === 200 &&
        csv500RowPreview.data.preview?.rowCount === 500 &&
        (await Product.countDocuments({ category: category._id })) === productsBefore500RowPreview,
      'CSV import accepts a 500-row dry-run without writing products'
    );
    const csv501RowsForm = multipartFile(
      'file',
      'too-many-rows.csv',
      'text/csv',
      `${csvHeaders.join(',')}\r\n${preview500Rows.join('\r\n')}\r\n${preview500Rows[0]}`
    );
    const csv501RowImport = await request(
      server,
      'POST',
      '/api/admin/products/import?dryRun=true',
      { ...adminHeaders, ...csv501RowsForm.headers },
      csv501RowsForm.body
    );
    assert(csv501RowImport.status === 413, 'CSV import rejects more than 500 rows');
    const oversizedCsvForm = multipartFile(
      'file',
      'oversized.csv',
      'text/csv',
      Buffer.alloc(1024 * 1024 + 1, 0x41)
    );
    const oversizedCsvImport = await request(
      server,
      'POST',
      '/api/admin/products/import?dryRun=true',
      { ...adminHeaders, ...oversizedCsvForm.headers },
      oversizedCsvForm.body
    );
    assert(oversizedCsvImport.status === 413, 'CSV upload enforces the 1 MB file-size limit');

    const deleteProduct = await request(server, 'DELETE', `/api/products/${createdProductId}`, adminHeaders);
    assert(deleteProduct.status === 200, 'Administrator can delete a temporary product');

    const enquiryPayload = {
      customerName: registration.name,
      businessName: registration.companyName,
      email: customerEmail,
      phone: registration.phone,
      country: registration.country,
      state: registration.state,
      city: registration.city,
      postalCode: registration.postalCode,
      businessAddress: registration.businessAddress,
      gstin: '',
      productId: testProductId?.toString(),
      requiredQuantity: 50,
      message: 'Please provide an indicative quotation for this demonstration item.',
    };
    const enquiryResponse = await request(server, 'POST', '/api/enquiries', customerHeaders, enquiryPayload);
    assert(enquiryResponse.status === 201, 'Registered customer can submit an enquiry', enquiryResponse.data);
    const enquiryId = enquiryResponse.data.enquiry.id;
    const storedEnquiry = await Enquiry.findById(enquiryId);
    assert(
      !!storedEnquiry &&
        storedEnquiry.userId?.toString() === registrationResponse.data.user.id &&
        storedEnquiry.history.length === 1,
      'Enquiry is linked to its customer and starts a history record'
    );

    const guestResponse = await request(server, 'POST', '/api/enquiries', {}, {
      ...enquiryPayload,
      email: `guest-${suffix}@example.test`,
      productId: undefined,
    });
    assert(guestResponse.status === 201, 'Guest enquiries are accepted');

    const invalidEnquiry = await request(server, 'POST', '/api/enquiries', {}, {
      ...enquiryPayload,
      email: `invalid-enquiry-${suffix}@example.test`,
      phone: '12345',
      postalCode: '12345',
      gstin: 'not-a-gstin',
    });
    assert(invalidEnquiry.status === 400, 'Invalid phone, PIN and GSTIN values are rejected');

    const enquiryList = await request(server, 'GET', '/api/enquiries', adminHeaders);
    assert(enquiryList.status === 200 && enquiryList.data.enquiries.length >= 1, 'Administrator can list enquiries');

    const adminSearchWildcard = await request(server, 'GET', '/api/enquiries?search=.*', adminHeaders);
    const adminSearchLong = await request(server, 'GET', `/api/enquiries?search=${'a'.repeat(101)}`, adminHeaders);
    const adminStatusOperator = await request(server, 'GET', '/api/enquiries?status%5B%24ne%5D=null', adminHeaders);
    const adminBadPage = await request(server, 'GET', '/api/enquiries?page=abc', adminHeaders);
    assert(
      adminSearchWildcard.status === 200 &&
        adminSearchWildcard.data.enquiries.length === 0 &&
        adminSearchLong.status === 400 &&
        adminStatusOperator.status === 400 &&
        adminBadPage.status === 400,
      'Admin enquiry search escapes regex, caps length, and rejects operator/pagination params',
      {
        wildcard: adminSearchWildcard.status,
        long: adminSearchLong.status,
        operator: adminStatusOperator.status,
        badPage: adminBadPage.status,
      }
    );

    const updateEnquiry = await request(server, 'PATCH', `/api/enquiries/${enquiryId}/status`, adminHeaders, {
      status: 'quoted',
      adminNotes: 'Illustrative quote in INR; taxes and shipping to be confirmed.',
    });
    assert(
      updateEnquiry.status === 200 &&
        updateEnquiry.data.enquiry.status === 'quoted' &&
        updateEnquiry.data.enquiry.history.length === 2,
      'Enquiry status changes are recorded in history',
      updateEnquiry.data
    );

    const invalidCurrency = await request(server, 'POST', '/api/products', adminHeaders, {
      name: 'Invalid Currency Product',
      brand: 'Test',
      sku: `USD-${suffix}`,
      category: category._id.toString(),
      description: 'Invalid currency test product description.',
      shortDescription: 'Invalid currency product.',
      price: 1,
      currency: 'USD',
      packQuantity: 'Test pack',
    });
    assert(invalidCurrency.status === 400, 'Non-INR product currency is rejected');

    // Mobile customer extensions: My Enquiries & Profile Editing
    const unauthMyEnquiries = await request(server, 'GET', '/api/enquiries/my');
    assert(unauthMyEnquiries.status === 401, 'Unauthenticated GET /api/enquiries/my is rejected with 401');

    const myEnquiries = await request(server, 'GET', '/api/enquiries/my', customerHeaders);
    assert(
      myEnquiries.status === 200 &&
        myEnquiries.data.enquiries.length === 1 &&
        myEnquiries.data.enquiries[0].adminNotes === undefined &&
        myEnquiries.data.enquiries[0].history.every((h: any) => h.notes === undefined),
      'Customer GET /api/enquiries/my returns own enquiries without internal admin notes',
      myEnquiries.data
    );

    const myEnquiryDetail = await request(server, 'GET', `/api/enquiries/my/${enquiryId}`, customerHeaders);
    assert(
      myEnquiryDetail.status === 200 &&
        myEnquiryDetail.data.enquiry._id === enquiryId &&
        myEnquiryDetail.data.enquiry.adminNotes === undefined,
      'Customer GET /api/enquiries/my/:id returns own enquiry safely'
    );

    const secondCustomerReg = await request(server, 'POST', '/api/auth/register', {}, {
      ...registration,
      name: 'Second Business Buyer',
      email: secondCustomerEmail,
    });
    testUserIds.push(new mongoose.Types.ObjectId(secondCustomerReg.data.user.id));
    const initialSecondVerificationToken = getMockEmailMessages()
      .find((message) => message.to === secondCustomerEmail && message.subject.startsWith('Verify'))
      ?.text.match(/[?&]token=([a-f0-9]{64})/i)?.[1] || '';
    const resendResponse = await request(server, 'POST', '/api/auth/resend-verification', {}, {
      email: secondCustomerEmail,
    });
    const resentVerificationToken = getMockEmailMessages()
      .filter((message) => message.to === secondCustomerEmail && message.subject.startsWith('Verify'))
      .slice(-1)[0]
      ?.text.match(/[?&]token=([a-f0-9]{64})/i)?.[1] || '';
    assert(
      resendResponse.status === 202 &&
        resendResponse.data.message === 'If an account needs this action, a local email preview will be written to the backend logs.' &&
        !!initialSecondVerificationToken &&
        !!resentVerificationToken &&
        initialSecondVerificationToken !== resentVerificationToken,
      'Verification resend uses a generic response and rotates the one-time token'
    );
    const invalidatedSecondToken = await request(server, 'POST', '/api/auth/verify-email', {}, {
      token: initialSecondVerificationToken,
    });
    const secondVerification = await request(server, 'POST', '/api/auth/verify-email', {}, {
      token: resentVerificationToken,
    });
    assert(
      invalidatedSecondToken.status === 400 && secondVerification.status === 200,
      'Resending verification invalidates the previous link and the latest link succeeds'
    );
    const secondHeaders = { Authorization: `Bearer ${secondCustomerReg.data.token}` };
    const crossCustomerRead = await request(server, 'GET', `/api/enquiries/my/${enquiryId}`, secondHeaders);
    assert(crossCustomerRead.status === 403, 'Customer B cannot access Customer A enquiry (403)');

    const profileUpdate = await request(server, 'PATCH', '/api/auth/me', customerHeaders, {
      companyName: 'Updated Cash Supplies Pvt Ltd',
      city: 'Mumbai',
      postalCode: '400001',
      gstin: '27AABCU9603R1ZM',
    });
    assert(
      profileUpdate.status === 200 &&
        profileUpdate.data.user.companyName === 'Updated Cash Supplies Pvt Ltd' &&
        profileUpdate.data.user.city === 'Mumbai' &&
        profileUpdate.data.user.role === 'customer',
      'Customer PATCH /api/auth/me updates permitted profile fields',
      profileUpdate.data
    );

    const invalidProfilePhone = await request(server, 'PATCH', '/api/auth/me', customerHeaders, {
      phone: '12345',
    });
    assert(invalidProfilePhone.status === 400, 'PATCH /api/auth/me rejects invalid phone');

    const invalidProfilePin = await request(server, 'PATCH', '/api/auth/me', customerHeaders, {
      postalCode: '012345',
    });
    assert(invalidProfilePin.status === 400, 'PATCH /api/auth/me rejects invalid PIN code');

    const invalidProfileGstin = await request(server, 'PATCH', '/api/auth/me', customerHeaders, {
      gstin: 'BADGSTIN',
    });
    assert(invalidProfileGstin.status === 400, 'PATCH /api/auth/me rejects invalid GSTIN');

    const roleEscalation = await request(server, 'PATCH', '/api/auth/me', customerHeaders, {
      role: 'admin',
    });
    assert(roleEscalation.status === 400, 'PATCH /api/auth/me rejects role escalation attempts');

    const emailChangeAttempt = await request(server, 'PATCH', '/api/auth/me', customerHeaders, {
      email: `hijack-${suffix}@example.test`,
    });
    assert(emailChangeAttempt.status === 400, 'PATCH /api/auth/me rejects unauthorized email updates');

    const knownPasswordRequest = await request(server, 'POST', '/api/auth/forgot-password', {}, {
      email: customerEmail,
    });
    const invalidEmailRecovery = await request(server, 'POST', '/api/auth/forgot-password', {}, {
      email: 'not-an-email',
    });
    const unknownPasswordRequest = await request(server, 'POST', '/api/auth/forgot-password', {}, {
      email: `unknown-${suffix}@example.test`,
    });
    assert(
      invalidEmailRecovery.status === 400 &&
      knownPasswordRequest.status === 202 &&
        unknownPasswordRequest.status === knownPasswordRequest.status &&
        unknownPasswordRequest.data.message === knownPasswordRequest.data.message,
      'Password reset requests do not disclose whether an account exists'
    );

    const resetMessage = getMockEmailMessages()
      .filter((message) => message.to === customerEmail && message.subject.startsWith('Reset'))
      .slice(-1)[0];
    const resetToken = resetMessage?.text.match(/[?&]token=([a-f0-9]{64})/i)?.[1] || '';
    const storedResetToken = await EmailActionToken.findOne({
      userId: storedCustomer?._id,
      purpose: 'password_reset',
    }).select('+tokenHash');
    assert(
      !!resetToken &&
        !!storedResetToken &&
        storedResetToken.tokenHash === hashEmailActionToken(resetToken) &&
        storedResetToken.tokenHash !== resetToken,
      'Password reset stores only a hash of the emailed token'
    );

    const invalidResetPassword = await request(server, 'POST', '/api/auth/reset-password', {}, {
      token: resetToken,
      password: 'short',
    });
    assert(invalidResetPassword.status === 400, 'Password reset enforces the minimum password length');
    const resetResponse = await request(server, 'POST', '/api/auth/reset-password', {}, {
      token: resetToken,
      password: 'NewTestPassword-42!',
    });
    const reusedResetToken = await request(server, 'POST', '/api/auth/reset-password', {}, {
      token: resetToken,
      password: 'AnotherTestPassword-42!',
    });
    assert(
      resetResponse.status === 200 && reusedResetToken.status === 400,
      'Password reset consumes its token exactly once'
    );

    const revokedSession = await request(server, 'GET', '/api/auth/me', customerHeaders);
    const updatedCustomer = await User.findOne({ email: customerEmail }).select('+password +tokenVersion');
    assert(
      revokedSession.status === 401 &&
        updatedCustomer?.tokenVersion === 1 &&
        (await updatedCustomer.comparePassword('NewTestPassword-42!')),
      'Password reset changes the password and revokes existing JWT sessions'
    );
    const newPasswordLogin = await request(server, 'POST', '/api/auth/login', {}, {
      email: customerEmail,
      password: 'NewTestPassword-42!',
    });
    assert(newPasswordLogin.status === 200, 'The new password can sign in normally');

    const logoutWithBearer = await request(server, 'POST', '/api/auth/logout', {
      Authorization: `Bearer ${newPasswordLogin.data.token}`,
    });
    const revokedBearerProfile = await request(server, 'GET', '/api/auth/me', {
      Authorization: `Bearer ${newPasswordLogin.data.token}`,
    });
    const setCookieHeader = String(logoutWithBearer.headers['set-cookie'] || '');
    assert(
      logoutWithBearer.status === 200 &&
        /token=;/.test(setCookieHeader) &&
        /HttpOnly/i.test(setCookieHeader) &&
        revokedBearerProfile.status === 401,
      'Logout clears the httpOnly cookie and revokes the Bearer JWT via tokenVersion',
      { logout: logoutWithBearer.status, cookie: setCookieHeader, profile: revokedBearerProfile.status }
    );
    const anonymousLogout = await request(server, 'POST', '/api/auth/logout');
    const invalidTokenLogout = await request(server, 'POST', '/api/auth/logout', {
      Authorization: 'Bearer invalid.jwt.value',
    });
    assert(
      anonymousLogout.status === 200 && invalidTokenLogout.status === 200,
      'Logout remains idempotent for anonymous and invalid-token requests'
    );

    const recoveryRateLimitResponses: number[] = [];
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const limitedRequest = await request(server, 'POST', '/api/auth/forgot-password', {}, {
        email: `rate-limit-${suffix}-${attempt}@example.test`,
      });
      recoveryRateLimitResponses.push(limitedRequest.status);
    }
    assert(
      recoveryRateLimitResponses.includes(429),
      'Email recovery requests are rate limited by client IP'
    );

    // Feedback workflow: public submit, validation/rate-limit guard exists via route, admin-only listing, status updates
    const invalidFeedback = await request(server, 'POST', '/api/feedback', {}, {
      name: 'A',
      message: 'short',
    });
    assert(invalidFeedback.status === 400, 'Invalid feedback submission is rejected with validation error');

    const feedbackSubmit = await request(server, 'POST', '/api/feedback', {}, {
      name: 'QA Feedback User',
      email: `feedback-${suffix}@example.test`,
      companyName: 'QA Supplies Pvt Ltd',
      rating: 4,
      message: 'This is synthetic QA feedback used for isolated local testing.',
      page: '/enquiry',
    });
    assert(
      feedbackSubmit.status === 201 &&
        feedbackSubmit.data.feedback?.status === 'new' &&
        feedbackSubmit.data.feedback?.id &&
        feedbackSubmit.data.feedback?.name === undefined &&
        feedbackSubmit.data.feedback?.email === undefined &&
        feedbackSubmit.data.feedback?.message === undefined,
      'Public feedback submission stores record and returns minimal non-PII response',
      feedbackSubmit.data
    );
    const feedbackId = feedbackSubmit.data.feedback.id as string;
    createdFeedbackId = new mongoose.Types.ObjectId(feedbackId);

    const unauthFeedbackList = await request(server, 'GET', '/api/feedback');
    assert(unauthFeedbackList.status === 401, 'Unauthenticated feedback listing is rejected');

    const freshCustomerLogin = await request(server, 'POST', '/api/auth/login', {}, { email: customerEmail, password: 'NewTestPassword-42!' });
    const freshCustomerHeaders = { Authorization: `Bearer ${freshCustomerLogin.data.token}` };
    assert(freshCustomerLogin.status === 200 && !!freshCustomerLogin.data.token, 'Fresh customer login succeeds after password reset for feedback auth checks');

    const customerFeedbackList = await request(server, 'GET', '/api/feedback', freshCustomerHeaders);
    assert(customerFeedbackList.status === 403, 'Non-admin feedback listing is rejected', customerFeedbackList.data);

    const adminFeedbackList = await request(server, 'GET', '/api/feedback', adminHeaders);
    const listedFeedback = (adminFeedbackList.data.feedback || []).find((f: any) => f._id === feedbackId);
    assert(
      adminFeedbackList.status === 200 &&
        listedFeedback &&
        listedFeedback.status === 'new' &&
        listedFeedback.rating === 4 &&
        listedFeedback.name === 'QA Feedback User',
      'Admin can list feedback records with expected fields',
      adminFeedbackList.data
    );

    const invalidFeedbackStatus = await request(server, 'PATCH', `/api/feedback/${feedbackId}/status`, adminHeaders, { status: 'bad' });
    assert(invalidFeedbackStatus.status === 400, 'Invalid feedback status is rejected');

    const customerFeedbackStatus = await request(server, 'PATCH', `/api/feedback/${feedbackId}/status`, freshCustomerHeaders, { status: 'reviewed' });
    assert(customerFeedbackStatus.status === 403, 'Non-admin cannot update feedback status', customerFeedbackStatus.data);

    const reviewedFeedback = await request(server, 'PATCH', `/api/feedback/${feedbackId}/status`, adminHeaders, { status: 'reviewed' });
    assert(
      reviewedFeedback.status === 200 &&
        reviewedFeedback.data.feedback?.status === 'reviewed' &&
        !!reviewedFeedback.data.feedback?.reviewedAt &&
        !!reviewedFeedback.data.feedback?.updatedAt,
      'Admin can mark feedback reviewed with audit timestamp',
      reviewedFeedback.data
    );

    const resolvedFeedback = await request(server, 'PATCH', `/api/feedback/${feedbackId}/status`, adminHeaders, { status: 'resolved' });
    assert(
      resolvedFeedback.status === 200 &&
        resolvedFeedback.data.feedback?.status === 'resolved' &&
        !!resolvedFeedback.data.feedback?.resolvedAt &&
        !!resolvedFeedback.data.feedback?.updatedAt,
      'Admin can mark feedback resolved with audit timestamp',
      resolvedFeedback.data
    );

    const adminStats = await request(server, 'GET', '/api/admin/stats', adminHeaders);
    assert(
      adminStats.status === 200 &&
        typeof adminStats.data.stats?.totalUsers === 'number' &&
        typeof adminStats.data.stats?.newUsersToday === 'number' &&
        Array.isArray(adminStats.data.stats?.dailyAcquisition) &&
        Array.isArray(adminStats.data.stats?.dailyEnquiryTrend) &&
        Array.isArray(adminStats.data.stats?.monthlyEnquiryTrend) &&
        typeof adminStats.data.stats?.totalFeedback === 'number' &&
        typeof adminStats.data.stats?.newFeedback === 'number',
      'Admin stats include DB-backed report metrics including feedback and acquisition trends',
      adminStats.data
    );

    const invalidFeedbackQuery = await Promise.all([
      request(server, 'GET', '/api/feedback?page=abc', adminHeaders),
      request(server, 'GET', '/api/feedback?status%5B%24ne%5D=null', adminHeaders),
    ]);
    assert(
      invalidFeedbackQuery.every((res) => res.status === 400),
      'Admin feedback listing rejects invalid pagination and operator-object status',
      invalidFeedbackQuery.map((res) => res.status)
    );

    // Phase 8O: live DB role authority mitigates admin demotion without waiting
    // for JWT expiry or a tokenVersion bump.
    await User.updateOne({ email: adminEmail }, { $set: { role: 'customer' } });
    const demotedAdminStats = await request(server, 'GET', '/api/admin/stats', adminHeaders);
    const demotedAdminEnquiries = await request(server, 'GET', '/api/enquiries', adminHeaders);
    await User.updateOne({ email: adminEmail }, { $set: { role: 'admin' } });
    const restoredAdminStats = await request(server, 'GET', '/api/admin/stats', adminHeaders);
    assert(
      demotedAdminStats.status === 403 &&
        demotedAdminEnquiries.status === 403 &&
        restoredAdminStats.status === 200,
      'Live DB admin role revokes admin access immediately on demotion and restores it on promotion',
      {
        demotedStats: demotedAdminStats.status,
        demotedEnquiries: demotedAdminEnquiries.status,
        restoredStats: restoredAdminStats.status,
      }
    );

    // Phase 8O: dual-credential logout revokes both Bearer and cookie sessions
    // even when they belong to different accounts (guaranteed distinct tokens).
    const dualLoginA = await request(server, 'POST', '/api/auth/login', {}, {
      email: customerEmail,
      password: 'NewTestPassword-42!',
    });
    const dualLoginB = await request(server, 'POST', '/api/auth/login', {}, {
      email: secondCustomerEmail,
      password: 'TestCustomer-Password1!',
    });
    const cookieHeader = String(dualLoginB.headers['set-cookie'] || '')
      .split(';')[0];
    const dualLogout = await request(
      server,
      'POST',
      '/api/auth/logout',
      {
        Authorization: `Bearer ${dualLoginA.data.token}`,
        Cookie: cookieHeader,
      }
    );
    const bearerAfterDualLogout = await request(server, 'GET', '/api/auth/me', {
      Authorization: `Bearer ${dualLoginA.data.token}`,
    });
    const cookieAfterDualLogout = await request(server, 'GET', '/api/auth/me', {
      Cookie: cookieHeader,
    });
    assert(
      dualLoginA.status === 200 &&
        dualLoginB.status === 200 &&
        dualLogout.status === 200 &&
        bearerAfterDualLogout.status === 401 &&
        cookieAfterDualLogout.status === 401,
      'Logout with both Bearer and cookie credentials revokes both sessions',
      {
        logout: dualLogout.status,
        bearerAfter: bearerAfterDualLogout.status,
        cookieAfter: cookieAfterDualLogout.status,
      }
    );

    // Phase 8O: error responses carry the request correlation ID and never
    // reflect raw query strings in 404 messages.
    const missingRoute = await request(server, 'GET', '/api/does-not-exist?token=synthetic-secret');
    assert(
      missingRoute.status === 404 &&
        missingRoute.data.requestId === missingRoute.headers['x-request-id'] &&
        !JSON.stringify(missingRoute.data).includes('synthetic-secret'),
      '404 errors include a matching requestId and do not reflect query strings',
      { status: missingRoute.status, body: missingRoute.data }
    );

    // Stock Availability dropdown verification: all five options and their
    // combinations with category, search, brand, price, specification, sort and
    // pagination. Fixtures are synthetic and live only in this isolated test DB.
    const stockFixtures = [
      {
        sku: `STOCK-IN-1-${suffix}`,
        name: `Alpha In Stock Item ${suffix}`,
        brand: 'StockTest Brand A',
        pricePaise: 12000,
        stockStatus: 'in_stock',
        specifications: { Material: 'Cotton' },
      },
      {
        sku: `STOCK-IN-2-${suffix}`,
        name: `Beta In Stock Item ${suffix}`,
        brand: 'StockTest Brand B',
        pricePaise: 35000,
        stockStatus: 'in_stock',
        specifications: { Material: 'Paper' },
      },
      {
        sku: `STOCK-LOW-1-${suffix}`,
        name: `Gamma Low Stock Item ${suffix}`,
        brand: 'StockTest Brand A',
        pricePaise: 20000,
        stockStatus: 'low_stock',
        specifications: { Material: 'Cotton' },
      },
      {
        sku: `STOCK-MTO-1-${suffix}`,
        name: `Delta Made To Order Item ${suffix}`,
        brand: 'StockTest Brand B',
        pricePaise: 45000,
        stockStatus: 'made_to_order',
        specifications: { Material: 'Polymer' },
      },
      {
        sku: `STOCK-OUT-1-${suffix}`,
        name: `Epsilon Out Of Stock Item ${suffix}`,
        brand: 'StockTest Brand A',
        pricePaise: 50000,
        stockStatus: 'out_of_stock',
        specifications: { Material: 'Cotton' },
      },
      {
        sku: `STOCK-UNV-1-${suffix}`,
        name: `Zeta Unverified Item ${suffix}`,
        brand: 'StockTest Brand A',
        pricePaise: 7500,
        stockStatus: 'unverified',
        specifications: { Material: 'Cotton' },
      },
    ] as const;
    for (const fixture of stockFixtures) {
      await Product.create({
        name: fixture.name,
        slug: fixture.sku.toLowerCase(),
        category: category._id,
        brand: fixture.brand,
        sku: fixture.sku,
        description: 'Synthetic stock availability filter fixture.',
        shortDescription: 'Synthetic stock availability filter fixture.',
        images: [],
        pricePaise: fixture.pricePaise,
        currency: 'INR',
        packQuantity: 'Test pack',
        minOrderQuantity: 1,
        stockStatus: fixture.stockStatus,
        specifications: { ...fixture.specifications },
      });
    }
    const fixtureSkus = (data: any): string[] =>
      (data.products || [])
        .map((product: any) => product.sku as string)
        .filter((sku: string) => sku.startsWith(`STOCK-`))
        .sort();

    assert(
      JSON.stringify((Product.schema.path('stockStatus') as any).options.enum) ===
        JSON.stringify(['in_stock', 'low_stock', 'made_to_order', 'out_of_stock', 'unverified']),
      'Product stockStatus enum supports all five dropdown values plus out_of_stock'
    );

    const expectedStockOptionResults: Array<[string, string[]]> = [
      ['', stockFixtures.map((fixture) => fixture.sku).sort()],
      ['in_stock', [`STOCK-IN-1-${suffix}`, `STOCK-IN-2-${suffix}`]],
      ['low_stock', [`STOCK-LOW-1-${suffix}`]],
      ['made_to_order', [`STOCK-MTO-1-${suffix}`]],
      ['unverified', [`STOCK-UNV-1-${suffix}`]],
    ];
    const activeServer = server;
    assert(!!activeServer, 'API test server is listening before stock availability checks');
    const stockOptionResults = await Promise.all(
      expectedStockOptionResults.map(([option]) =>
        request(
          activeServer,
          'GET',
          `/api/products?category=${category.slug}&stockStatus=${option}&sortBy=featured&page=1&limit=9`
        )
      )
    );
    const stockOptionSummary = expectedStockOptionResults.map(([option], index) => ({
      option: option || 'all',
      status: stockOptionResults[index].status,
      fixtureSkus: fixtureSkus(stockOptionResults[index].data),
      expected: expectedStockOptionResults[index][1],
    }));
    assert(
      stockOptionResults.every((res, index) => {
        const expected = expectedStockOptionResults[index][1];
        const returned = res.data.products || [];
        return (
          res.status === 200 &&
          JSON.stringify(fixtureSkus(res.data)) === JSON.stringify(expected) &&
          returned.every((product: any) => !product.sku.startsWith('STOCK-') || product.stockStatus === (expectedStockOptionResults[index][0] || product.stockStatus))
        );
      }),
      'All five Stock Availability dropdown options return exactly the matching stockStatus products within the category',
      stockOptionSummary
    );

    const stockSearch = await request(
      server,
      'GET',
      `/api/products?category=${category.slug}&stockStatus=in_stock&search=${encodeURIComponent('In Stock Item')}&sortBy=name-asc`
    );
    assert(
      stockSearch.status === 200 &&
        JSON.stringify(fixtureSkus(stockSearch.data)) ===
          JSON.stringify([`STOCK-IN-1-${suffix}`, `STOCK-IN-2-${suffix}`]),
      'Stock filter combines with category and keyword search',
      fixtureSkus(stockSearch.data)
    );

    const stockPage1 = await request(
      server,
      'GET',
      '/api/products?stockStatus=in_stock&sortBy=price-asc&page=1&limit=1'
    );
    const stockPage2 = await request(
      server,
      'GET',
      '/api/products?stockStatus=in_stock&sortBy=price-asc&page=2&limit=1'
    );
    const stockPriceDesc = await request(
      server,
      'GET',
      '/api/products?stockStatus=in_stock&sortBy=price-desc&limit=2'
    );
    assert(
      stockPage1.status === 200 &&
        stockPage1.data.total === 2 &&
        stockPage1.data.totalPages === 2 &&
        fixtureSkus(stockPage1.data)[0] === `STOCK-IN-1-${suffix}` &&
        stockPage2.status === 200 &&
        fixtureSkus(stockPage2.data)[0] === `STOCK-IN-2-${suffix}` &&
        fixtureSkus(stockPriceDesc.data).sort()[1] === `STOCK-IN-2-${suffix}` &&
        (stockPriceDesc.data.products || []).find((p: any) => p.sku === `STOCK-IN-2-${suffix}`)
          .pricePaise === 35000,
      'Stock filter preserves price sorting and pagination metadata',
      {
        page1: fixtureSkus(stockPage1.data),
        page2: fixtureSkus(stockPage2.data),
        desc: fixtureSkus(stockPriceDesc.data),
      }
    );

    const stockLowCombined = await request(
      server,
      'GET',
      `/api/products?category=${category.slug}&stockStatus=low_stock&search=${encodeURIComponent('Low Stock')}&sortBy=name-asc`
    );
    assert(
      stockLowCombined.status === 200 &&
        JSON.stringify(fixtureSkus(stockLowCombined.data)) === JSON.stringify([`STOCK-LOW-1-${suffix}`]),
      'Low Stock option combines with category, search and alphabetical sorting',
      fixtureSkus(stockLowCombined.data)
    );

    const stockMadeToOrderCombined = await request(
      server,
      'GET',
      '/api/products?stockStatus=made_to_order&brand=StockTest%20Brand%20B&minPrice=400&maxPrice=500'
    );
    assert(
      stockMadeToOrderCombined.status === 200 &&
        JSON.stringify(fixtureSkus(stockMadeToOrderCombined.data)) ===
          JSON.stringify([`STOCK-MTO-1-${suffix}`]),
      'Made to Order option combines with brand and INR price range filters',
      fixtureSkus(stockMadeToOrderCombined.data)
    );

    const stockUnverifiedCombined = await request(
      server,
      'GET',
      '/api/products?stockStatus=unverified&specificationKey=Material&specificationValue=Cotton'
    );
    assert(
      stockUnverifiedCombined.status === 200 &&
        JSON.stringify(fixtureSkus(stockUnverifiedCombined.data)) ===
          JSON.stringify([`STOCK-UNV-1-${suffix}`]),
      'Availability Unverified option combines with product specification filtering',
      fixtureSkus(stockUnverifiedCombined.data)
    );

    const stockMultiStatus = await request(
      server,
      'GET',
      `/api/products?category=${category.slug}&stockStatus=in_stock,low_stock`
    );
    assert(
      stockMultiStatus.status === 200 &&
        JSON.stringify(fixtureSkus(stockMultiStatus.data)) ===
          JSON.stringify(
            [
              `STOCK-IN-1-${suffix}`,
              `STOCK-IN-2-${suffix}`,
              `STOCK-LOW-1-${suffix}`,
            ].sort()
          ),
      'Comma-separated stock statuses return the union of selected availability values',
      fixtureSkus(stockMultiStatus.data)
    );

    const stockNoMatch = await request(
      server,
      'GET',
      `/api/products?category=${category.slug}&stockStatus=made_to_order&search=no-such-product-${suffix}`
    );
    assert(
      stockNoMatch.status === 200 &&
        Array.isArray(stockNoMatch.data.products) &&
        stockNoMatch.data.products.length === 0 &&
        stockNoMatch.data.total === 0 &&
        stockNoMatch.data.totalPages === 0,
      'Zero-match stock filter returns a valid empty result set for the UI empty state',
      stockNoMatch.data
    );
  } catch (error) {
    console.error('[Test] Execution failed:', error);
    failed += 1;
  } finally {
    ENV.NODE_ENV = originalNodeEnv;
    if (errorTestServer) {
      await new Promise<void>((resolve) => errorTestServer?.close(() => resolve()));
    }
    if (server) {
      await new Promise<void>((resolve) => server?.close(() => resolve()));
    }
    if (ENV.NODE_ENV === 'test') {
      await rm(getProductImageDirectory(), { recursive: true, force: true });
    }
    await Promise.all([
      User.deleteMany({ email: { $in: [customerEmail, secondCustomerEmail, adminEmail] } }),
      EmailActionToken.deleteMany({ userId: { $in: testUserIds } }),
      Enquiry.deleteMany({ email: { $in: [customerEmail, `guest-${suffix}@example.test`, `invalid-enquiry-${suffix}@example.test`] } }),
      categoryId ? Product.deleteMany({ category: categoryId }) : Promise.resolve(),
      categoryId ? Category.deleteOne({ _id: categoryId }) : Promise.resolve(),
      Category.deleteMany({ _id: { $in: testCategoryIds } }),
      createdFeedbackId ? Feedback.deleteOne({ _id: createdFeedbackId }) : Promise.resolve(),
    ]);
    await mongoose.disconnect();
    console.log('\n==============================================');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('==============================================');
    process.exitCode = failed > 0 ? 1 : 0;
  }
}

void runTests();
