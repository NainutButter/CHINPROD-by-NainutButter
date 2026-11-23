const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const { mapProduct } = require('../src/modules/catalog/catalog.service');
const { resolveProductGallery } = require('../src/modules/catalog/product-image-catalog');
const imageCatalog = require('../src/modules/catalog/product-image-catalog.json');

const publicDirectory = path.resolve(__dirname, '..', '..', 'sec2_gr6_fe_src');

test('product image catalog selects all views for the matching material variant',
  /**
   * ตรวจว่าการจับคู่หมวดหมู่ ชื่อ และวัสดุเลือก gallery ของสีเงินครบทุกภาพ
   * ไม่มีพารามิเตอร์; อ่านไฟล์จริงใน frontend และตรวจว่า path ทุกภาพมีอยู่
   */
  () => {
  const gallery = resolveProductGallery({
    category: 'Bracelets',
    code: 'YN-S-B1-DL',
    material: 'Silver Plated',
    name: 'Double Chain Bracelet'
  });

  assert.equal(gallery.length, 6);
  assert.equal(gallery[0], '/product-images/bracelets/double-chain-bracelet-sliver/01.webp');
  for (const image of gallery) {
    assert.ok(fs.existsSync(path.join(publicDirectory, image.slice(1))), image);
  }
});

test('every source variant maps to its complete set of existing image files',
  /**
   * วนตรวจทุก variant ใน catalog ว่าได้ path รูปชุดเดิมและไฟล์จริงมี signature ถูกชนิด
   * ไม่มีพารามิเตอร์; อ่าน catalog และ byte ของไฟล์เพื่อทำ assertions
   */
  () => {
  for (const entry of imageCatalog) {
    const gallery = resolveProductGallery({
      category: entry.category,
      name: entry.variantName
    });

    assert.deepEqual(gallery, entry.images, entry.variantName);
    for (const image of gallery) {
      const filePath = path.join(publicDirectory, image.slice(1));
      assert.ok(fs.existsSync(filePath), image);
      const bytes = fs.readFileSync(filePath);
      if (image.endsWith('.webp')) {
        assert.equal(bytes.toString('ascii', 8, 12), 'WEBP', image);
      } else {
        assert.equal(bytes.toString('hex', 0, 3), 'ffd8ff', image);
      }
    }
  }
});

test('catalog API product mapping uses the source gallery and leaves unmatched products unchanged',
  /**
   * ตรวจ mapper ว่าใช้ gallery ของ variant ที่รู้จักและคงภาพฐานข้อมูลไว้เมื่อจับคู่ไม่ได้
   * ไม่มีพารามิเตอร์; สร้างแถวจำลองสองกรณีและเปรียบเทียบฟิลด์ผลลัพธ์
   */
  () => {
  const row = {
    Product_ID: 12,
    Product_Code: 'PE-G-E2-PL',
    Product_name: 'Square Pearl Statement',
    Category_Name: 'Earrings',
    Category_ID: 1,
    Material: '18ct Gold Plated, Pearl',
    Size_Value: null,
    Weight: '15.90',
    Price: '8079.00',
    Dimension: '33mm',
    Description: 'Pearl statement earrings',
    Product_Image: '/assets/product-placeholder.svg',
    Additional_Image: '/assets/product-placeholder.svg'
  };
  const product = mapProduct(row);

  assert.equal(product.gallery.length, 6);
  assert.equal(product.image, product.gallery[0]);
  assert.equal(product.additionalImage, product.gallery[1]);
  assert.equal(product.gallery[0], '/product-images/earrings/square-pearl-statement-earrings-gold/01.webp');

  const unmatched = mapProduct({ ...row, Product_name: 'Unmatched Product' });
  assert.equal(unmatched.image, row.Product_Image);
  assert.deepEqual(unmatched.gallery, [row.Product_Image]);
});
