const assert = require('node:assert/strict');
const test = require('node:test');
const { addressParts, normalizeItems } = require('../src/modules/orders/orders.service');
const { updateMember, validateProduct } = require('../src/modules/admin/admin.service');
const { cellText } = require('../scripts/import-products');

test('workbook import reads rich-text dimensions without stringifying the cell object',
  /** ยืนยันว่าตัวช่วยอ่านข้อความจาก rich-text cell โดยไม่แปลง object ดิบเป็นข้อความ */
  () => {
  const row = {
    /** จำลอง ExcelJS getCell โดยคืน cell ที่มี richText และค่า text ที่อ่านได้ */
    getCell() {
      return {
        value: { richText: [{ text: 'M/L' }, { text: '\nTotal Length 21.5cm' }] },
        text: 'M/L\nTotal Length 21.5cm'
      };
    }
  };
  assert.equal(cellText(row, 9), 'M/L\nTotal Length 21.5cm');
});

test('order items combine duplicate product ids and validate bounded quantities',
  /** ตรวจการรวม productId ซ้ำและการปฏิเสธจำนวน/รหัสสินค้าที่ไม่อยู่ในช่วง */
  () => {
  assert.deepEqual(normalizeItems([
    { productId: '4', quantity: 2 },
    { productId: 4, quantity: 3 }
  ]), [{ productId: 4, quantity: 5 }]);
  assert.deepEqual(normalizeItems([
    { productId: 27, quantity: 1 },
    { productId: 28, quantity: 1 }
  ]), [
    { productId: 27, quantity: 1 },
    { productId: 28, quantity: 1 }
  ]);
  assert.throws(
    /** เรียก normalizeItems ด้วยจำนวนต่ำกว่าค่าต่ำสุดเพื่อยืนยัน validation */
    () => normalizeItems([{ productId: 4, quantity: 0 }]),
    /quantity/
  );
  assert.throws(
    /** ส่งรหัสสินค้าที่ไม่ใช่ integer เพื่อยืนยันว่า input ถูกปฏิเสธ */
    () => normalizeItems([{ productId: '1 OR 1=1', quantity: 1 }]),
    /productId/
  );
});

test('shipping address is validated and normalized before persistence',
  /** ตรวจว่าที่อยู่ถูก normalize เป็นข้อความเดียวและรหัสไปรษณีย์ต้องมีห้าหลัก */
  () => {
  assert.equal(addressParts({
    houseNumber: '99/1',
    street: 'Main Road',
    subdistrict: 'Salaya',
    district: 'Phutthamonthon',
    province: 'Nakhon Pathom',
    postcode: '73170',
    country: 'Thailand'
  }).formatted, '99/1, Main Road, Salaya, Phutthamonthon, Nakhon Pathom, 73170, Thailand');
  assert.throws(() => addressParts({
    houseNumber: '1',
    street: 'Street',
    subdistrict: 'Subdistrict',
    district: 'District',
    province: 'Province',
    postcode: '123'
  }), /Postal code/);
});

test('product validation preserves optional jewelry sizing and placeholder images',
  /**
   * จำลองการค้นหาหมวดหมู่และตรวจว่าขนาดว่างกับรูปที่ไม่ระบุใช้ค่าเริ่มต้นที่รองรับ
   * ไม่มีพารามิเตอร์; เรียก validateProduct และตรวจข้อมูลที่คืน
   */
  async () => {
  const pool = {
    /** ตรวจ query หมวดหมู่และคืน Category_ID จำลองตามชื่อที่ผูกเป็น prepared value */
    async execute(sql, values) {
      assert.match(sql, /FROM Category/);
      assert.deepEqual(values, ['Earrings']);
      return [[{ Category_ID: 1 }], []];
    }
  };
  const product = await validateProduct(pool, {
    name: 'Pearl earrings',
    code: 'PE-G-E2-PL',
    category: 'Earrings',
    material: '18ct Gold Plated, Pearl',
    size: '',
    weight: '15.9',
    price: '8079',
    dimensions: '33mm',
    description: 'Pearl earrings'
  });
  assert.equal(product.sizeValue, null);
  assert.equal(product.image, '/assets/product-placeholder.svg');
  assert.equal(product.additionalImage, '/assets/product-placeholder.svg');
});

test('admin member updates accept unchanged rows and replace stale checkout address fields',
  /**
   * จำลอง transaction ที่ UPDATE ไม่เปลี่ยนแถวและตรวจว่าที่อยู่ checkout ถูกแทนค่าฟิลด์เก่า
   * เรียก updateMember ด้วยข้อมูลตัวอย่างและตรวจลำดับ SQL กับ prepared values ที่ส่งออก
   */
  async () => {
  const statements = [];
  const connection = {
    /** จำลองการเริ่ม transaction โดยไม่ต้องเชื่อมฐานข้อมูลจริง */
    async beginTransaction() {},
    /**
     * เก็บคำสั่ง SQL/values และคืนแถวสมาชิกเมื่อเป็น SELECT FOR UPDATE
     * รับ SQL และ values; คืนผล mysql2 จำลอง โดยคำสั่งเขียนรายงานว่าไม่เปลี่ยนแถว
     */
    async execute(sql, values) {
      statements.push({ sql, values });
      if (/SELECT Member_Account_ID/.test(sql)) return [[{ Member_Account_ID: 4 }], []];
      return [{ affectedRows: 0 }, []];
    },
    /** จำลองการ commit transaction โดยไม่มีผลข้างเคียงภายนอก */
    async commit() {},
    /** จำลอง rollback เพื่อให้ connection มี interface ครบตาม service */
    async rollback() {},
    /** จำลองการคืน connection ให้ pool โดยไม่ทำงานจริง */
    release() {}
  };
  const pool = {
    /** คืน connection จำลองสำหรับ transaction ของ updateMember */
    async getConnection() { return connection; }
  };

  await updateMember(pool, { accountId: 2 }, 'M-04', {
    firstName: 'Test',
    lastName: 'Member',
    username: 'test.member',
    email: 'test.member@example.com',
    phone: '1234567890',
    status: 'Active',
    address: 'New delivery address'
  });

  assert.match(statements[0].sql, /FOR UPDATE/);
  assert.match(statements[2].sql, /House_Num = VALUES\(House_Num\)/);
  assert.match(statements[2].sql, /Postcode = VALUES\(Postcode\)/);
  assert.deepEqual(statements[2].values, [4, 'New delivery address', 'New delivery address']);
});

test('admin member update returns not found based on existence, not changed-row count',
  /**
   * ยืนยันว่าไม่พบสมาชิกพิจารณาจากผล SELECT ไม่ใช่จำนวนแถวที่ UPDATE เปลี่ยน
   * เรียก updateMember ด้วย connection ที่คืนชุดผลลัพธ์ว่างและตรวจรหัส AppError
   */
  async () => {
  const connection = {
    /** จำลองการเปิด transaction เพื่อให้ service ดำเนินงานได้ */
    async beginTransaction() {},
    /** คืนผลว่างเพื่อจำลองว่าไม่พบสมาชิกจากการค้นหา */
    async execute() { return [[], []]; },
    /** จำลอง rollback ที่ service เรียกเมื่อไม่พบสมาชิก */
    async rollback() {},
    /** จำลองการคืน connection หลัง rollback */
    release() {}
  };
  const pool = {
    /** ให้ connection จำลองแก่ service โดยไม่เชื่อม MySQL */
    async getConnection() { return connection; }
  };

  await assert.rejects(updateMember(pool, { accountId: 2 }, 'M-99', {
    firstName: 'Test',
    lastName: 'Member',
    username: 'test.member',
    email: 'test.member@example.com',
    phone: '1234567890',
    status: 'Active',
    address: ''
  }), { code: 'MEMBER_NOT_FOUND' });
});
