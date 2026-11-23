const assert = require('node:assert/strict');
const test = require('node:test');
const session = require('express-session');
const { createApp } = require('../src/app');
const { getSizeLabel } = require('../src/modules/catalog/catalog.service');

/**
 * สร้าง pool จำลองสำหรับ catalog API พร้อมบันทึกคำสั่ง SQL ที่ถูกเรียก
 * ไม่รับพารามิเตอร์; คืน object ที่มี calls, query และ execute เพื่อใช้ยืนยัน prepared values
 */
function createCatalogPool() {
  const calls = [];
  return {
    calls,
    /** จำลอง query ตรวจ health database และส่งผลลัพธ์สำเร็จ */
    async query() {
      return [[{ 1: 1 }], []];
    },
    /**
     * บันทึก SQL/values และคืนชุดข้อมูลจำลองตาม query catalog ที่ร้องขอ
     * รับ SQL และ values; คืนผลลัพธ์รูปแบบ mysql2 สำหรับ count, product หรือ category
     */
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

/**
 * สร้าง HTTP server ของ app ด้วย pool ที่กำหนดและลงทะเบียนปิด server หลัง test
 * รับ test context และ pool; คืน Promise ของ base URL เมื่อ server เริ่มฟังพอร์ตแล้ว
 * มีผลข้างเคียงคือเปิด server บน loopback และกำหนด cleanup ให้ test
 */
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
  await new Promise(
    /** resolve เมื่อ server พร้อมรับ request และ reject เมื่อเกิด error ตอนเริ่ม */
    (resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
    }
  );
  t.after(
    /** ลงทะเบียน cleanup เพื่อปิด server หลัง assertion ของ test เสร็จ */
    () => new Promise(
      /** แปลง callback การปิด server เป็น Promise สำหรับ test runner */
      (resolve, reject) => {
        server.close(
          /** resolve เมื่อปิดสำเร็จ หรือ reject ด้วย error จาก Node */
          (error) => error ? reject(error) : resolve()
        );
      }
    )
  );
  return `http://127.0.0.1:${server.address().port}`;
}

test('catalog API filters with prepared values and returns pagination and products',
  /**
   * ส่งคำขอ catalog ที่มี filter/sort/page แล้วตรวจ JSON และค่าที่ bind ใน SQL
   * รับ test context เพื่อสร้าง server; มีผลข้างเคียงคือ HTTP request ไปยัง app จำลอง
   */
  async (t) => {
  const pool = createCatalogPool();
  const baseUrl = await createServer(t, pool);
  const response = await fetch(
    `${baseUrl}/api/products?search=pearl&category=Earrings&minPrice=100&maxPrice=9000&page=2&limit=1&sort=price-low`
  );
  assert.equal(response.status, 200);
  const body = await response.json();
  assert.equal(body.data.products[0].id, 4);
  assert.equal(body.data.products[0].price, 8079);
  assert.equal(body.data.products[0].sizeLabel, null);
  assert.deepEqual(body.data.pagination, { page: 2, limit: 1, total: 2, pages: 2 });
  const productQuery = pool.calls.find(
    /** เลือกคำสั่งค้นหาสินค้าหลักที่มีส่วน ORDER BY สำหรับตรวจ pagination */
    (call) => call.sql.includes('FROM Product p') && call.sql.includes('ORDER BY')
  );
  assert.ok(productQuery.sql.includes('p.Product_name LIKE ?'));
  assert.deepEqual(productQuery.values.slice(0, 6), [
    '%pearl%', '%pearl%', '%pearl%', 'Earrings', 100, 9000
  ]);
  assert.ok(productQuery.sql.includes('LIMIT ? OFFSET ?'));
  assert.deepEqual(productQuery.values.slice(-2), [1, 1]);
});

test('catalog size labels are derived from real dimension variants',
  /** ยืนยันการอ่านไซส์จากมิติสินค้าและ fallback ไปใช้ค่ารหัสไซส์ */
  () => {
  assert.equal(getSizeLabel('XS/S: Inner circumference 15 cm', null), 'XS');
  assert.equal(getSizeLabel('S/M: 17 cm', null), 'S');
  assert.equal(getSizeLabel('M/L: 19 cm', null), 'M');
  assert.equal(getSizeLabel('S: 16 cm', null), 'S');
  assert.equal(getSizeLabel('33mm', null), null);
  assert.equal(getSizeLabel('33mm', 2), 'M');
});

test('catalog API exposes categories and rejects invalid price ranges',
  /**
   * ตรวจ response หมวดหมู่และยืนยันว่า range ราคากลับเป็น validation error
   * รับ test context เพื่อสร้าง server และส่ง HTTP requests สำหรับ assertions
   */
  async (t) => {
  const baseUrl = await createServer(t, createCatalogPool());
  const categories = await fetch(`${baseUrl}/api/categories`);
  assert.deepEqual((await categories.json()).data.categories, [
    { id: 1, name: 'Earrings', productCount: 2 }
  ]);

  const invalidRange = await fetch(`${baseUrl}/api/products?minPrice=9000&maxPrice=100`);
  assert.equal(invalidRange.status, 400);
  assert.equal((await invalidRange.json()).error.code, 'VALIDATION_ERROR');
});

test('order and administrator APIs reject anonymous sessions',
  /**
   * ตรวจว่า endpoint คำสั่งซื้อและจัดการข้อมูลปฏิเสธคำขอที่ไม่มี session
   * รับ test context เพื่อสร้าง server; ส่ง request หลายเส้นทางและตรวจ 401
   */
  async (t) => {
  const baseUrl = await createServer(t, createCatalogPool());
  for (const endpoint of ['/api/orders', '/api/admin/products', '/api/admin/members']) {
    const response = await fetch(`${baseUrl}${endpoint}`);
    assert.equal(response.status, 401, endpoint);
    assert.equal((await response.json()).error.code, 'AUTH_REQUIRED', endpoint);
  }
});
