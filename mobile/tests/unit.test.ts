import assert from 'node:assert/strict';
import Module from 'node:module';
import type { Product } from '../types';

// Must be set before the env module is first imported so APP_ENV resolves a
// valid public HTTPS API URL during the API client tests.
process.env.EXPO_PUBLIC_API_URL = 'https://example-api.onrender.com/api';

// Mock native Expo modules for Node unit testing
const originalLoad = (Module as any)._load;
let mockToken: string | null = 'test-jwt-token';

(Module as any)._load = function patchedLoad(request: string, parent: unknown, isMain: boolean) {
  if (request === 'expo-constants') {
    return { default: { expoConfig: { name: 'Retail Cash Supplies', version: '1.0.0' } } };
  }
  if (request === 'expo-secure-store') {
    return {
      getItemAsync: async () => mockToken,
      setItemAsync: async (_k: string, v: string) => {
        mockToken = v;
      },
      deleteItemAsync: async () => {
        mockToken = null;
      },
    };
  }
  return originalLoad.apply(this, [request, parent, isMain]);
};

let passed = 0;
let failed = 0;

function test(name: string, fn: () => void | Promise<void>): Promise<void> {
  return Promise.resolve()
    .then(fn)
    .then(() => {
      console.log(` [PASS] ${name}`);
      passed += 1;
    })
    .catch((err) => {
      console.error(` [FAIL] ${name}`, err);
      failed += 1;
    });
}

async function run() {
  console.log('--- RUNNING MOBILE UNIT TESTS ---');

  const { validateProductionApiUrl } = await import('../config/env');
  const { formatBusinessAddress, formatINR, formatPhone } = await import('../utils/formatters');
  const {
    isValidEmail,
    isValidGSTIN,
    isValidIndianPinCode,
    isValidIndianState,
    isValidPhone,
  } = await import('../utils/validators');
  const { buildComparisonSpecRows, hasFieldDifference } = await import('../utils/compare');

  await test('Production URL validator rejects localhost, LAN IPs, HTTP, and placeholders', () => {
    assert.equal(validateProductionApiUrl('', false).valid, false);
    assert.equal(validateProductionApiUrl('https://<service>.onrender.com/api', false).valid, false);
    assert.equal(validateProductionApiUrl('http://retail-api.onrender.com/api', false).valid, false);
    assert.equal(validateProductionApiUrl('https://localhost:5000/api', false).valid, false);
    assert.equal(validateProductionApiUrl('https://127.0.0.1:5000/api', false).valid, false);
    assert.equal(validateProductionApiUrl('https://10.0.2.2:5000/api', false).valid, false);
    assert.equal(validateProductionApiUrl('https://10.11.2.111:5000/api', false).valid, false);
    assert.equal(validateProductionApiUrl('https://192.168.1.50:5000/api', false).valid, false);

    const ok = validateProductionApiUrl('https://retail-cash-api.onrender.com/api', false);
    assert.equal(ok.valid, true);
    assert.equal(ok.url, 'https://retail-cash-api.onrender.com/api');
  });

  await test('India market validators match backend contract', () => {
    assert.equal(isValidEmail('buyer@company.in'), true);
    assert.equal(isValidEmail('bad-email'), false);

    assert.equal(isValidPhone('+91 98765 43210'), true);
    assert.equal(isValidPhone('9876543210'), true);
    assert.equal(isValidPhone('12345'), false);

    assert.equal(isValidIndianPinCode('411001'), true);
    assert.equal(isValidIndianPinCode('011001'), false);
    assert.equal(isValidIndianPinCode('4110'), false);

    assert.equal(isValidGSTIN('27AABCU9603R1ZM'), true);
    assert.equal(isValidGSTIN('INVALID'), false);

    assert.equal(isValidIndianState('Maharashtra'), true);
    assert.equal(isValidIndianState('Maharastra'), false);
  });

  await test('INR and address formatters work with en-IN conventions', () => {
    assert.equal(formatINR(null), 'Price on request');
    assert.equal(formatINR(undefined), 'Price on request');
    assert.match(formatINR(1499), /₹/);
    assert.match(formatINR(125000), /1,25,000/);
    assert.equal(formatPhone('9876543210'), '+91 98765 43210');
    assert.equal(
      formatBusinessAddress({ city: 'Pune', state: 'Maharashtra', postalCode: '411001' }),
      'Pune, Maharashtra, 411001'
    );
  });

  await test('Comparison builder handles heterogeneous specifications and flags differences', () => {
    const p1: Product = {
      _id: '1',
      name: 'Pen A',
      slug: 'pen-a',
      category: 'cat1',
      brand: 'BrandA',
      sku: 'SKU-1',
      dataOrigin: 'vendor',
      description: 'desc',
      shortDescription: 'short',
      images: [],
      price: 100,
      currency: 'INR',
      packQuantity: 'Pack of 10',
      minOrderQuantity: 1,
      stockStatus: 'in_stock',
      specifications: { 'Detection technology': 'Iodine ink', Dimensions: '140mm' },
      isFeatured: false,
    };
    const p2: Product = {
      ...p1,
      _id: '2',
      name: 'Bag B',
      slug: 'bag-b',
      specifications: { 'Detection technology': 'UV', Material: 'LDPE' },
    };

    const rows = buildComparisonSpecRows([p1, p2]);
    assert.equal(rows.length, 3);
    assert.equal(rows[0].key, 'Detection technology');
    assert.equal(rows[0].hasDifference, true);
    assert.deepEqual(rows[1].values, ['140mm', null]);
    assert.equal(rows[1].hasDifference, true);
    assert.equal(hasFieldDifference([100, 100]), false);
    assert.equal(hasFieldDifference([100, 200]), true);
  });

  await test('API client handles HTTPS enforcement, GET retries, and never retries POST', async () => {
    process.env.EXPO_PUBLIC_API_URL = 'https://example-api.onrender.com/api';
    const { apiRequest, ApiError } = await import('../services/api/client');

    let getCalls = 0;
    (globalThis as any).fetch = async () => {
      getCalls += 1;
      if (getCalls === 1) {
        return new Response(JSON.stringify({ message: 'Bad Gateway' }), { status: 502 });
      }
      return new Response(JSON.stringify({ success: true, categories: [] }), { status: 200 });
    };

    const res = await apiRequest<{ success: boolean }>('/categories');
    assert.equal(res.success, true);
    assert.equal(getCalls, 2);

    let postCalls = 0;
    (globalThis as any).fetch = async () => {
      postCalls += 1;
      return new Response(JSON.stringify({ message: 'Server unavailable' }), { status: 503 });
    };

    await assert.rejects(
      () => apiRequest('/enquiries', { method: 'POST', body: '{}' }),
      (err: unknown) => err instanceof ApiError && err.status === 503
    );
    assert.equal(postCalls, 1, 'POST mutations must never be auto-retried');
  });

  console.log(`\nMOBILE UNIT TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
  if (failed > 0) process.exitCode = 1;
}

void run();
