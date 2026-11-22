document.addEventListener('DOMContentLoaded', () => {
  const grid = document.querySelector('.product-grid');
  const pagination = document.querySelector('.pagination');
  const category = new URLSearchParams(location.search).get('category') || '';
  const sort = document.getElementById('productSort');
  let page = 1;
  const pageSize = 12;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function render(products) {
    if (!products.length) {
      grid.innerHTML = '<p class="catalog-message">No products match this category.</p>';
      return;
    }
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

  async function loadProducts() {
    grid.setAttribute('aria-busy', 'true');
    try {
      const params = new URLSearchParams({ page: String(page), limit: String(pageSize) });
      if (category) params.set('category', category);
      if (sort && sort.value) params.set('sort', sort.value);
      const result = await window.ChinprodApi.request(`/api/products?${params}`);
      render(result.products);
      renderPagination(result.pagination);
    } catch (error) {
      grid.innerHTML = `<p class="catalog-message">${escapeHtml(error.message)}</p>`;
    } finally {
      grid.removeAttribute('aria-busy');
    }
  }

  if (pagination) {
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
  if (sort) sort.addEventListener('change', () => { page = 1; loadProducts(); });
  loadProducts();
});
