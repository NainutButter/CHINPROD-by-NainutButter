const assert = require('node:assert/strict');
const test = require('node:test');
const { addressParts, normalizeItems } = require('../src/modules/orders/orders.service');
const { updateMember, validateProduct } = require('../src/modules/admin/admin.service');
const { cellText } = require('../scripts/import-products');

test('workbook import reads rich-text dimensions without stringifying the cell object', () => {
  const row = {
    getCell() {
      return {
        value: { richText: [{ text: 'M/L' }, { text: '\nTotal Length 21.5cm' }] },
        text: 'M/L\nTotal Length 21.5cm'
      };
    }
  };
  assert.equal(cellText(row, 9), 'M/L\nTotal Length 21.5cm');
});

test('order items combine duplicate product ids and validate bounded quantities', () => {
  assert.deepEqual(normalizeItems([
    { productId: '4', quantity: 2 },
    { productId: 4, quantity: 3 }
  ]), [{ productId: 4, quantity: 5 }]);
  assert.throws(() => normalizeItems([{ productId: 4, quantity: 0 }]), /quantity/);
  assert.throws(() => normalizeItems([{ productId: '1 OR 1=1', quantity: 1 }]), /productId/);
});

test('shipping address is validated and normalized before persistence', () => {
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

test('product validation preserves optional jewelry sizing and placeholder images', async () => {
  const pool = {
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

test('admin member updates accept unchanged rows and replace stale checkout address fields', async () => {
  const statements = [];
  const connection = {
    async beginTransaction() {},
    async execute(sql, values) {
      statements.push({ sql, values });
      if (/SELECT Member_Account_ID/.test(sql)) return [[{ Member_Account_ID: 4 }], []];
      return [{ affectedRows: 0 }, []];
    },
    async commit() {},
    async rollback() {},
    release() {}
  };
  const pool = { async getConnection() { return connection; } };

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

test('admin member update returns not found based on existence, not changed-row count', async () => {
  const connection = {
    async beginTransaction() {},
    async execute() { return [[], []]; },
    async rollback() {},
    release() {}
  };
  const pool = { async getConnection() { return connection; } };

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
