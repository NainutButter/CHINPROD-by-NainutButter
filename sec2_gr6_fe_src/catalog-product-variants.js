/** รวมกฎแปลงสี ขนาด และการจัดหน้าสินค้าหลายตัวเลือกไว้ให้หน้ารายการและหน้ารายละเอียดใช้ร่วมกัน */
(function () {
  const SIZE_LABEL_PATTERN = /^(XS\/S|S\/M|M\/L|XS|S|M|L|XL)(?=\s|:|$)/i;

  /**
   * อนุมานสีของสินค้าจากรหัสตัวเลือกก่อน แล้วจึงพิจารณาข้อความวัสดุ
   * @param {object} product ข้อมูลสินค้าที่อาจมี code หรือ material
   * @returns {'gold'|'silver'|'mixed'|null} สีมาตรฐาน หรือ null หากระบุสีไม่ได้
   */
  function getColor(product) {
    const codeVariant = String(product.code || '').toUpperCase().split('-')[1];
    if (codeVariant === 'G') return 'gold';
    if (codeVariant === 'S') return 'silver';
    if (codeVariant === 'GS' || codeVariant === 'SG') return 'mixed';

    const material = String(product.material || '').toLowerCase().replace(/sliver/g, 'silver');
    const hasGold = /\bgold\b/.test(material);
    const hasSilver = /\bsilver\b/.test(material);
    if (hasGold && hasSilver) return 'mixed';
    if (hasGold) return 'gold';
    if (hasSilver) return 'silver';
    return null;
  }

  /**
   * คืนป้ายขนาดมาตรฐานจากป้าย API, มิติสินค้า หรือรหัสขนาดสำรอง
   * @param {object} product ข้อมูลสินค้าที่อาจมี sizeLabel, dimensions และ size
   * @returns {string|null} ป้ายขนาด เช่น S หรือ XL หรือ null หากไม่พบ
   */
  function getSizeLabel(product) {
    const apiLabel = typeof product.sizeLabel === 'string' ? product.sizeLabel.trim() : '';
    const labelMatch = (apiLabel || String(product.dimensions || '').trim()).match(SIZE_LABEL_PATTERN);
    if (labelMatch) return labelMatch[1].toUpperCase().split('/')[0];
    return ({ 1: 'S', 2: 'M', 3: 'L', 4: 'XL' })[Number(product.size)] || null;
  }

  /**
   * ตัดคำนำหน้าที่เป็นป้ายขนาดออกจากข้อความมิติสินค้า
   * @param {string} dimensions ข้อความมิติที่อาจขึ้นต้นด้วยป้ายขนาด
   * @returns {string} ข้อความมิติที่ตัดป้ายขนาดและช่องว่างส่วนเกินแล้ว
   */
  function stripSizePrefix(dimensions) {
    return String(dimensions || '')
      .replace(/^(XS\/S|S\/M|M\/L|XS|S|M|L|XL)(?=\s|:|$)\s*:?\s*/i, '')
      .trim();
  }

  /**
   * เลือกสินค้าแสดงรายการเพียงหนึ่งรายการต่อชื่อ หมวดหมู่ และสี
   * @param {Array<object>} products รายการสินค้าจาก API
   * @returns {Array<object>} รายการแรกของแต่ละกลุ่มสี โดยคงลำดับเดิม
   */
  function uniqueListingProducts(products) {
    const seen = new Set();
    /** กรองรายการซ้ำด้วยคีย์หมวดหมู่ ชื่อ และสี โดยเก็บสินค้าตัวแรกไว้ */
    return products.filter((product) => {
      const color = getColor(product) || 'unspecified';
      const key = `${String(product.category).toLowerCase()}\u0000${String(product.name).toLowerCase()}\u0000${color}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  }

  /**
   * แบ่งอาร์เรย์สินค้าเป็นช่วงหน้าที่ร้องขอ และคำนวณข้อมูล pagination
   * @param {Array<object>} products รายการสินค้าทั้งหมด
   * @param {number} page หมายเลขหน้าแบบเริ่มนับจาก 1
   * @param {number} limit จำนวนรายการต่อหน้า
   * @returns {{products: Array<object>, pagination: object}} รายการของหน้าปัจจุบันและสรุปจำนวนหน้า
   */
  function paginate(products, page, limit) {
    const total = products.length;
    const pages = Math.ceil(total / limit);
    return {
      products: products.slice((page - 1) * limit, page * limit),
      pagination: { page, limit, total, pages }
    };
  }

  window.ChinprodCatalogVariants = {
    getColor,
    getSizeLabel,
    paginate,
    stripSizePrefix,
    uniqueListingProducts
  };
}());
