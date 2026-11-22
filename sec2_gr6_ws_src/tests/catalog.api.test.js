const assert = require('node:assert/strict');
const test = require('node:test');
const session = require('express-session');
const { createApp } = require('../src/app');

function createCatalogPool() {
  const calls = [];
  return {
    calls,
    async query() {
      return [[{ 1: 1 }], []];
    },
    async execute(sql, values = []) {
      calls.push({ sql, values });
      if (sql.includes('COUNT(*) AS total')) return [[{ total: 2 }], []];
      if (sql.includes('FROM Product p')) {
        return [[{
          Product_ID: 4,
          Product_Code: 'PE-G-E2-PL',
          Product_name: 'Pearl Earrings',
          Category_ID: 1,
          Category_Name: 'Earrings',
          Material: 'Gold, Pearl',
          Size_Value: null,
          Weight: '15.90',
          Price: '8079.00',
          Dimension: '33mm',
          Description: 'Pearl statement earrings',
          Product_Image: '/assets/product-placeholder.svg',
          Additional_Image: '/assets/product-placeholder.svg'
        }], []];
      }
      if (sql.includes('FROM Category c')) {
        return [[{ Category_ID: 1, Category_Name: 'Earrings', Product_Count: 2 }], []];
      }
      throw new Error(`Unexpected SQL in test: ${sql}`);
    }
  };
}

async function createServer(t, pool) {
  const app = createApp({
    pool,
    sessionStore: new session.MemoryStore(),
    config: {
      environment: 'test',
      session: {
        cookieName: 'chinprod.test.sid',
        secret: 'test-session-secret-with-at-least-32-characters',
        maxAgeMs: 60_000
      },
      auth: { defaultAdminAccountId: 7 }
    }
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  return `http://127.0.0.1:${server.address().port}`;
}

test('catalog API filters with prepared values and returns pagination and products', async (t) => {
  const pool = createCatalogPool();
  const baseUrl = await createServer(t, pool);
  const response = await fetch(
    `${baseUrl}/api/products?search=pearl&category=Earrings&minPrice=100&maxPrice=9000&page=2&limit=1&sort=price-low`
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.data.products[0].id, 4);
  assert.equal(body.data.products[0].price, 8079);
  assert.deepEqual(body.data.pagination, { page: 2, limit: 1, total: 2, pages: 2 });
  const productQuery = pool.calls.find((call) => call.sql.includes('FROM Product p') && call.sql.includes('ORDER BY'));
  assert.ok(productQuery.sql.includes('p.Product_name LIKE ?'));
  assert.deepEqual(productQuery.values.slice(0, 6), [
    '%pearl%', '%pearl%', '%pearl%', 'Earrings', 100, 9000
  ]);
  assert.ok(productQuery.sql.includes('LIMIT ? OFFSET ?'));
  assert.deepEqual(productQuery.values.slice(-2), [1, 1]);
});

test('catalog API exposes categories and rejects invalid price ranges', async (t) => {
  const baseUrl = await createServer(t, createCatalogPool());
  const categories = await fetch(`${baseUrl}/api/categories`);
  assert.deepEqual((await categories.json()).data.categories, [
    { id: 1, name: 'Earrings', productCount: 2 }
  ]);

  const invalidRange = await fetch(`${baseUrl}/api/products?minPrice=9000&maxPrice=100`);
  assert.equal(invalidRange.status, 400);
  assert.equal((await invalidRange.json()).error.code, 'VALIDATION_ERROR');
});

test('order and administrator APIs reject anonymous sessions', async (t) => {
  const baseUrl = await createServer(t, createCatalogPool());
  for (const endpoint of ['/api/orders', '/api/admin/products', '/api/admin/members']) {
    const response = await fetch(`${baseUrl}${endpoint}`);
    assert.equal(response.status, 401, endpoint);
    assert.equal((await response.json()).error.code, 'AUTH_REQUIRED', endpoint);
  }
});
