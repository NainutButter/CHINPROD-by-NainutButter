const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

/**
 * โหลดตัวช่วยจัดการสินค้าในบริบทจำลองของเบราว์เซอร์
 * เพื่อให้ชุดทดสอบเรียกใช้ API ที่ประกาศผ่าน window ได้โดยไม่ต้องเปิดเว็บจริง
 * คืนค่าออบเจ็กต์ ChinprodCatalogVariants ที่สคริปต์ฝั่งหน้าเว็บสร้างขึ้น
 */
function loadCatalogVariants() {
  const context = { window: {} };
  const scriptPath = path.resolve(__dirname, '../../sec2_gr6_fe_src/catalog-product-variants.js');
  vm.runInNewContext(fs.readFileSync(scriptPath, 'utf8'), context);
  return context.window.ChinprodCatalogVariants;
}

/**
 * ตรวจว่าป้ายไซส์แบบช่วงถูกแปลงเป็นไซส์เดี่ยวตามกติกาที่กำหนด
 * และการแสดง DIMENSIONS ตัดเฉพาะป้ายไซส์นำหน้า โดยไม่ลบข้อมูลมิติอื่น
 */
test('catalog size labels use the first size in a stored range and hide it from dimensions',
  /**
   * ตรวจว่าป้ายไซส์แบบช่วงถูกแปลงเป็นไซส์เดี่ยวตามกติกาที่กำหนด
   * และการแสดง DIMENSIONS ตัดเฉพาะป้ายไซส์นำหน้า โดยไม่ลบข้อมูลมิติอื่น
   */
  () => {
  const catalogVariants = loadCatalogVariants();
  assert.equal(catalogVariants.getSizeLabel({ dimensions: 'S/M Total Length: 18.5cm' }), 'S');
  assert.equal(catalogVariants.getSizeLabel({ dimensions: 'M/L Total Length: 21.5cm' }), 'M');
  assert.equal(catalogVariants.getSizeLabel({ dimensions: 'XS/S: 15cm' }), 'XS');
  assert.equal(catalogVariants.stripSizePrefix('M/L Total Length: 21.5cm'), 'Total Length: 21.5cm');
  assert.equal(catalogVariants.stripSizePrefix('33mm'), '33mm');
});

/**
 * ตรวจว่ารายการไซส์ซ้ำของสินค้าแบบและสีเดียวกันเหลือเพียงหนึ่งรายการ
 * ขณะที่สินค้าแบบเดียวกันคนละสียังคงแยกเป็นคนละรายการ และแบ่งหน้าได้ถูกต้อง
 */
test('catalog listing keeps one item per product design and color before pagination',
  /**
   * ตรวจว่ารายการไซส์ซ้ำของสินค้าแบบและสีเดียวกันเหลือเพียงหนึ่งรายการ
   * ขณะที่สินค้าแบบเดียวกันคนละสียังคงแยกเป็นคนละรายการ และแบ่งหน้าได้ถูกต้อง
   */
  () => {
  const catalogVariants = loadCatalogVariants();
  const products = catalogVariants.uniqueListingProducts([
    { id: 28, name: 'Double Chain Bracelet', category: 'Bracelets', code: 'YN-G-B1-DL', material: 'Gold', sizeLabel: 'M' },
    { id: 27, name: 'Double Chain Bracelet', category: 'Bracelets', code: 'YN-G-B1-DL', material: 'Gold', sizeLabel: 'S' },
    { id: 30, name: 'Double Chain Bracelet', category: 'Bracelets', code: 'YN-S-B1-DL', material: 'Silver', sizeLabel: 'M' }
  ]);
  // เปรียบเทียบเฉพาะรหัสสินค้า เพื่อยืนยันว่าเก็บตัวแทนสีทองและสีเงินไว้สีละหนึ่งรายการ
  assert.deepEqual(products.map(
    /** ดึง id ของแต่ละสินค้าที่คงไว้เพื่อเปรียบเทียบตัวแทนสีที่เลือก */
    (product) => product.id
  ), [28, 30]);
  assert.deepEqual(JSON.parse(JSON.stringify(catalogVariants.paginate(products, 2, 1).pagination)), {
    page: 2,
    limit: 1,
    total: 2,
    pages: 2
  });
});
