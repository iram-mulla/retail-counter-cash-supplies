import http from 'http';
import mongoose from 'mongoose';
import { randomBytes } from 'crypto';
import { Category } from '../models/Category';
import { Enquiry } from '../models/Enquiry';
import { Product } from '../models/Product';
import { User } from '../models/User';
import { ENV } from '../config/env';
import { assertDemoSeedEnvironment } from './seed';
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
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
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
    if (body !== undefined) req.write(JSON.stringify(body));
    req.end();
  });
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
  const suffix = Date.now().toString();
  const customerEmail = `customer-${suffix}@example.test`;
  const secondCustomerEmail = `customer2-${suffix}@example.test`;
  const adminEmail = `admin-${suffix}@example.test`;
  const adminPassword = `TestAdmin-${suffix}!`;
  let server: http.Server | undefined;
  let categoryId: mongoose.Types.ObjectId | undefined;
  let testProductId: mongoose.Types.ObjectId | undefined;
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

    await connectDB();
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
    const migratedLegacyProduct = await Product.collection.findOne({ sku: legacySku });
    assert(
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
      health.status === 200 && health.data.status === 'ok' && health.data.database === 'connected',
      'Health endpoint confirms API and database readiness'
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
    assert(
      registrationResponse.status === 201 && registrationResponse.data.user.role === 'customer',
      'Registration creates a customer account',
      registrationResponse.data
    );
    const customerToken = registrationResponse.data.token;

    const storedCustomer = await User.findOne({ email: customerEmail }).select('+password');
    assert(
      !!storedCustomer?.password &&
        storedCustomer.password !== registration.password &&
        (await storedCustomer.comparePassword(registration.password)),
      'Registration stores a bcrypt hash and returns the registered customer profile'
    );
    assert(
      registrationResponse.data.user.country === 'India' &&
        registrationResponse.data.user.postalCode === '411001',
      'Customer profile includes Indian business location fields',
      registrationResponse.data.user
    );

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
      category: category._id.toString(),
      description: 'Temporary admin-created product for API verification.',
      shortDescription: 'Temporary API test product.',
      price: 99.95,
      currency: 'INR',
      packQuantity: 'Test pack',
      stockStatus: 'unverified',
      dataOrigin: 'demo',
      specifications: { 'Supplier data status': 'Not verified' },
    });
    assert(
      createProduct.status === 201 &&
        createProduct.data.product.price === 99.95 &&
        createProduct.data.product.pricePaise === 9995 &&
        createProduct.data.product.dataOrigin === 'vendor' &&
        createProduct.data.product.stockStatus === 'unverified',
      'Admin product creation stores INR accurately and assigns a server-controlled vendor source',
      createProduct.data
    );
    const createdProductId = createProduct.data.product._id;

    const updateProduct = await request(server, 'PUT', `/api/products/${createdProductId}`, adminHeaders, {
      price: 11.5,
      stockStatus: 'low_stock',
      dataOrigin: 'demo',
    });
    assert(
      updateProduct.status === 200 &&
        updateProduct.data.product.price === 11.5 &&
        updateProduct.data.product.pricePaise === 1150 &&
        updateProduct.data.product.dataOrigin === 'vendor',
      'Product update preserves paise accuracy and ignores client source changes',
      updateProduct.data
    );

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
  } catch (error) {
    console.error('[Test] Execution failed:', error);
    failed += 1;
  } finally {
    if (server) {
      await new Promise<void>((resolve) => server?.close(() => resolve()));
    }
    await Promise.all([
      User.deleteMany({ email: { $in: [customerEmail, secondCustomerEmail, adminEmail] } }),
      Enquiry.deleteMany({ email: { $in: [customerEmail, `guest-${suffix}@example.test`, `invalid-enquiry-${suffix}@example.test`] } }),
      categoryId ? Product.deleteMany({ category: categoryId }) : Promise.resolve(),
      categoryId ? Category.deleteOne({ _id: categoryId }) : Promise.resolve(),
    ]);
    await mongoose.disconnect();
    console.log('\n==============================================');
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log('==============================================');
    process.exitCode = failed > 0 ? 1 : 0;
  }
}

void runTests();
