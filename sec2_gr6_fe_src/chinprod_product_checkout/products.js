/** เริ่มการแสดงรายการสินค้าตามหมวดหมู่และตัวเลือกเรียงลำดับเมื่อ DOM พร้อม */
document.addEventListener('DOMContentLoaded', () => {
  const grid = document.querySelector('.product-grid');
  const pagination = document.querySelector('.pagination');
  const category = new URLSearchParams(location.search).get('category') || '';
  const sort = document.getElementById('productSort');
  let page = 1;
  const pageSize = 12;

  /**
   * Escape อักขระ HTML ในข้อมูลที่นำไปสร้างรายการสินค้า
   * @param {*} value ค่าข้อความจากข้อมูลสินค้า
   * @returns {string} ข้อความที่แทนอักขระพิเศษด้วย HTML entities
   */
  function escapeHtml(value) {
    /** แปลงอักขระ HTML ที่อาจทำให้เกิด markup ให้เป็น entity */
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  /**
   * วาดสินค้าในกริด หรือแสดงสถานะว่างเมื่อไม่มีผลลัพธ์
   * @param {Array<object>} products รายการสินค้าของหน้าปัจจุบัน
   * @returns {void}
   * มีผลข้างเคียงแทนที่เนื้อหา DOM ของกริด
   */
  function render(products) {
    if (!products.length) {
      grid.innerHTML = '<p class="catalog-message">No products match this category.</p>';
      return;
    }
    /** สร้างการ์ดพร้อมลิงก์ รูป และข้อมูลที่ escape แล้วสำหรับสินค้าแต่ละรายการ */
    grid.innerHTML = products.map((product) => `
      <a href="product-detail.html?id=${encodeURIComponent(product.id)}" class="product-card">
        <div class="product-image-container">
          <span class="product-badge"></span>
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" class="product-image" loading="lazy" decoding="async">
        </div>
        <div class="product-name">${escapeHtml(product.name)}</div>
        <div class="product-info-row">
          <span>${escapeHtml(product.material)}</span>
          <span class="product-price">฿${Number(product.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
        </div>
      </a>
    `).join('');
  }

  /**
   * สร้างปุ่ม pagination ตามข้อมูลหน้าจาก API โดยทำเครื่องหมายหน้าปัจจุบัน
   * @param {object} paginationData ข้อมูลแบ่งหน้าที่มีจำนวนหน้าทั้งหมด
   * @returns {void}
   * มีผลข้างเคียงแก้ markup ของตัวควบคุม pagination
   */
  function renderPagination(paginationData) {
    if (!paginationData || paginationData.pages < 2) {
      pagination.innerHTML = '';
      return;
    }
    const pages = [];
    for (let current = 1; current <= paginationData.pages; current += 1) {
      const active = current === page;
      pages.push(`<button type="button"${active ? ' class="active" aria-current="page"' : ''} aria-label="Page ${current}" data-page="${current}">${current}</button>`);
    }
    pagination.innerHTML = `<button type="button" aria-label="Previous page" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''}>&lt;</button>${pages.join('')}<button type="button" aria-label="Next page" data-page="${page + 1}" ${page === paginationData.pages ? 'disabled' : ''}>&gt;</button>`;
  }

  /**
   * โหลดรายการสินค้า จัดการสี/ตัวเลือกซ้ำ แบ่งหน้า และแสดงผลหรือข้อผิดพลาด
   * @returns {Promise<void>}
   * มีผลข้างเคียงเรียก API และแก้ DOM; คืน aria-busy เป็นสถานะปกติในทุกกรณี
   */
  async function loadProducts() {
    grid.setAttribute('aria-busy', 'true');
    try {
      const params = new URLSearchParams({ page: '1', limit: '100' });
      if (category) params.set('category', category);
      if (sort && sort.value) params.set('sort', sort.value);
      const result = await window.ChinprodApi.request(`/api/products?${params}`);
      const uniqueProducts = window.ChinprodCatalogVariants.uniqueListingProducts(result.products);
      const currentPage = window.ChinprodCatalogVariants.paginate(uniqueProducts, page, pageSize);
      render(currentPage.products);
      renderPagination(currentPage.pagination);
    } catch (error) {
      grid.innerHTML = `<p class="catalog-message">${escapeHtml(error.message)}</p>`;
    } finally {
      grid.removeAttribute('aria-busy');
    }
  }

  if (pagination) {
    /** เปลี่ยนหน้าตามปุ่มที่คลิกและเลื่อนหน้ากลับด้านบนเมื่อหมายเลขหน้าถูกต้อง */
    pagination.addEventListener('click', (event) => {
      const button = event.target.closest('[data-page]');
      if (!button || button.disabled) return;
      const next = Number(button.dataset.page);
      if (Number.isSafeInteger(next) && next > 0) {
        page = next;
        loadProducts();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    });
  }
  /** เริ่มโหลดจากหน้าแรกใหม่เมื่อเลือกการเรียงลำดับแบบอื่น */
  if (sort) sort.addEventListener('change', () => { page = 1; loadProducts(); });
  loadProducts();
});
