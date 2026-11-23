/** ผูกฟอร์มค้นหาและโหลดผลลัพธ์พร้อม pagination หลัง DOM ถูกสร้างครบแล้ว */
document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('searchForm');
  const itemCount = document.getElementById('itemCount');
  const emptyState = document.getElementById('emptyState');
  const validationMessage = document.getElementById('validationMessage');
  const productGrid = document.getElementById('productGrid');
  const pagination = document.getElementById('pagination');
  const sortBy = document.getElementById('sortBy');
  const pageSize = 6;
  let page = 1;
  let filters = {};

  /**
   * Escape อักขระ HTML ในค่าที่มาจากข้อมูลสินค้า
   * @param {*} value ค่าที่ต้องการนำไปแสดงใน markup
   * @returns {string} ข้อความที่แทนอักขระพิเศษด้วย HTML entities
   */
  function escapeHtml(value) {
    /** แทนที่อักขระ HTML ทีละตัวเพื่อป้องกันการแปลความหมายเป็น markup */
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  /**
   * สร้าง markup การ์ดสินค้าและลิงก์ไปหน้ารายละเอียด
   * @param {object} product สินค้าที่มี id, image, name, material และ price
   * @returns {string} HTML ของการ์ดซึ่ง escape ข้อความสินค้าแล้ว
   */
  function renderProduct(product) {
    return `
      <a class="product-card" href="/chinprod_product_checkout/product-detail.html?id=${encodeURIComponent(product.id)}">
        <div class="product-image">
          <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" decoding="async">
        </div>
        <h3 class="product-name">${escapeHtml(product.name)}</h3>
        <div class="product-meta">
          <span class="product-material">${escapeHtml(product.material)}</span>
          <span class="product-price">฿${Number(product.price).toLocaleString('en-US', { minimumFractionDigits: 2 })}</span>
        </div>
      </a>`;
  }

  /**
   * ขอผลค้นหาจาก API ตาม filters ปัจจุบัน แล้วแสดงจำนวน สถานะว่าง และหน้ารายการ
   * @returns {Promise<void>}
   * มีผลข้างเคียงเรียก API และแก้ DOM; แสดงข้อผิดพลาดใน empty state และล้าง aria-busy เสมอ
   */
  async function load() {
    const params = new URLSearchParams({
      page: '1',
      limit: '100',
      sort: sortBy.value
    });
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value);
    }
    productGrid.setAttribute('aria-busy', 'true');
    try {
      const result = await window.ChinprodApi.request(`/api/products?${params}`);
      const uniqueProducts = window.ChinprodCatalogVariants.uniqueListingProducts(result.products);
      const currentPage = window.ChinprodCatalogVariants.paginate(uniqueProducts, page, pageSize);
      itemCount.textContent = `( ${currentPage.pagination.total} items )`;
      emptyState.hidden = currentPage.pagination.total > 0;
      productGrid.innerHTML = currentPage.products.map(renderProduct).join('');
      renderPagination(currentPage.pagination.pages);
    } catch (error) {
      itemCount.textContent = '';
      emptyState.hidden = false;
      emptyState.querySelector('h3').textContent = 'Could not load products';
      emptyState.querySelector('p').textContent = error.message;
      productGrid.innerHTML = '';
      pagination.innerHTML = '';
    } finally {
      productGrid.removeAttribute('aria-busy');
    }
  }

  /**
   * วาดปุ่มแบ่งหน้าตามจำนวนหน้าทั้งหมดและหน้าปัจจุบัน
   * @param {number} totalPages จำนวนหน้าที่มีผลลัพธ์
   * @returns {void}
   * มีผลข้างเคียงแทนที่ markup ของ pagination
   */
  function renderPagination(totalPages) {
    if (totalPages <= 0) {
      pagination.innerHTML = '';
      return;
    }
    let html = `<button type="button" data-page="${page - 1}" ${page === 1 ? 'disabled' : ''} aria-label="Previous page">&lt;</button>`;
    for (let index = 1; index <= totalPages; index += 1) {
      html += `<button type="button" class="page-btn ${index === page ? 'active' : ''}" data-page="${index}">${index}</button>`;
    }
    html += `<button type="button" data-page="${page + 1}" ${page === totalPages ? 'disabled' : ''} aria-label="Next page">&gt;</button>`;
    pagination.innerHTML = html;
  }

  /** ตรวจสอบช่วงราคา เก็บค่าฟิลเตอร์จากฟอร์ม และโหลดผลใหม่จากหน้าแรก */
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    validationMessage.textContent = '';
    const minimum = document.getElementById('minPrice').value;
    const maximum = document.getElementById('maxPrice').value;
    if (minimum && maximum && Number(minimum) > Number(maximum)) {
      validationMessage.textContent = 'Minimum price must not be greater than maximum price.';
      document.getElementById('minPrice').focus();
      return;
    }
    filters = {
      search: document.getElementById('productName').value.trim(),
      category: document.getElementById('category').value,
      material: document.getElementById('material').value,
      minPrice: minimum,
      maxPrice: maximum
    };
    page = 1;
    load();
  });

  /** ล้างฟิลเตอร์และโหลดรายการใหม่หลังเบราว์เซ็ตค่าฟอร์มกลับเป็นค่าเริ่มต้น */
  form.addEventListener('reset', () => {
    /** รอให้การ reset ค่า input เสร็จก่อนล้างสถานะและเรียก API */
    setTimeout(() => {
      validationMessage.textContent = '';
      filters = {};
      page = 1;
      load();
    }, 0);
  });
  /** เริ่ม pagination ใหม่จากหน้าแรกทุกครั้งที่เปลี่ยนลำดับการเรียง */
  sortBy.addEventListener('change', () => { page = 1; load(); });
  /** อ่านหมายเลขหน้าจากปุ่ม โหลดหน้าใหม่ และเลื่อนผลลัพธ์เข้าสู่มุมมอง */
  pagination.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-page]');
    if (!button || button.disabled) return;
    page = Number(button.dataset.page);
    load();
    document.querySelector('.results-section').scrollIntoView({ behavior: 'smooth' });
  });
  /** ผูกปุ่มค้นหาและบัญชีในส่วนหัวให้โฟกัสช่องค้นหาหรือเปิดหน้าเข้าสู่ระบบ */
  document.querySelectorAll('.header-actions .icon-button').forEach((button) => {
    /** ดำเนินการนำทางตาม aria-label ของปุ่มที่ผู้ใช้เลือก */
    button.addEventListener('click', () => {
      const label = button.getAttribute('aria-label');
      if (label === 'Search') document.getElementById('productName').focus();
      if (label === 'Account') location.href = '/chinprod_page/signin.html';
    });
  });

  load();
});
