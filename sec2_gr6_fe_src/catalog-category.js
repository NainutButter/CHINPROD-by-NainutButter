/** ตั้งค่าหน้าหมวดหมู่ โหลดสินค้า และผูกตัวควบคุมการเรียงลำดับ/เปลี่ยนหน้าเมื่อ DOM พร้อม */
document.addEventListener('DOMContentLoaded', () => {
  const grid = document.getElementById('productGrid');
  const pagination = document.getElementById('pagination');
  const sortSelect = document.getElementById('sortSelect');
  const cartBadge = document.getElementById('cartCount');
  const path = location.pathname.toLowerCase();
  const category = path.includes('bracelet')
    ? 'Bracelets'
    : path.includes('necklace') ? 'Necklaces' : 'Earrings';
  const pageSize = 12;
  let page = 1;

  /**
   * แปลงอักขระพิเศษเป็น HTML entities ก่อนนำค่าจากสินค้าไปประกอบ markup
   * @param {*} value ค่าที่ต้องแสดงใน HTML
   * @returns {string} ข้อความที่ escape แล้ว
   */
  function escapeHtml(value) {
    /** แปลงอักขระ HTML แต่ละตัวเป็น entity ที่ปลอดภัยต่อการแทรกใน markup */
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  /**
   * อ่านจำนวนสินค้าที่เก็บไว้และปรับ badge ตะกร้าให้ตรงกับข้อมูลปัจจุบัน
   * @returns {void}
   * มีผลข้างเคียงอัปเดตข้อความและสถานะซ่อน/แสดง badge; ซ่อน badge หากอ่านตะกร้าไม่ได้
   */
  function updateCartBadge() {
    try {
      /** รวมจำนวนสินค้าทุกบรรทัดเพื่อแสดงยอดชิ้น ไม่ใช่จำนวนชนิดสินค้า */
      const count = window.ChinprodCart.read().reduce((sum, item) => sum + Number(item.quantity || 0), 0);
      cartBadge.textContent = String(count);
      cartBadge.hidden = count === 0;
    } catch (error) {
      cartBadge.hidden = true;
    }
  }

  /**
   * วาดการ์ดสินค้าของหน้าปัจจุบันลงในกริด หรือแสดงข้อความเมื่อไม่มีรายการ
   * @param {Array<object>} products สินค้าที่ต้องแสดง
   * @returns {void}
   * มีผลข้างเคียงแทนที่ innerHTML ของกริด โดย escape ค่าข้อความจากข้อมูลสินค้า
   */
  function render(products) {
    /** สร้างการ์ดที่ปลอดภัยสำหรับสินค้าแต่ละรายการพร้อมลิงก์ไปหน้ารายละเอียด */
    grid.innerHTML = products.length ? products.map((product) => `
      <a class="product-card" href="/chinprod_product_checkout/product-detail.html?id=${encodeURIComponent(product.id)}">
        <div class="product-image">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" decoding="async">
        </div>
        <h3 class="product-name">${escapeHtml(product.name)}</h3>
        <div class="product-meta">
          <span class="product-material" title="${escapeHtml(product.material)}">${escapeHtml(product.material)}</span>
          <span class="product-price">฿${Number(product.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
        </div>
      </a>
    `).join('') : '<p>No products found in this category.</p>';
  }

  /**
   * สร้างปุ่มเปลี่ยนหน้าให้สอดคล้องกับหน้าปัจจุบันและจำนวนหน้าจาก API
   * @param {object} data ข้อมูล pagination ซึ่งมีจำนวนหน้าทั้งหมด
   * @returns {void}
   * มีผลข้างเคียงอัปเดต markup ของตัวควบคุม pagination
   */
  function renderPagination(data) {
    if (!data || data.pages < 2) {
      pagination.innerHTML = '';
      return;
    }
    let html = `<button type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''}>&lt;</button>`;
    for (let index = 1; index <= data.pages; index += 1) {
      html += `<button type="button" class="${index === page ? 'active' : ''}" data-page="${index}">${index}</button>`;
    }
    html += `<button type="button" data-page="${page + 1}" ${page === data.pages ? 'disabled' : ''}>&gt;</button>`;
    pagination.innerHTML = html;
  }

  /**
   * โหลดสินค้าในหมวดหมู่พร้อมเงื่อนไขการเรียง จัดกลุ่มตัวเลือก และแสดงหน้าปัจจุบัน
   * @returns {Promise<void>}
   * มีผลข้างเคียงเรียก API และแก้ DOM; แสดงข้อผิดพลาดในกริดและคืน aria-busy เสมอ
   */
  async function load() {
    grid.setAttribute('aria-busy', 'true');
    try {
      const params = new URLSearchParams({
        category,
        page: '1',
        limit: '100',
        sort: sortSelect.value === 'price-asc'
          ? 'price-low'
          : sortSelect.value === 'price-desc' ? 'price-high' : 'newest'
      });
      const result = await window.ChinprodApi.request(`/api/products?${params}`);
      const uniqueProducts = window.ChinprodCatalogVariants.uniqueListingProducts(result.products);
      const currentPage = window.ChinprodCatalogVariants.paginate(uniqueProducts, page, pageSize);
      render(currentPage.products);
      renderPagination(currentPage.pagination);
    } catch (error) {
      grid.textContent = error.message;
    } finally {
      grid.removeAttribute('aria-busy');
    }
  }

  /** จัดการคลิกปุ่ม pagination ตรวจสถานะปุ่ม เปลี่ยนหน้า โหลดข้อมูล และเลื่อนตำแหน่งหน้า */
  pagination.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button || button.disabled) return;
    page = Number(button.dataset.page);
    load();
    window.scrollTo({ top: 480, behavior: 'smooth' });
  });
  /** เริ่มเรียงจากหน้าแรกใหม่เมื่อผู้ใช้เปลี่ยนตัวเลือกการเรียง */
  sortSelect.addEventListener('change', () => { page = 1; load(); });
  /** ผูกการนำทางของปุ่มค้นหาและบัญชีในเมนูส่วนหัว */
  document.querySelectorAll('.nav-icons button').forEach((button) => {
    /** ส่งปุ่มที่กดไปยังหน้าที่สัมพันธ์กับ aria-label ของปุ่ม */
    button.addEventListener('click', () => {
      const label = button.getAttribute('aria-label');
      if (label === 'Search') location.href = '/chinprod-advanced-search-updated/chinprod-advanced-search/index.html';
      if (label === 'Account') location.href = '/chinprod_page/signin.html';
    });
  });

  window.addEventListener('chinprod:cart-updated', updateCartBadge);

  updateCartBadge();
  load();
});
