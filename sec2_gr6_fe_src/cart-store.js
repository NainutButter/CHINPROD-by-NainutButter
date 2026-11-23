/** ห่อหุ้มการอ่านและแก้ไขตะกร้าใน localStorage พร้อมแจ้งหน้าต่าง ๆ เมื่อข้อมูลเปลี่ยน */
(function () {
  const STORAGE_KEY = 'cartItems';

  /**
   * อ่านข้อมูลตะกร้าจาก localStorage และตรวจสอบว่าแปลง JSON เป็นอาร์เรย์ได้
   * @returns {Array<object>} รายการสินค้าในตะกร้า
   * @throws {Error} เมื่อข้อมูลเสียหายหรือมีรูปแบบไม่ใช่อาร์เรย์
   */
  function read() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    let items;
    try {
      items = JSON.parse(raw);
    } catch (error) {
      throw new Error('Your saved cart could not be read. Clear the damaged cart data to continue.');
    }
    if (!Array.isArray(items)) {
      throw new Error('Your saved cart has an invalid format. Clear the cart data to continue.');
    }
    return items;
  }

  /**
   * บันทึกรายการสินค้าและแจ้งเหตุการณ์ว่าตะกร้ามีการเปลี่ยนแปลง
   * @param {Array<object>} items รายการล่าสุดที่จะบันทึก
   * @returns {void}
   * มีผลข้างเคียงเขียน localStorage และ dispatch เหตุการณ์ chinprod:cart-updated
   */
  function write(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('chinprod:cart-updated'));
  }

  /**
   * ลบข้อมูลตะกร้าทั้งหมดและแจ้งส่วนติดต่อผู้ใช้ให้ปรับสถานะ
   * @returns {void}
   * มีผลข้างเคียงลบค่า cartItems จาก localStorage และ dispatch เหตุการณ์
   */
  function clear() {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('chinprod:cart-updated'));
  }

  /**
   * เพิ่มสินค้าใหม่หรือรวมจำนวนเข้ากับรายการเดิม โดยจำกัดจำนวนต่อรายการไม่เกิน 100
   * @param {object} product สินค้าที่มี id และรายละเอียดซึ่งต้องเก็บในตะกร้า
   * @param {number} [quantity=1] จำนวนสินค้าที่ต้องการเพิ่ม
   * @returns {void}
   * มีผลข้างเคียงปรับข้อมูลตะกร้าใน localStorage และแจ้งเหตุการณ์อัปเดต
   */
  function add(product, quantity = 1) {
    const items = read();
    /** ตรวจหารายการเดิมจาก productId หรือ id เพื่อรวมจำนวนแทนการสร้างรายการซ้ำ */
    const existing = items.find((item) => Number(item.productId || item.id) === Number(product.id));
    if (existing) {
      existing.productId = Number(product.id);
      existing.quantity = Math.min(100, Number(existing.quantity || 0) + quantity);
      existing.name = product.name;
      existing.image = product.image;
      existing.price = product.price;
      existing.material = product.material;
      existing.size = product.size;
      existing.sizeLabel = product.sizeLabel;
      existing.dimensions = product.dimensions;
    } else {
      items.push({
        productId: Number(product.id),
        code: product.code,
        name: product.name,
        image: product.image,
        price: product.price,
        material: product.material,
        size: product.size,
        sizeLabel: product.sizeLabel,
        dimensions: product.dimensions,
        quantity
      });
    }
    write(items);
  }

  window.ChinprodCart = { read, write, add, clear };
}());
