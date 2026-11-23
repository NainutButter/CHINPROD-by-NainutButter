const PRODUCT_REFERENCES = [
  { category: 'Earrings', name: 'Square Pearl Statement Earrings', variant: 'G', title: 'Square Pearl Statement Earrings (Gold)', url: 'https://www.missoma.com/products/square-pearl-statement-stud-earrings-18ct-gold-plated-pearl' },
  { category: 'Earrings', name: 'Square Pearl Statement Earrings', variant: 'S', title: 'Square Pearl Statement Earrings (Silver)', url: 'https://www.missoma.com/products/square-pearl-statement-stud-earrings-silver-plated-pearl' },
  { category: 'Earrings', name: 'Pearl Baya Charm Hoop Earrings', variant: 'G', title: 'Pearl Baya Charm Hoop Earrings (Gold)', url: 'https://www.missoma.com/products/pearl-baya-hoop-drop-earrings-18ct-gold-plated' },
  { category: 'Earrings', name: 'Pearl Baya Charm Hoop Earrings', variant: 'S', title: 'Pearl Baya Charm Hoop Earrings (Silver)', url: 'https://www.missoma.com/products/pearl-baya-hoop-drop-earrings-silver-plated' },
  { category: 'Earrings', name: 'Pearl Wave Small Hoop Earrings', variant: 'G', title: 'Pearl Wave Small Hoop Earrings (Gold)', url: 'https://www.missoma.com/products/pearl-wave-small-hoop-earrings-18ct-gold-plated' },
  { category: 'Earrings', name: 'Trinal Stud Earrings', variant: 'G', title: 'Trinal Stud Earrings (Gold)', url: 'https://www.missoma.com/products/white-zircon-gold-trinal-prism-studs-18ct-gold-plated-vermeil' },
  { category: 'Earrings', name: 'Claw Lacuna Ear Cuff', variant: 'G', title: 'Claw Lacuna Ear Cuff (Gold)', url: 'https://www.missoma.com/products/claw-lacuna-ear-cuff-bracelet-18ct-gold-plated' },
  { category: 'Earrings', name: 'Claw Lacuna Ear Cuff', variant: 'S', title: 'Claw Lacuna Ear Cuff (Silver)', url: 'https://www.missoma.com/products/claw-lacuna-ear-cuff-bracelet-silver-plated' },
  { category: 'Necklaces', name: 'Mini Ridge Heart Charm Pendant Necklace', variant: 'G', title: 'Mini Ridge Heart Charm Pendant Necklace (Gold)', url: 'https://www.missoma.com/products/mini-ridge-heart-charm-pendant-necklace-18ct-gold-plated' },
  { category: 'Necklaces', name: 'Mini Ridge Heart Charm Pendant Necklace', variant: 'S', title: 'Mini Ridge Heart Charm Pendant Necklace (Silver)', url: 'https://www.missoma.com/products/mini-ridge-heart-charm-pendant-necklace-silver-plated' },
  { category: 'Necklaces', name: 'Molten Heart Mini Charm Choker', variant: 'G', title: 'Molten Heart Mini Charm Choker (Gold)', url: 'https://www.missoma.com/products/molten-heart-mini-charm-choker-18ct-gold-plated' },
  { category: 'Necklaces', name: 'Molten Heart Mini Charm Choker', variant: 'S', title: 'Molten Heart Mini Charm Choker (Silver)', url: 'https://www.missoma.com/products/molten-heart-mini-charm-choker-silver-plated' },
  { category: 'Necklaces', name: 'Lucy Williams Malachite Choker', variant: 'G', title: 'Lucy Williams Malachite Choker (Gold)', url: 'https://www.missoma.com/products/lucy-williams-malachite-choker-18ct-gold-plated-malachite' },
  { category: 'Necklaces', name: 'The Friendship Talisman Necklace', variant: 'G', title: 'The Friendship Talisman Necklace (Gold)', url: 'https://www.missoma.com/products/the-friendship-talisman-necklace-18ct-gold-plated' },
  { category: 'Necklaces', name: 'Solid Gold Vervelle Chain Choker', variant: 'G', title: 'Solid Gold Vervelle Chain Choker (Gold)', url: 'https://www.missoma.com/products/fine-gold-vervelle-chain-choker-14ct-solid-gold' },
  { category: 'Bracelets', name: 'Lucy Williams Knot Hinged Bangle', variant: 'GS', title: 'Lucy Williams Knot Hinged Bangle (Gold)', url: 'https://www.missoma.com/products/lucy-williams-knot-hinged-bangle-mixed-metal' },
  { category: 'Bracelets', name: 'Molten Heart Mini Charm Bracelet', variant: 'G', title: 'Molten Heart Mini Charm Bracelet (Gold)', url: 'https://www.missoma.com/products/molten-heart-mini-charm-bracelet-18ct-gold-plated' },
  { category: 'Bracelets', name: 'Molten Heart Mini Charm Bracelet', variant: 'S', title: 'Molten Heart Mini Charm Bracelet (Silver)', url: 'https://www.missoma.com/products/molten-heart-mini-charm-bracelet-silver-plated' },
  { category: 'Bracelets', name: 'Molten Cuff Bracelet', variant: 'G', title: 'Molten Cuff Bracelet (Gold)', url: 'https://www.missoma.com/products/molten-cuff-bracelet-18ct-gold-plated' },
  { category: 'Bracelets', name: 'Molten Cuff Bracelet', variant: 'S', title: 'Molten Cuff Bracelet (Silver)', url: 'https://www.missoma.com/products/molten-cuff-bracelet-silver-plated' },
  { category: 'Bracelets', name: 'Double Chain Bracelet', variant: 'G', title: 'Double Chain Bracelet (Gold)', url: 'https://www.missoma.com/products/double-chain-bracelet-18ct-gold-plated-vermeil' },
  { category: 'Bracelets', name: 'Double Chain Bracelet', variant: 'S', title: 'Double Chain Bracelet (Silver)', url: 'https://www.missoma.com/products/double-chain-bracelet-sterling-silver' },
  { category: 'Bracelets', name: 'Engravable Bar Chain Bracelet', variant: 'G', title: 'Engravable Bar Chain Bracelet (Gold)', url: 'https://www.missoma.com/products/engravable-bar-chain-bracelet-18ct-gold-plated' },
  { category: 'Bracelets', name: 'Engravable Bar Chain Bracelet', variant: 'S', title: 'Engravable Bar Chain Bracelet (Silver)', url: 'https://www.missoma.com/products/engravable-bar-chain-bracelet-silver-plated' }
];

/**
 * แสดงข้อมูลอ้างอิงภายนอกที่ตรงกับชื่อ หมวดหมู่ และตัวเลือกสีของสินค้า
 * @param {object} product สินค้าที่มี category, name และรหัสตัวเลือก
 * @returns {void}
 * มีผลข้างเคียงอัปเดตชื่อ แหล่งอ้างอิง ลิงก์ และการมองเห็นส่วนอ้างอิง; ไม่ทำอะไรเมื่อไม่พบรายการที่ตรงกัน
 */
function renderProductReference(product) {
  /** ค้นหารายการอ้างอิงที่ตรงหมวดหมู่และชื่อ โดยรองรับหลายรุ่นสีในชื่อเดียวกัน */
  const matchingReferences = PRODUCT_REFERENCES.filter((reference) => (
    reference.category === product.category && reference.name === product.name
  ));
  const variant = String(product.code || '').toUpperCase().split('-')[1] || '';
  /** เลือกแหล่งอ้างอิงของรุ่นสีเดียวกัน หรือใช้รายการเดียวเมื่อไม่มีรุ่นสีให้แยก */
  const reference = matchingReferences.find((item) => item.variant === variant)
    || (matchingReferences.length === 1 ? matchingReferences[0] : null);
  if (!reference) return;

  document.getElementById('productReferenceTitle').textContent = reference.title;
  document.getElementById('productReferenceCitation').textContent =
    'แหล่งอ้างอิง: เว็บไซต์ Missoma (เครื่องประดับและแค็ตตาล็อกสินค้า). [ระบบออนไลน์]. สืบค้นเมื่อ 30 สิงหาคม 2569.';
  document.getElementById('productReferenceLink').href = reference.url;
  document.getElementById('productReference').hidden = false;
}

/**
 * ขอป้ายขนาดมาตรฐานจากตัวช่วยจัดการตัวเลือกสินค้า
 * @param {object} product ข้อมูลสินค้าที่อาจมี sizeLabel, dimensions หรือ size
 * @returns {string|null} ป้ายขนาดมาตรฐาน หรือ null หากไม่สามารถอนุมานขนาดได้
 */
function getProductSizeLabel(product) {
  return window.ChinprodCatalogVariants.getSizeLabel(product);
}

/**
 * เลือกรายการในหมวดหมู่และตระกูลชื่อเดียวกับสินค้า เพื่อใช้แสดงตัวเลือกสินค้า
 * @param {object} product สินค้าปัจจุบัน
 * @param {Array<object>} products รายการสินค้าอื่นที่ได้จาก API
 * @returns {Array<object>} สินค้าปัจจุบันและรุ่นที่ชื่อ/หมวดหมู่ตรงกัน
 */
function getProductFamily(product, products) {
  /** คงสินค้าในหมวดหมู่เดียวกันที่ชื่อไม่แยกตัวพิมพ์เล็ก/ใหญ่ */
  return [product, ...products].filter((item) => (
    String(item.name).toLowerCase() === String(product.name).toLowerCase()
      && String(item.category).toLowerCase() === String(product.category).toLowerCase()
  ));
}

/**
 * เปลี่ยนพารามิเตอร์ id ใน URL ไปยังรุ่นสินค้าที่ผู้ใช้เลือก
 * @param {object} variant สินค้ารุ่นเป้าหมายซึ่งมี id
 * @returns {void}
 * มีผลข้างเคียงนำทางหน้าเว็บไปยัง URL ของตัวเลือกใหม่
 */
function navigateToVariant(variant) {
  const nextUrl = new URL(location.href);
  nextUrl.searchParams.set('id', variant.id);
  location.assign(nextUrl.href);
}

/**
 * สร้างปุ่มสีที่มีจำหน่ายสำหรับตระกูลสินค้าเดียวกัน
 * @param {object} product สินค้ารุ่นปัจจุบัน
 * @param {Array<object>} products รายการสินค้าที่อาจมีสีอื่น
 * @returns {void}
 * มีผลข้างเคียงเพิ่มปุ่มใน selector และผูกการคลิกเพื่อนำทางไปยังรุ่นที่เลือก
 */
function renderProductColors(product, products) {
  const selector = document.getElementById('productColorSelector');
  const colors = new Map();
  const family = getProductFamily(product, products);
  const currentSize = getProductSizeLabel(product);

  for (const item of family) {
    const color = window.ChinprodCatalogVariants.getColor(item);
    if (!color) continue;
    const currentVariant = colors.get(color);
    if (!currentVariant || getProductSizeLabel(item) === currentSize) colors.set(color, item);
  }

  const colorLabels = { gold: 'Gold', silver: 'Silver', mixed: 'Gold and Silver' };
  const colorOrder = ['gold', 'silver', 'mixed'];
  for (const color of colorOrder) {
    const variant = colors.get(color);
    if (!variant) continue;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'color-option';
    button.setAttribute('aria-label', colorLabels[color]);
    button.setAttribute('aria-pressed', String(color === window.ChinprodCatalogVariants.getColor(product)));
    button.title = colorLabels[color];

    const swatch = document.createElement('span');
    swatch.className = `color-swatch ${color}`;
    swatch.setAttribute('aria-hidden', 'true');
    button.append(swatch, document.createTextNode(colorLabels[color]));
    /** เปลี่ยนไปยังรุ่นสีที่เลือก เว้นแต่ปุ่มนั้นเป็นรุ่นปัจจุบันอยู่แล้ว */
    button.addEventListener('click', () => {
      if (String(variant.id) === String(product.id)) return;
      navigateToVariant(variant);
    });
    selector.append(button);
  }
}

/**
 * แสดงปุ่มขนาดที่มีจำหน่ายสำหรับสีปัจจุบัน โดยเรียงตามลำดับขนาดมาตรฐาน
 * @param {object} product สินค้ารุ่นปัจจุบัน
 * @param {Array<object>} products รายการสินค้าในตระกูลเดียวกัน
 * @returns {void}
 * มีผลข้างเคียงแสดงบล็อกขนาดและเพิ่มปุ่มที่นำทางไปยังรุ่นตามขนาด
 */
function renderProductSizes(product, products) {
  const block = document.getElementById('productSizeSelectorBlock');
  const selector = document.getElementById('productSizeSelector');
  const currentColor = window.ChinprodCatalogVariants.getColor(product);
  const sizes = new Map();

  for (const item of getProductFamily(product, products)) {
    if (window.ChinprodCatalogVariants.getColor(item) !== currentColor) continue;
    const size = getProductSizeLabel(item);
    if (size && !sizes.has(size)) sizes.set(size, item);
  }

  const sizeOrder = ['XS', 'S', 'M', 'L', 'XL'];
  /** เรียงคู่ขนาด/รุ่นตามลำดับ XS ถึง XL เพื่อให้ตัวเลือกอ่านง่าย */
  const availableSizes = [...sizes.entries()].sort((first, second) => (
    sizeOrder.indexOf(first[0]) - sizeOrder.indexOf(second[0])
  ));
  if (availableSizes.length < 2) return;

  block.hidden = false;
  for (const [size, variant] of availableSizes) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'size-option';
    button.textContent = size;
    button.setAttribute('aria-label', `Size ${size}`);
    button.setAttribute('aria-pressed', String(size === getProductSizeLabel(product)));
    /** เปลี่ยนไปยังรุ่นขนาดที่เลือกหากยังไม่ใช่สินค้ารุ่นปัจจุบัน */
    button.addEventListener('click', () => {
      if (String(variant.id) === String(product.id)) return;
      navigateToVariant(variant);
    });
    selector.append(button);
  }
}

/** โหลดรายละเอียดสินค้าและตัวเลือกทั้งหมด พร้อมติดตั้งแกลเลอรีและปุ่มเพิ่มตะกร้า */
document.addEventListener('DOMContentLoaded', async () => {
  const productId = new URLSearchParams(location.search).get('id');
  const title = document.getElementById('productTitle');
  const addToCartButton = document.getElementById('addToCartButton');
  const actionMessage = document.getElementById('cartActionMessage');
  let product;

  /**
   * แสดงข้อความผิดพลาดในตำแหน่งชื่อสินค้าและปิดใช้งานปุ่มเพิ่มตะกร้า
   * @param {string} message ข้อความที่แจ้งผู้ใช้
   * @returns {void}
   * มีผลข้างเคียงแก้ข้อความใน DOM และปิดปุ่มซื้อเมื่อองค์ประกอบมีอยู่
   */
  function showError(message) {
    if (title) title.textContent = message;
    if (addToCartButton) addToCartButton.disabled = true;
  }

  if (!productId || !/^\d+$/.test(productId)) {
    showError('Product was not found.');
    return;
  }

  try {
    const result = await window.ChinprodApi.request(`/api/products/${encodeURIComponent(productId)}`);
    product = result.product;
    title.textContent = product.name;
    document.getElementById('productCategory').textContent = product.category;
    renderProductReference(product);
    document.getElementById('productCode').textContent = `PRODUCT CODE  ${product.code}`;
    document.getElementById('productDesc').textContent = product.description;
    document.getElementById('productDesc').hidden = !product.description;
    document.getElementById('materialSpec').textContent = product.material;
    product.sizeLabel = getProductSizeLabel(product);
    document.getElementById('sizeSpec').textContent = product.sizeLabel
      || (product.dimensions ? 'Refer to dimensions' : 'Not specified');
    document.getElementById('dimensionsSpec').textContent =
      window.ChinprodCatalogVariants.stripSizePrefix(product.dimensions) || 'Not specified';
    document.getElementById('weightSpec').textContent = `${product.weight}g`;
    document.getElementById('productPrice').innerHTML = `฿${product.price.toLocaleString('en-US', { minimumFractionDigits: 2 })} <span>THB</span>`;
    addToCartButton.disabled = false;

    try {
      const variantQuery = new URLSearchParams({
        search: product.name,
        category: product.category,
        limit: '100'
      });
      const result = await window.ChinprodApi.request(`/api/products?${variantQuery.toString()}`);
      renderProductColors(product, result.products);
      renderProductSizes(product, result.products);
    } catch (error) {
      const selectorStatus = document.getElementById('productColorSelectorStatus');
      selectorStatus.textContent = `Unable to load color options: ${error.message}`;
      selectorStatus.hidden = false;
    }

    const mainImage = document.getElementById('mainImg');
    const galleryContainer = document.getElementById('productGalleryThumbnails');
    const images = [...new Set([
      ...(Array.isArray(product.gallery) ? product.gallery : []),
      product.image,
      product.additionalImage
    /** คัดทิ้งค่ารูปที่ไม่ใช่สตริงหรือเป็นข้อความว่างก่อนสร้างชุดรูปที่ไม่ซ้ำ */
    ].filter((image) => typeof image === 'string' && image.trim()))];
    if (images.length === 0) images.push('/assets/product-placeholder.svg');
    product.image = images[0];
    mainImage.src = images[0];
    mainImage.alt = product.name;

    /** สร้างปุ่ม thumbnail สำหรับแต่ละภาพสินค้า */
    images.forEach((image, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'product-gallery-thumbnail';
      button.setAttribute('aria-label', `View product image ${index + 1}`);
      button.setAttribute('aria-pressed', String(index === 0));

      const thumbnail = document.createElement('img');
      thumbnail.src = image;
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      thumbnail.decoding = 'async';
      button.append(thumbnail);
      /** สลับภาพหลักและอัปเดตสถานะ aria-pressed ของ thumbnail ทั้งหมด */
      button.addEventListener('click', () => {
        mainImage.src = image;
        mainImage.alt = `${product.name}, image ${index + 1}`;
        /** ทำเครื่องหมายเฉพาะ thumbnail ของภาพที่กำลังแสดง */
        galleryContainer.querySelectorAll('.product-gallery-thumbnail').forEach((item, itemIndex) => {
          item.setAttribute('aria-pressed', String(itemIndex === index));
        });
      });
      galleryContainer.append(button);
    });
    document.title = `CHINPROD | ${product.name}`;
  } catch (error) {
    showError(error.message);
    return;
  }

  /** เพิ่มสินค้ารุ่นปัจจุบันลงตะกร้าและแสดงสถานะสำเร็จหรือข้อผิดพลาด */
  addToCartButton.addEventListener('click', () => {
    try {
      window.ChinprodCart.add(product);
      actionMessage.textContent = `${product.name} added to your cart.`;
      actionMessage.setAttribute('role', 'status');
    } catch (error) {
      actionMessage.textContent = error.message;
      actionMessage.setAttribute('role', 'alert');
    }
  });
});
