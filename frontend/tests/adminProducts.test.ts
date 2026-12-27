import assert from 'node:assert/strict';
import test from 'node:test';
import { buildAdminProductPayload, PRODUCT_CSV_TEMPLATE } from '../lib/adminProducts';
import { resolveApiAssetUrl } from '../lib/api';

test('admin product payload preserves vendor facts and normalizes optional fields', () => {
  const payload = buildAdminProductPayload({
    name: '  Cash Bag  ',
    brand: '  Vendor Brand ',
    sku: 'sku-01',
    vendorReference: '  VENDOR-REF-9 ',
    category: 'category-id',
    shortDescription: '  Security bag ',
    description: '  Vendor supplied product description. ',
    price: 12.5,
    packQuantity: 'Pack of 10',
    minOrderQuantity: 2,
    stockStatus: 'unverified',
    status: 'draft',
    isFeatured: false,
    images: [' /uploads/products/abc.png ', '', 'https://example.test/item.jpg'],
    specifications: [
      { key: ' Material ', value: '  Canvas ' },
      { key: ' ', value: 'ignored' },
    ],
  });

  assert.equal(payload.name, 'Cash Bag');
  assert.equal(payload.sku, 'SKU-01');
  assert.equal(payload.vendorReference, 'VENDOR-REF-9');
  assert.equal(payload.category, 'category-id');
  assert.equal(payload.status, 'draft');
  assert.deepEqual(payload.images, [
    '/uploads/products/abc.png',
    'https://example.test/item.jpg',
  ]);
  assert.deepEqual(payload.specifications, { Material: 'Canvas' });
});

test('CSV template exposes import columns without shipping sample product data', () => {
  assert.match(PRODUCT_CSV_TEMPLATE, /^name,category,brand,sku,/);
  assert.match(PRODUCT_CSV_TEMPLATE, /vendorReference/);
  assert.equal(PRODUCT_CSV_TEMPLATE.split('\r\n').length, 2);
});

test('locally uploaded images resolve to the API host and unsafe schemes are hidden', () => {
  assert.equal(
    resolveApiAssetUrl(
      '/uploads/products/550e8400-e29b-41d4-a716-446655440000.webp',
      'https://api.example.test/api'
    ),
    'https://api.example.test/uploads/products/550e8400-e29b-41d4-a716-446655440000.webp'
  );
  assert.equal(resolveApiAssetUrl('https://cdn.example.test/product.jpg'), 'https://cdn.example.test/product.jpg');
  assert.equal(resolveApiAssetUrl('javascript:alert(1)'), '');
});
