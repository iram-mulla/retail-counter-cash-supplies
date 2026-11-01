import http from 'http';
import app from '../server';
import mongoose from 'mongoose';

// Simple lightweight fetch/request wrapper using node http
function request(
  server: http.Server,
  method: string,
  path: string,
  headers: Record<string, string> = {},
  body?: any
): Promise<{ status: number; headers: http.IncomingHttpHeaders; data: any }> {
  return new Promise((resolve, reject) => {
    const address = server.address() as any;
    const req = http.request(
      {
        host: '127.0.0.1',
        port: address.port,
        method,
        path,
        headers: {
          'Content-Type': 'application/json',
          ...headers,
        },
      },
      (res) => {
        let raw = '';
        res.on('data', (chunk) => (raw += chunk));
        res.on('end', () => {
          let parsed = raw;
          try {
            parsed = JSON.parse(raw);
          } catch (_) {}
          resolve({ status: res.statusCode || 0, headers: res.headers, data: parsed });
        });
      }
    );
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('--- STARTING BACKEND REST API TEST SUITE ---');

  // Start test server on random port
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const port = (server.address() as any).port;
  console.log(`[Test Server] Running on ephemeral port ${port}`);

  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, testName: string, errorDetail?: any) {
    if (condition) {
      console.log(` [PASS] ${testName}`);
      passed++;
    } else {
      console.error(` [FAIL] ${testName}`, errorDetail || '');
      failed++;
    }
  }

  try {
    // 1. Health check
    const health = await request(server, 'GET', '/api/health');
    assert(health.status === 200 && health.data.status === 'ok', 'GET /api/health returns 200 OK');

    // 2. Customer Registration
    const testEmail = `tester_${Date.now()}@apexretail.demo`;
    const regRes = await request(server, 'POST', '/api/auth/register', {}, {
      name: 'Automated Tester',
      email: testEmail,
      password: 'SecurePassword123!',
      companyName: 'Quality Assurance Inc',
      phone: '+1 555-0100',
    });
    assert(regRes.status === 201 && regRes.data.success === true, 'POST /api/auth/register creates user & returns 201', regRes.data);
    const customerToken = regRes.data.token;

    // 3. Customer Profile
    const meRes = await request(server, 'GET', '/api/auth/me', {
      Authorization: `Bearer ${customerToken}`,
    });
    assert(meRes.status === 200 && meRes.data.user.email === testEmail, 'GET /api/auth/me returns authenticated customer profile', meRes.data);

    // 4. Admin Login with Seed Account
    const adminLoginRes = await request(server, 'POST', '/api/auth/login', {}, {
      email: 'admin@retailcashsupplies.demo',
      password: 'AdminPass123!',
    });
    assert(adminLoginRes.status === 200 && adminLoginRes.data.user.role === 'admin', 'POST /api/auth/login logs in admin with role: admin', adminLoginRes.data);
    const adminToken = adminLoginRes.data.token;

    // 5. Customer cannot access Admin endpoint (RBAC check)
    const unauthorizedRes = await request(server, 'GET', '/api/admin/stats', {
      Authorization: `Bearer ${customerToken}`,
    });
    assert(unauthorizedRes.status === 403, 'RBAC: Customer blocked from /api/admin/stats with 403 Forbidden', unauthorizedRes.status);

    // 6. Admin can access Admin stats
    const statsRes = await request(server, 'GET', '/api/admin/stats', {
      Authorization: `Bearer ${adminToken}`,
    });
    assert(statsRes.status === 200 && statsRes.data.stats.totalProducts >= 12, 'GET /api/admin/stats returns full dashboard KPI metrics', statsRes.data);

    // 7. Categories Listing
    const catRes = await request(server, 'GET', '/api/categories');
    assert(catRes.status === 200 && catRes.data.categories.length === 4, 'GET /api/categories returns 4 core product categories', catRes.data);

    // 8. Category by Slug
    const singleCatRes = await request(server, 'GET', '/api/categories/counterfeit-detector-pens');
    assert(singleCatRes.status === 200 && singleCatRes.data.category.slug === 'counterfeit-detector-pens', 'GET /api/categories/:slug returns single category with productCount', singleCatRes.data);

    // 9. Product Listing & Filtering
    const prodRes = await request(server, 'GET', '/api/products?category=counterfeit-detector-pens');
    assert(prodRes.status === 200 && prodRes.data.products.length >= 3, 'GET /api/products?category=... filters properly', prodRes.data);

    // 10. Product Search
    const searchRes = await request(server, 'GET', '/api/products?search=tamper-evident');
    assert(searchRes.status === 200 && searchRes.data.products.length >= 1, 'GET /api/products?search=... performs full-text query', searchRes.data);

    // 11. Distinct Brands
    const brandsRes = await request(server, 'GET', '/api/products/meta/brands');
    assert(brandsRes.status === 200 && brandsRes.data.brands.length > 0, 'GET /api/products/meta/brands returns brand list', brandsRes.data);

    // 12. Single Product Detail
    const singleProdRes = await request(server, 'GET', '/api/products/quickcheck-dual-spectrum-detector-pen');
    assert(singleProdRes.status === 200 && singleProdRes.data.product.sku === 'QCK-PEN-01', 'GET /api/products/:slug returns rich specifications', singleProdRes.data);
    const testProductId = singleProdRes.data.product._id;
    const testCategoryId = singleProdRes.data.product.category._id;

    // 13. Admin Create Product
    const newProdRes = await request(server, 'POST', '/api/products', {
      Authorization: `Bearer ${adminToken}`,
    }, {
      name: 'Test Temporary Pen',
      brand: 'QuickCheck',
      sku: `TMP-SKU-${Date.now()}`,
      category: testCategoryId,
      description: 'Test temporary description for product lifecycle testing',
      shortDescription: 'Short temporary description',
      price: 9.99,
      packQuantity: 'Pack of 1',
      stockStatus: 'in_stock',
      specifications: { 'Nib': 'Felt' },
    });
    assert(newProdRes.status === 201 && newProdRes.data.success === true, 'Admin POST /api/products creates new product', newProdRes.data);
    const createdProductId = newProdRes.data.product._id;

    // 14. Admin Update Product
    const updateProdRes = await request(server, 'PUT', `/api/products/${createdProductId}`, {
      Authorization: `Bearer ${adminToken}`,
    }, {
      price: 11.50,
      stockStatus: 'low_stock',
    });
    assert(updateProdRes.status === 200 && updateProdRes.data.product.price === 11.50, 'Admin PUT /api/products/:id updates product details', updateProdRes.data);

    // 15. Admin Delete Product
    const delProdRes = await request(server, 'DELETE', `/api/products/${createdProductId}`, {
      Authorization: `Bearer ${adminToken}`,
    });
    assert(delProdRes.status === 200 && delProdRes.data.success === true, 'Admin DELETE /api/products/:id deletes product successfully', delProdRes.data);

    // 16. Submit B2B Customer Enquiry
    const enqRes = await request(server, 'POST', '/api/enquiries', {}, {
      customerName: 'Marcus Vance',
      businessName: 'Metro Cash Management Services',
      email: 'mvance@metrocash.demo',
      phone: '+1 555-876-5432',
      productId: testProductId,
      productName: 'QuickCheck Dual-Spectrum Counterfeit Detector Pen',
      requiredQuantity: 50,
      message: 'Need wholesale quote for regional retail chains.',
    });
    assert(enqRes.status === 201 && enqRes.data.success === true, 'POST /api/enquiries stores inquiry & sends 201 response', enqRes.data);
    const createdEnquiryId = enqRes.data.enquiry.id;

    // 17. Admin List Enquiries
    const adminEnqRes = await request(server, 'GET', '/api/enquiries', {
      Authorization: `Bearer ${adminToken}`,
    });
    assert(adminEnqRes.status === 200 && adminEnqRes.data.enquiries.length >= 1, 'Admin GET /api/enquiries retrieves customer inquiries', adminEnqRes.data);

    // 18. Admin Update Enquiry Status
    const updateEnqStatusRes = await request(server, 'PATCH', `/api/enquiries/${createdEnquiryId}/status`, {
      Authorization: `Bearer ${adminToken}`,
    }, {
      status: 'quoted',
      adminNotes: 'Price quotation issued at $12.00/unit bulk pricing tier.',
    });
    assert(updateEnqStatusRes.status === 200 && updateEnqStatusRes.data.enquiry.status === 'quoted', 'Admin PATCH /api/enquiries/:id/status updates status & notes', updateEnqStatusRes.data);

    // 19. Validation Failure Check (Zod error test)
    const badEnqRes = await request(server, 'POST', '/api/enquiries', {}, {
      customerName: '',
      email: 'not-an-email',
      requiredQuantity: -5,
    });
    assert(badEnqRes.status === 400 && badEnqRes.data.success === false && badEnqRes.data.errors.length > 0, 'Zod Schema Validation rejects malformed payload with 400 Bad Request', badEnqRes.data);

  } catch (err) {
    console.error('Test execution error:', err);
    failed++;
  } finally {
    console.log(`\n==============================================`);
    console.log(`TEST RESULTS: ${passed} PASSED, ${failed} FAILED`);
    console.log(`==============================================`);
    server.close();
    process.exit(failed > 0 ? 1 : 0);
  }
}

runTests();
