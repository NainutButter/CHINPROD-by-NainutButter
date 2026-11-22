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

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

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

  async function load() {
    const params = new URLSearchParams({
      page: String(page),
      limit: String(pageSize),
      sort: sortBy.value
    });
    for (const [key, value] of Object.entries(filters)) {
      if (value) params.set(key, value);
    }
    productGrid.setAttribute('aria-busy', 'true');
    try {
      const result = await window.ChinprodApi.request(`/api/products?${params}`);
      const { products, pagination: pageData } = result;
      itemCount.textContent = `( ${pageData.total} items )`;
      emptyState.hidden = pageData.total > 0;
      productGrid.innerHTML = products.map(renderProduct).join('');
      renderPagination(pageData.pages);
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

  form.addEventListener('reset', () => {
    setTimeout(() => {
      validationMessage.textContent = '';
      filters = {};
      page = 1;
      load();
    }, 0);
  });
  sortBy.addEventListener('change', () => { page = 1; load(); });
  pagination.addEventListener('click', (event) => {
    const button = event.target.closest('button[data-page]');
    if (!button || button.disabled) return;
    page = Number(button.dataset.page);
    load();
    document.querySelector('.results-section').scrollIntoView({ behavior: 'smooth' });
  });
  document.querySelectorAll('.header-actions .icon-button').forEach((button) => {
    button.addEventListener('click', () => {
      const label = button.getAttribute('aria-label');
      if (label === 'Search') document.getElementById('productName').focus();
      if (label === 'Account') location.href = '/chinprod_page/signin.html';
    });
  });

  load();
});
