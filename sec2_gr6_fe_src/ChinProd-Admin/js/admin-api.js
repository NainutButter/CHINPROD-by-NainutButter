(function () {
  const api = window.ChinprodApi;

  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      .replace(/[&<>"']/g, (character) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[character]));
  }

  function reportError(error) {
    showToast(error.message || 'The request could not be completed.');
  }

  async function fetchAdminProducts() {
    const result = await api.request('/api/admin/products');
    productsData = result.products.map((product) => ({
      id: product.id,
      code: product.code,
      name: product.name,
      category: product.category,
      material: product.material,
      size: product.size === null ? '' : ['S', 'M', 'L', 'XL'][product.size - 1],
      weight: product.weight,
      price: product.price,
      dimensions: product.dimensions,
      description: product.description,
      image: product.image,
      additionalImage: product.additionalImage
    }));
    filteredProducts = productsData.slice();
    return productsData;
  }

  async function fetchAdmins() {
    const result = await api.request('/api/admin/admins');
    adminsData = result.admins;
    filteredAdmins = adminsData.slice();
    return adminsData;
  }

  async function fetchMembers() {
    const result = await api.request('/api/admin/members');
    membersData = result.members;
    filteredMembers = membersData.slice();
    return membersData;
  }

  function renderProducts() {
    const tbody = document.getElementById('product-table-body');
    if (!tbody) return;
    const rows = getTablePageItems('products', filteredProducts);
    renderTablePagination('products', filteredProducts.length);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td class="empty-state-cell" colspan="6">No products match your search criteria.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map((item) => `
      <tr>
        <td><strong>${escapeHtml(item.code)}</strong></td>
        <td><figure class="product-thumb-figure"><img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="product-thumb-img"></figure></td>
        <td>${escapeHtml(item.name)}</td>
        <td>${escapeHtml(item.category)}</td>
        <td>${formatTHB(item.price)}</td>
        <td>${createActionButtonsHTML(
          'Edit Product', `openEditProductModal(${item.id})`,
          'Delete Product', `requestDeleteProduct(${item.id})`
        )}</td>
      </tr>
    `).join('');
  }

  function renderAdmins() {
    const tbody = document.getElementById('admin-table-body');
    if (!tbody) return;
    const rows = getTablePageItems('admins', filteredAdmins);
    renderTablePagination('admins', filteredAdmins.length);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td class="empty-state-cell" colspan="6">No administrator accounts found.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map((item) => `
      <tr>
        <td><strong>${escapeHtml(item.id)}</strong></td>
        <td>${escapeHtml(item.username)}</td>
        <td>${escapeHtml(`${item.firstName} ${item.lastName}`)}</td>
        <td>${escapeHtml(item.email)}</td>
        <td><span class="status-badge ${item.status === 'Active' ? 'active' : 'inactive'}">${escapeHtml(item.status)}</span></td>
        <td>${createActionButtonsHTML(
          'Edit Admin Account', `openEditAdminModal('${item.id}')`,
          'Delete Admin Account', `requestDeleteAdmin('${item.id}')`
        )}</td>
      </tr>
    `).join('');
  }

  function renderMembers() {
    const tbody = document.getElementById('member-table-body');
    if (!tbody) return;
    const rows = getTablePageItems('members', filteredMembers);
    renderTablePagination('members', filteredMembers.length);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td class="empty-state-cell" colspan="7">No member accounts found.</td></tr>';
      return;
    }
    tbody.innerHTML = rows.map((item) => `
      <tr>
        <td><strong>${escapeHtml(item.id)}</strong></td>
        <td>${escapeHtml(item.username)}</td>
        <td>${escapeHtml(`${item.firstName} ${item.lastName}`)}</td>
        <td>${escapeHtml(item.email)}</td>
        <td><span class="status-badge ${item.status === 'Active' ? 'active' : 'inactive'}">${escapeHtml(item.status)}</span></td>
        <td>${createActionButtonsHTML(
          'Edit Member Account', `openEditMemberModal('${item.id}')`,
          'Deactivate Member Account', `requestDeleteMember('${item.id}')`
        )}</td>
      </tr>
    `).join('');
  }

  function filterProducts() {
    const code = (document.getElementById('search-prod-code')?.value || '').trim().toLowerCase();
    const name = (document.getElementById('search-prod-name')?.value || '').trim().toLowerCase();
    const category = document.getElementById('search-prod-category')?.value || '';
    const minValue = document.getElementById('search-prod-min-price')?.value || '';
    const maxValue = document.getElementById('search-prod-max-price')?.value || '';
    const materials = getSelectedMaterials('search-prod-material').map((item) => item.toLowerCase());
    const min = minValue === '' ? null : Number(minValue);
    const max = maxValue === '' ? null : Number(maxValue);
    if (min !== null && max !== null && min > max) {
      showToast('Minimum price must not be greater than maximum price.');
      return;
    }
    filteredProducts = productsData.filter((product) => (
      (!code || product.code.toLowerCase().includes(code))
      && (!name || product.name.toLowerCase().includes(name))
      && (!category || product.category === category)
      && (!materials.length || materials.every((material) => product.material.toLowerCase().includes(material)))
      && (min === null || product.price >= min)
      && (max === null || product.price <= max)
    ));
    currentTablePages.products = 1;
    renderProducts();
  }

  function filterAccounts(items, prefix) {
    const id = (document.getElementById(`search-${prefix}-id`)?.value || '').trim().toLowerCase();
    const username = (document.getElementById(`search-${prefix}-username`)?.value || '').trim().toLowerCase();
    const name = (document.getElementById(`search-${prefix}-fullname`)?.value || '').trim().toLowerCase();
    const email = (document.getElementById(`search-${prefix}-email`)?.value || '').trim().toLowerCase();
    const status = document.getElementById(`search-${prefix}-status`)?.value || '';
    return items.filter((item) => (
      (!id || item.id.toLowerCase().includes(id))
      && (!username || item.username.toLowerCase().includes(username))
      && (!name || `${item.firstName} ${item.lastName}`.toLowerCase().includes(name))
      && (!email || item.email.toLowerCase().includes(email))
      && (!status || item.status === status)
    ));
  }

  function productPayload(prefix, id) {
    const materials = getSelectedMaterials(`${prefix}-prod-material`);
    const selectedImages = selectedProductImages[prefix === 'add' ? 'add' : 'edit'];
    const materialOther = document.getElementById(`${prefix}-prod-material-other`);
    const existing = id === undefined ? null : productsData.find((product) => Number(product.id) === Number(id));
    const selectedMaterialText = materials.join(', ');
    const material = [selectedMaterialText, materialOther ? materialOther.value.trim() : '']
      .filter(Boolean)
      .join(', ') || (existing ? existing.material : '');
    const payload = {
      code: document.getElementById(`${prefix}-prod-code`).value.trim(),
      name: document.getElementById(`${prefix}-prod-name`).value.trim(),
      category: document.getElementById(`${prefix}-prod-category`).value,
      material,
      size: document.getElementById(`${prefix}-prod-size`).value,
      weight: document.getElementById(`${prefix}-prod-weight`).value,
      price: document.getElementById(`${prefix}-prod-price`).value,
      dimensions: document.getElementById(`${prefix}-prod-dimensions`).value.trim(),
      description: document.getElementById(`${prefix}-prod-description`).value.trim()
    };
    if (selectedImages.image) payload.image = selectedImages.image;
    if (selectedImages.additionalImage) payload.additionalImage = selectedImages.additionalImage;
    if (id !== undefined) payload.id = id;
    return payload;
  }

  async function refreshProducts() {
    await fetchAdminProducts();
    currentTablePages.products = 1;
    renderProducts();
  }

  async function refreshAdmins() {
    await fetchAdmins();
    currentTablePages.admins = 1;
    renderAdmins();
  }

  async function refreshMembers() {
    await fetchMembers();
    currentTablePages.members = 1;
    renderMembers();
  }

  window.handleAdminLogin = async function (event) {
    event.preventDefault();
    const form = document.getElementById('admin-login-form');
    const button = form.querySelector('[type="submit"]');
    button.disabled = true;
    try {
      const result = await api.request('/api/admin/login', {
        method: 'POST',
        body: {
          username: document.getElementById('admin-login-username').value.trim(),
          password: document.getElementById('admin-login-password').value
        }
      });
      location.href = 'product-management.html';
      return result;
    } catch (error) {
      reportError(error);
    } finally {
      button.disabled = false;
    }
  };

  window.handleProductSearch = function (event) { event.preventDefault(); filterProducts(); };
  window.resetProductSearch = function () {
    document.getElementById('product-search-form')?.reset();
    filteredProducts = productsData.slice();
    currentTablePages.products = 1;
    renderProducts();
  };
  window.renderProductTable = renderProducts;
  window.submitAddProduct = async function (event) {
    event.preventDefault();
    try {
      const payload = productPayload('add');
      if (!payload.material) {
        showToast('Select or enter at least one material.');
        return;
      }
      await api.request('/api/admin/products', { method: 'POST', body: payload });
      closeModalById('add-product-modal');
      await refreshProducts();
      showToast('Product added successfully.');
    } catch (error) { reportError(error); }
  };
  window.openEditProductModal = function (id) {
    const product = productsData.find((item) => Number(item.id) === Number(id) || item.code === id);
    if (!product) return;
    document.getElementById('edit-prod-original-code').value = product.id;
    document.getElementById('edit-prod-code').value = product.code;
    document.getElementById('edit-prod-name').value = product.name;
    document.getElementById('edit-prod-category').value = product.category;
    refreshCustomSelect('edit-prod-category');
    setSelectedMaterials('edit-prod-material', product.material);
    const knownMaterials = getSelectedMaterials('edit-prod-material');
    const materialOther = document.getElementById('edit-prod-material-other');
    if (materialOther) {
      const remaining = product.material.split(',').map((item) => item.trim())
        .filter((item) => !knownMaterials.includes(item));
      materialOther.value = remaining.join(', ');
    }
    document.getElementById('edit-prod-size').value = product.size;
    refreshCustomSelect('edit-prod-size');
    document.getElementById('edit-prod-weight').value = product.weight;
    document.getElementById('edit-prod-price').value = product.price;
    document.getElementById('edit-prod-dimensions').value = product.dimensions;
    document.getElementById('edit-prod-description').value = product.description;
    selectedProductImages.edit.image = '';
    selectedProductImages.edit.additionalImage = '';
    const imagePreview = document.getElementById('edit-prod-img-preview');
    const additionalPreview = document.getElementById('edit-prod-add-img-preview');
    if (imagePreview) imagePreview.src = product.image;
    if (additionalPreview) additionalPreview.src = product.additionalImage;
    openModalById('edit-product-modal');
  };
  window.requestUpdateProduct = function (event) {
    event.preventDefault();
    openConfirmModal('Are you sure you want to <u>update</u> this product?', async function () {
      const id = document.getElementById('edit-prod-original-code').value;
      try {
        const payload = productPayload('edit', id);
        if (!payload.material) {
          showToast('Select or enter at least one material.');
          return;
        }
        await api.request(`/api/admin/products/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: payload
        });
        closeModalById('edit-product-modal');
        await refreshProducts();
        showToast('Product updated successfully.');
      } catch (error) { reportError(error); }
    });
  };
  window.requestDeleteProduct = function (id) {
    openConfirmModal('Are you sure you want to <u>delete</u> this product?', async function () {
      try {
        await api.request(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshProducts();
        showToast('Product deleted successfully.');
      } catch (error) { reportError(error); }
    });
  };

  window.handleAdminSearch = function (event) { event.preventDefault(); filteredAdmins = filterAccounts(adminsData, 'admin'); renderAdmins(); };
  window.resetAdminSearch = function () {
    document.getElementById('admin-search-form')?.reset();
    filteredAdmins = adminsData.slice();
    renderAdmins();
  };
  window.openAddAdminModal = function () {
    document.getElementById('add-admin-form')?.reset();
    openModalById('add-admin-modal');
  };
  window.submitAddAdmin = async function (event) {
    event.preventDefault();
    try {
      await api.request('/api/admin/admins', {
        method: 'POST',
        body: {
          username: document.getElementById('add-admin-username').value.trim(),
          password: document.getElementById('add-admin-password').value,
          firstName: document.getElementById('add-admin-fname').value.trim(),
          lastName: document.getElementById('add-admin-lname').value.trim(),
          email: document.getElementById('add-admin-email').value.trim(),
          phone: document.getElementById('add-admin-phone').value.trim(),
          status: document.getElementById('add-admin-status').value
        }
      });
      closeModalById('add-admin-modal');
      await refreshAdmins();
      showToast('Administrator account added successfully.');
    } catch (error) { reportError(error); }
  };
  window.openEditAdminModal = function (id) {
    const admin = adminsData.find((item) => item.id === id);
    if (!admin) return;
    document.getElementById('edit-admin-original-id').value = admin.id;
    document.getElementById('edit-admin-id').value = admin.id;
    document.getElementById('edit-admin-id').readOnly = true;
    document.getElementById('edit-admin-fname').value = admin.firstName;
    document.getElementById('edit-admin-lname').value = admin.lastName;
    document.getElementById('edit-admin-email').value = admin.email;
    document.getElementById('edit-admin-username').value = admin.username;
    document.getElementById('edit-admin-phone').value = admin.phone;
    document.getElementById('edit-admin-status').value = admin.status;
    refreshCustomSelect('edit-admin-status');
    openModalById('edit-admin-modal');
  };
  window.requestUpdateAdmin = function (event) {
    event.preventDefault();
    openConfirmModal('Are you sure you want to <u>update</u> this account?', async function () {
      const id = document.getElementById('edit-admin-original-id').value;
      try {
        await api.request(`/api/admin/admins/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: {
            firstName: document.getElementById('edit-admin-fname').value.trim(),
            lastName: document.getElementById('edit-admin-lname').value.trim(),
            email: document.getElementById('edit-admin-email').value.trim(),
            username: document.getElementById('edit-admin-username').value.trim(),
            phone: document.getElementById('edit-admin-phone').value.trim(),
            status: document.getElementById('edit-admin-status').value
          }
        });
        closeModalById('edit-admin-modal');
        await refreshAdmins();
        showToast('Administrator account updated.');
      } catch (error) { reportError(error); }
    });
  };
  window.requestDeleteAdmin = function (id) {
    openConfirmModal('Are you sure you want to deactivate this administrator?', async function () {
      try {
        await api.request(`/api/admin/admins/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshAdmins();
        showToast('Administrator account deactivated.');
      } catch (error) { reportError(error); }
    });
  };

  window.handleMemberSearch = function (event) { event.preventDefault(); filteredMembers = filterAccounts(membersData, 'member'); renderMembers(); };
  window.resetMemberSearch = function () {
    document.getElementById('member-search-form')?.reset();
    filteredMembers = membersData.slice();
    renderMembers();
  };
  window.openEditMemberModal = function (id) {
    const member = membersData.find((item) => item.id === id);
    if (!member) return;
    document.getElementById('edit-member-original-id').value = member.id;
    document.getElementById('edit-member-id').value = member.id;
    document.getElementById('edit-member-id').readOnly = true;
    document.getElementById('edit-member-fname').value = member.firstName;
    document.getElementById('edit-member-lname').value = member.lastName;
    document.getElementById('edit-member-username').value = member.username;
    document.getElementById('edit-member-email').value = member.email;
    document.getElementById('edit-member-phone').value = member.phone;
    document.getElementById('edit-member-regdate').value = member.registeredDate || '';
    document.getElementById('edit-member-status').value = member.status;
    document.getElementById('edit-member-address').value = member.address;
    refreshCustomSelect('edit-member-status');
    openModalById('edit-member-modal');
  };
  window.requestUpdateMember = function (event) {
    event.preventDefault();
    openConfirmModal('Are you sure you want to <u>update</u> this account?', async function () {
      const id = document.getElementById('edit-member-original-id').value;
      try {
        await api.request(`/api/admin/members/${encodeURIComponent(id)}`, {
          method: 'PATCH',
          body: {
            firstName: document.getElementById('edit-member-fname').value.trim(),
            lastName: document.getElementById('edit-member-lname').value.trim(),
            username: document.getElementById('edit-member-username').value.trim(),
            email: document.getElementById('edit-member-email').value.trim(),
            phone: document.getElementById('edit-member-phone').value.trim(),
            status: document.getElementById('edit-member-status').value,
            address: document.getElementById('edit-member-address').value.trim()
          }
        });
        closeModalById('edit-member-modal');
        await refreshMembers();
        showToast('Member account updated.');
      } catch (error) { reportError(error); }
    });
  };
  window.requestDeleteMember = function (id) {
    openConfirmModal('Are you sure you want to deactivate this member account?', async function () {
      try {
        await api.request(`/api/admin/members/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshMembers();
        showToast('Member account deactivated.');
      } catch (error) { reportError(error); }
    });
  };

  document.addEventListener('DOMContentLoaded', async function () {
    if (location.pathname.toLowerCase().endsWith('/login-admin.html')) return;
    try {
      const result = await api.request('/api/admin/me');
      const label = document.getElementById('current-admin-name');
      if (label) label.textContent = `${result.admin.firstName} ${result.admin.lastName}`;
      const pageLoads = [];
      if (document.getElementById('product-table-body')) pageLoads.push(refreshProducts());
      if (document.getElementById('admin-table-body')) pageLoads.push(refreshAdmins());
      if (document.getElementById('member-table-body')) pageLoads.push(refreshMembers());
      await Promise.all(pageLoads);
    } catch (error) {
      if (error.status === 401) {
        location.href = 'login-admin.html';
        return;
      }
      reportError(error);
    }
  });

  document.addEventListener('click', async function (event) {
    const logout = event.target.closest('.sidebar-logout-btn');
    if (!logout) return;
    event.preventDefault();
    try {
      await api.request('/api/admin/logout', { method: 'POST', body: {} });
      location.href = 'login-admin.html';
    } catch (error) { reportError(error); }
  });

}());
