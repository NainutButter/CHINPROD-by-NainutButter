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

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function updateCartBadge() {
    try {
      const count = window.ChinprodCart.read().reduce((sum, item) => sum + Number(item.quantity || 0), 0);
      cartBadge.textContent = String(count);
      cartBadge.hidden = count === 0;
    } catch (error) {
      cartBadge.hidden = true;
    }
  }

  function render(products) {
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

  async function load() {
    grid.setAttribute('aria-busy', 'true');
    try {
      const params = new URLSearchParams({
        category,
        page: String(page),
        limit: String(pageSize),
        sort: sortSelect.value === 'price-asc'
          ? 'price-low'
          : sortSelect.value === 'price-desc' ? 'price-high' : 'newest'
      });
      const result = await window.ChinprodApi.request(`/api/products?${params}`);
      render(result.products);
      renderPagination(result.pagination);
    } catch (error) {
      grid.textContent = error.message;
    } finally {
      grid.removeAttribute('aria-busy');
    }
  }

  pagination.addEventListener('click', (event) => {
    const button = event.target.closest('[data-page]');
    if (!button || button.disabled) return;
    page = Number(button.dataset.page);
    load();
    window.scrollTo({ top: 480, behavior: 'smooth' });
  });
  sortSelect.addEventListener('change', () => { page = 1; load(); });
  document.querySelectorAll('.nav-icons button').forEach((button) => {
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
