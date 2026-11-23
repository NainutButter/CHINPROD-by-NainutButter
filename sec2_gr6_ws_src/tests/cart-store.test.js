const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

test('cart keeps differently sized product variants as separate items',
  /**
   * จำลอง localStorage และรัน cart-store ใน VM เพื่อยืนยันว่าไซส์ต่างกันไม่ถูกรวมเป็นสินค้าเดียว
   * ไม่มีพารามิเตอร์; เรียก API เพิ่มสินค้าสอง variant และตรวจรายการที่บันทึกไว้
   */
  () => {
  const storage = new Map();
  const context = {
    window: {
      /** จำลอง dispatchEvent ที่ cart-store เรียกหลังเปลี่ยนข้อมูล โดยไม่เปิด browser */
      dispatchEvent() {}
    },
    localStorage: {
      /** อ่านค่าจาก Map จำลองและคืน null เมื่อไม่มี key */
      getItem(key) {
        return storage.has(key) ? storage.get(key) : null;
      },
      /** บันทึก key/value ลง Map เพื่อแทน localStorage.setItem */
      setItem(key, value) {
        storage.set(key, value);
      },
      /** ลบ key ออกจาก Map เพื่อแทน localStorage.removeItem */
      removeItem(key) {
        storage.delete(key);
      }
    },
    CustomEvent: class CustomEvent {}
  };
  const cartStorePath = path.resolve(__dirname, '../../sec2_gr6_fe_src/cart-store.js');
  vm.runInNewContext(fs.readFileSync(cartStorePath, 'utf8'), context);

  context.window.ChinprodCart.add({
    id: 27,
    name: 'Double Chain Bracelet',
    sizeLabel: 'S/M'
  });
  context.window.ChinprodCart.add({
    id: 28,
    name: 'Double Chain Bracelet',
    sizeLabel: 'M/L'
  });

  assert.deepEqual(JSON.parse(storage.get('cartItems')).map(
    /**
     * เลือกเฉพาะ productId และ sizeLabel เพื่อเปรียบเทียบตัวตนของสินค้าในตะกร้า
     * รับ item จาก storage; คืน object สำหรับ assertion
     */
    (item) => ({
      productId: item.productId,
      sizeLabel: item.sizeLabel
    })
  ), [
    { productId: 27, sizeLabel: 'S/M' },
    { productId: 28, sizeLabel: 'M/L' }
  ]);
});
