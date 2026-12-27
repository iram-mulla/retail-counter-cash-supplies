import test from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORY_STOCK_OPTIONS,
  buildCategoryProductQuery,
  getStockEmptyStateHint,
} from '../lib/categoryStockFilter';

test('stock dropdown exposes exactly the five supported availability options', () => {
  assert.deepEqual(
    CATEGORY_STOCK_OPTIONS.map((option) => [option.value, option.label]),
    [
      ['', 'All Stock Levels'],
      ['in_stock', 'In Stock Only'],
      ['low_stock', 'Low Stock'],
      ['made_to_order', 'Made to Order'],
      ['unverified', 'Availability Unverified'],
    ]
  );
});

test('each of the five stock options builds the expected category API query', () => {
  for (const option of CATEGORY_STOCK_OPTIONS) {
    const params = buildCategoryProductQuery({
      slug: 'money-counting-bands',
      stockStatus: option.value,
      sortBy: 'featured',
      page: 1,
      limit: 9,
    });
    assert.equal(params.get('category'), 'money-counting-bands');
    assert.equal(params.get('stockStatus'), option.value || null);
    assert.equal(params.get('sortBy'), 'featured');
    assert.equal(params.get('page'), '1');
    assert.equal(params.get('limit'), '9');
    assert.equal(params.toString().includes('stockStatus'), Boolean(option.value));
  }
});

test('stock filter preserves category, search, brand, price, specification, sort and pagination combinations', () => {
  const params = buildCategoryProductQuery({
    slug: 'money-counting-bands',
    stockStatus: 'in_stock',
    searchQuery: 'Currency Bands',
    selectedBrands: ['RCS Demo Range', 'Verified Vendor'],
    minPrice: '100',
    maxPrice: '500',
    specificationKey: 'Material',
    specificationValue: 'elastomer',
    sortBy: 'price-asc',
    page: 2,
    limit: 9,
  });

  assert.deepEqual(Object.fromEntries(params.entries()), {
    category: 'money-counting-bands',
    search: 'Currency Bands',
    brand: 'RCS Demo Range,Verified Vendor',
    stockStatus: 'in_stock',
    minPrice: '100',
    maxPrice: '500',
    specificationKey: 'Material',
    specificationValue: 'elastomer',
    sortBy: 'price-asc',
    page: '2',
    limit: '9',
  });

  const lowStock = buildCategoryProductQuery({
    slug: 'money-counting-bands',
    stockStatus: 'low_stock',
    sortBy: 'name-asc',
    page: 1,
  });
  assert.equal(lowStock.get('stockStatus'), 'low_stock');
  assert.equal(lowStock.get('sortBy'), 'name-asc');
  assert.equal(lowStock.get('page'), '1');

  const madeToOrder = buildCategoryProductQuery({
    slug: 'money-counting-bands',
    stockStatus: 'made_to_order',
    sortBy: 'price-desc',
    page: 3,
  });
  assert.equal(madeToOrder.get('stockStatus'), 'made_to_order');
  assert.equal(madeToOrder.get('sortBy'), 'price-desc');
  assert.equal(madeToOrder.get('page'), '3');

  const unverified = buildCategoryProductQuery({
    slug: 'money-counting-bands',
    stockStatus: 'unverified',
  });
  assert.equal(unverified.get('stockStatus'), 'unverified');
  assert.equal(unverified.toString(), 'category=money-counting-bands&stockStatus=unverified&page=1&limit=9');
});

test('zero-result stock filters show a clear, non-fabricated explanation', () => {
  assert.equal(getStockEmptyStateHint(''), '');
  for (const status of ['in_stock', 'low_stock', 'made_to_order', 'unverified']) {
    const hint = getStockEmptyStateHint(status);
    assert.ok(hint.includes('illustrative mock data'));
    assert.ok(hint.includes('supplier-confirmed'));
    assert.ok(hint.includes('All Stock Levels'));
  }
  assert.equal(getStockEmptyStateHint('unknown'), '');
});
