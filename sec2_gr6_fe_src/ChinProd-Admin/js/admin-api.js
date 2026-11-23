/** เชื่อมส่วนจัดการหลังบ้านกับ API และเผยแพร่ handler ให้หน้า admin เรียกใช้ */
(function () {
  const api = window.ChinprodApi;

  /**
   * Escape ข้อความเพื่อป้องกันอักขระข้อมูลถูกตีความเป็น HTML
   * @param {*} value ค่าที่ต้องการแสดง
   * @returns {string} ข้อความที่แทนอักขระ HTML สำคัญด้วย entities
   */
  function escapeHtml(value) {
    return String(value === null || value === undefined ? '' : value)
      /** แปลงอักขระอันตรายทีละตัว โดยคงค่าอื่นไว้ตามเดิม */
      .replace(/[&<>"']/g, (character) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
      }[character]));
  }

  /**
   * แสดงข้อความผิดพลาดใน toast โดยใช้ข้อความสำรองเมื่อ error ไม่มีรายละเอียด
   * @param {Error} error ข้อผิดพลาดที่เกิดจาก API หรือการทำงานของหน้า
   * @returns {void}
   * มีผลข้างเคียงเรียก showToast เพื่อแจ้งข้อความให้ผู้ดูแลระบบทราบ
   */
  function reportError(error) {
    showToast(error.message || 'The request could not be completed.');
  }

  /**
   * โหลดสินค้าในระบบหลังบ้านและแปลงข้อมูลให้ตรงกับรูปแบบที่ตาราง/ฟอร์มใช้
   * @returns {Promise<Array<object>>} รายการสินค้าที่โหลดแล้ว
   * มีผลข้างเคียงอัปเดต productsData และ filteredProducts
   */
  async function fetchAdminProducts() {
    const result = await api.request('/api/admin/products');
    /** แปลงฟิลด์ API และรหัสขนาดให้เป็นรูปแบบที่ส่วนติดต่อผู้ใช้ใช้ */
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

  /**
   * โหลดบัญชีผู้ดูแลจาก API และตั้งค่ารายการข้อมูล/ผลค้นหาเริ่มต้น
   * @returns {Promise<Array<object>>} รายการผู้ดูแลระบบ
   * มีผลข้างเคียงอัปเดต adminsData และ filteredAdmins
   */
  async function fetchAdmins() {
    const result = await api.request('/api/admin/admins');
    adminsData = result.admins;
    filteredAdmins = adminsData.slice();
    return adminsData;
  }

  /**
   * โหลดบัญชีสมาชิกจาก API และตั้งค่ารายการข้อมูล/ผลค้นหาเริ่มต้น
   * @returns {Promise<Array<object>>} รายการสมาชิก
   * มีผลข้างเคียงอัปเดต membersData และ filteredMembers
   */
  async function fetchMembers() {
    const result = await api.request('/api/admin/members');
    membersData = result.members;
    filteredMembers = membersData.slice();
    return membersData;
  }

  /**
   * แสดงข้อมูลสินค้าหน้าปัจจุบันในตาราง พร้อมปุ่มจัดการและสถานะผลลัพธ์ว่าง
   * @returns {void}
   * มีผลข้างเคียงเขียนแถวใน DOM และอัปเดต pagination; ไม่ทำอะไรเมื่อไม่มีตาราง
   */
  function renderProducts() {
    const tbody = document.getElementById('product-table-body');
    if (!tbody) return;
    const rows = getTablePageItems('products', filteredProducts);
    renderTablePagination('products', filteredProducts.length);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td class="empty-state-cell" colspan="6">No products match your search criteria.</td></tr>';
      return;
    }
    /** สร้างแถวสินค้าพร้อมข้อมูลที่ escape แล้วและปุ่มแก้ไข/ลบ */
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

  /**
   * วาดบัญชีผู้ดูแลในตารางตามหน้าปัจจุบัน รวมสถานะและปุ่มจัดการ
   * @returns {void}
   * มีผลข้างเคียงเขียน DOM และ pagination; ไม่ทำอะไรเมื่อไม่มีตาราง
   */
  function renderAdmins() {
    const tbody = document.getElementById('admin-table-body');
    if (!tbody) return;
    const rows = getTablePageItems('admins', filteredAdmins);
    renderTablePagination('admins', filteredAdmins.length);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td class="empty-state-cell" colspan="6">No administrator accounts found.</td></tr>';
      return;
    }
    /** สร้างแถวบัญชีผู้ดูแลพร้อมแสดงข้อมูลและปุ่มดำเนินการ */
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

  /**
   * วาดบัญชีสมาชิกในตารางตามหน้าปัจจุบัน รวมสถานะและปุ่มจัดการ
   * @returns {void}
   * มีผลข้างเคียงเขียน DOM และ pagination; ไม่ทำอะไรเมื่อไม่มีตาราง
   */
  function renderMembers() {
    const tbody = document.getElementById('member-table-body');
    if (!tbody) return;
    const rows = getTablePageItems('members', filteredMembers);
    renderTablePagination('members', filteredMembers.length);
    if (!rows.length) {
      tbody.innerHTML = '<tr><td class="empty-state-cell" colspan="7">No member accounts found.</td></tr>';
      return;
    }
    /** สร้างแถวสมาชิกพร้อมแสดงข้อมูลและปุ่มแก้ไข/ปิดใช้งาน */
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

  /**
   * กรองสินค้าในหน่วยความจำตามรหัส ชื่อ หมวดหมู่ วัสดุ และช่วงราคา
   * @returns {void}
   * มีผลข้างเคียงอัปเดต filteredProducts และวาดตารางใหม่; แจ้งเตือนและคงผลเดิมเมื่อช่วงราคากลับด้าน
   */
  function filterProducts() {
    const code = (document.getElementById('search-prod-code')?.value || '').trim().toLowerCase();
    const name = (document.getElementById('search-prod-name')?.value || '').trim().toLowerCase();
    const category = document.getElementById('search-prod-category')?.value || '';
    const minValue = document.getElementById('search-prod-min-price')?.value || '';
    const maxValue = document.getElementById('search-prod-max-price')?.value || '';
    /** ปรับค่าตัวกรองวัสดุเป็นตัวพิมพ์เล็กเพื่อให้เทียบแบบไม่สนตัวพิมพ์ */
    const materials = getSelectedMaterials('search-prod-material').map((item) => item.toLowerCase());
    const min = minValue === '' ? null : Number(minValue);
    const max = maxValue === '' ? null : Number(maxValue);
    if (min !== null && max !== null && min > max) {
      showToast('Minimum price must not be greater than maximum price.');
      return;
    }
    /** เก็บเฉพาะสินค้าที่ผ่านทุกเงื่อนไขซึ่งผู้ใช้กรอกไว้ */
    filteredProducts = productsData.filter((product) => (
      (!code || product.code.toLowerCase().includes(code))
      && (!name || product.name.toLowerCase().includes(name))
      && (!category || product.category === category)
      /** ต้องพบวัสดุที่เลือกทุกค่าในข้อความวัสดุของสินค้า */
      && (!materials.length || materials.every((material) => product.material.toLowerCase().includes(material)))
      && (min === null || product.price >= min)
      && (max === null || product.price <= max)
    ));
    currentTablePages.products = 1;
    renderProducts();
  }

  /**
   * กรองบัญชีตาม prefix ของฟอร์มและเงื่อนไขรหัส ชื่อผู้ใช้ ชื่อเต็ม อีเมล และสถานะ
   * @param {Array<object>} items รายการบัญชีต้นทาง
   * @param {string} prefix คำนำหน้ารหัสฟอร์ม เช่น admin หรือ member
   * @returns {Array<object>} บัญชีที่ผ่านเงื่อนไขค้นหาทั้งหมด
   */
  function filterAccounts(items, prefix) {
    const id = (document.getElementById(`search-${prefix}-id`)?.value || '').trim().toLowerCase();
    const username = (document.getElementById(`search-${prefix}-username`)?.value || '').trim().toLowerCase();
    const name = (document.getElementById(`search-${prefix}-fullname`)?.value || '').trim().toLowerCase();
    const email = (document.getElementById(`search-${prefix}-email`)?.value || '').trim().toLowerCase();
    const status = document.getElementById(`search-${prefix}-status`)?.value || '';
    /** คงเฉพาะบัญชีที่ตรงกับค่าค้นหาทุกช่องซึ่งมีการระบุ */
    return items.filter((item) => (
      (!id || item.id.toLowerCase().includes(id))
      && (!username || item.username.toLowerCase().includes(username))
      && (!name || `${item.firstName} ${item.lastName}`.toLowerCase().includes(name))
      && (!email || item.email.toLowerCase().includes(email))
      && (!status || item.status === status)
    ));
  }

  /**
   * รวบรวมค่าฟอร์มสินค้าและรูปที่เลือกเป็น payload สำหรับเพิ่มหรือแก้ไข
   * @param {string} prefix คำนำหน้าช่องฟอร์ม add หรือ edit
   * @param {number|string} [id] รหัสสินค้าเมื่อกำลังแก้ไข
   * @returns {object} ข้อมูลสินค้าสำหรับส่งไปยัง API
   * อ่านค่าจาก DOM และ selectedProductImages แต่ไม่ส่งคำขอหรือแก้ไขข้อมูลต้นทาง
   */
  function productPayload(prefix, id) {
    const materials = getSelectedMaterials(`${prefix}-prod-material`);
    const selectedImages = selectedProductImages[prefix === 'add' ? 'add' : 'edit'];
    const materialOther = document.getElementById(`${prefix}-prod-material-other`);
    /** ค้นหาข้อมูลเดิมเพื่อรักษาวัสดุไว้ในกรณีฟอร์มไม่มีค่าใหม่ */
    const existing = id === undefined ? null : productsData.find((product) => Number(product.id) === Number(id));
    const selectedMaterialText = materials.join(', ');
    const material = [selectedMaterialText, materialOther ? materialOther.value.trim() : '']
      /** ตัดส่วนวัสดุว่างออกก่อนรวมเป็นข้อความเดียว */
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

  /**
   * โหลดข้อมูลสินค้าใหม่ รีเซ็ต pagination และวาดตารางสินค้า
   * @returns {Promise<void>}
   * มีผลข้างเคียงเรียก API และอัปเดตข้อมูล/DOM
   */
  async function refreshProducts() {
    await fetchAdminProducts();
    currentTablePages.products = 1;
    renderProducts();
  }

  /**
   * โหลดบัญชีผู้ดูแลใหม่ รีเซ็ต pagination และวาดตาราง
   * @returns {Promise<void>}
   * มีผลข้างเคียงเรียก API และอัปเดตข้อมูล/DOM
   */
  async function refreshAdmins() {
    await fetchAdmins();
    currentTablePages.admins = 1;
    renderAdmins();
  }

  /**
   * โหลดบัญชีสมาชิกใหม่ รีเซ็ต pagination และวาดตาราง
   * @returns {Promise<void>}
   * มีผลข้างเคียงเรียก API และอัปเดตข้อมูล/DOM
   */
  async function refreshMembers() {
    await fetchMembers();
    currentTablePages.members = 1;
    renderMembers();
  }

  /**
   * ยืนยันข้อมูลเข้าสู่ระบบผู้ดูแลและนำไปหน้าจัดการสินค้าเมื่อสำเร็จ
   * @param {SubmitEvent} event เหตุการณ์ submit ของฟอร์มเข้าสู่ระบบ
   * @returns {Promise<object|undefined>} ผล API เมื่อสำเร็จ หรือ undefined เมื่อแสดงข้อผิดพลาด
   * มีผลข้างเคียงป้องกัน reload ปิดปุ่มระหว่างส่ง และเปลี่ยนหน้าเมื่อยืนยันสำเร็จ
   */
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

  /** ป้องกันการส่งฟอร์มค้นหาสินค้าแบบ reload แล้วกรองข้อมูลในหน้า */
  window.handleProductSearch = function (event) { event.preventDefault(); filterProducts(); };
  /**
   * รีเซ็ตตัวกรองสินค้า คืนผลค้นหาเป็นข้อมูลทั้งหมด และวาดตารางจากหน้าแรก
   * @returns {void}
   * มีผลข้างเคียงรีเซ็ตฟอร์ม สถานะ pagination และ DOM
   */
  window.resetProductSearch = function () {
    document.getElementById('product-search-form')?.reset();
    filteredProducts = productsData.slice();
    currentTablePages.products = 1;
    renderProducts();
  };
  window.renderProductTable = renderProducts;
  /**
   * ตรวจและส่งข้อมูลสินค้าใหม่ไป API จากนั้นปิด modal และโหลดตารางใหม่
   * @param {SubmitEvent} event เหตุการณ์ submit ของฟอร์มเพิ่มสินค้า
   * @returns {Promise<void>}
   * มีผลข้างเคียงป้องกัน reload เรียก API ปิด modal และแสดง toast/error
   */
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
  /**
   * เติมค่าฟอร์มแก้ไขจากสินค้าที่ค้นด้วย id หรือรหัส แล้วเปิด modal
   * @param {number|string} id รหัสภายในหรือ code ของสินค้า
   * @returns {void}
   * มีผลข้างเคียงอัปเดตค่าฟอร์ม ตัวเลือก วัสดุ และตัวอย่างรูปภาพ
   */
  window.openEditProductModal = function (id) {
    /** หา record ที่ตรงกับ id หรือรหัสสินค้าเพื่อเตรียมแบบฟอร์ม */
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
      /** แยกวัสดุที่ไม่ได้อยู่ในตัวเลือกมาตรฐานให้กรอกในช่องวัสดุอื่น */
      const remaining = product.material.split(',').map((item) => item.trim())
        /** ตัดช่องว่างรอบชื่อวัสดุแต่ละรายการก่อนตรวจรายการที่เหลือ */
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
  /**
   * เปิดการยืนยันและส่งการแก้ไขสินค้าที่ผ่านการตรวจวัสดุเมื่อผู้ใช้ยืนยัน
   * @param {SubmitEvent} event เหตุการณ์ submit ของฟอร์มแก้ไขสินค้า
   * @returns {void}
   * มีผลข้างเคียงป้องกัน reload และลงทะเบียน callback ซึ่งเรียก API/ปิด modal/รีเฟรชตาราง
   */
  window.requestUpdateProduct = function (event) {
    event.preventDefault();
    /** ทำการอัปเดตหลังผู้ใช้ยืนยัน พร้อมจัดการข้อผิดพลาดและรีเฟรชผล */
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
  /**
   * ขอคำยืนยันก่อนลบสินค้า แล้วซิงก์ตารางกับ API เมื่อได้รับการยืนยัน
   * @param {number|string} id รหัสสินค้าที่ต้องการลบ
   * @returns {void}
   * มีผลข้างเคียงเปิด confirmation modal และลงทะเบียนการลบแบบ async
   */
  window.requestDeleteProduct = function (id) {
    /** ลบสินค้าหลังยืนยัน สำเร็จแล้วโหลดข้อมูลใหม่และแจ้งผล */
    openConfirmModal('Are you sure you want to <u>delete</u> this product?', async function () {
      try {
        await api.request(`/api/admin/products/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshProducts();
        showToast('Product deleted successfully.');
      } catch (error) { reportError(error); }
    });
  };

  /** ป้องกัน reload กรองบัญชีผู้ดูแลตามฟอร์ม และแสดงผลลัพธ์ใหม่ */
  window.handleAdminSearch = function (event) { event.preventDefault(); filteredAdmins = filterAccounts(adminsData, 'admin'); renderAdmins(); };
  /**
   * รีเซ็ตฟอร์มค้นหาผู้ดูแลและคืนผลลัพธ์ทั้งหมด
   * @returns {void}
   * มีผลข้างเคียงรีเซ็ต DOM และวาดตาราง
   */
  window.resetAdminSearch = function () {
    document.getElementById('admin-search-form')?.reset();
    filteredAdmins = adminsData.slice();
    renderAdmins();
  };
  /** ล้างฟอร์มเพิ่มผู้ดูแลและเปิด modal สำหรับกรอกบัญชีใหม่ */
  window.openAddAdminModal = function () {
    document.getElementById('add-admin-form')?.reset();
    openModalById('add-admin-modal');
  };
  /**
   * สร้างบัญชีผู้ดูแลจากค่าฟอร์มและรีเฟรชรายการเมื่อบันทึกสำเร็จ
   * @param {SubmitEvent} event เหตุการณ์ submit ของฟอร์มเพิ่มผู้ดูแล
   * @returns {Promise<void>}
   * มีผลข้างเคียงป้องกัน reload เรียก API ปิด modal และแสดง toast/error
   */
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
  /**
   * เติมฟอร์มและเปิด modal แก้ไขบัญชีผู้ดูแลที่ระบุ
   * @param {string} id รหัสบัญชีผู้ดูแล
   * @returns {void}
   * มีผลข้างเคียงเปลี่ยนค่าช่องฟอร์ม ตั้งรหัสให้อ่านอย่างเดียว และเปิด modal
   */
  window.openEditAdminModal = function (id) {
    /** ค้นหาบัญชีเป้าหมายก่อนคัดลอกข้อมูลลงฟอร์ม */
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
  /**
   * ขอคำยืนยันและส่งข้อมูลแก้ไขบัญชีผู้ดูแลไปยัง API
   * @param {SubmitEvent} event เหตุการณ์ submit ของฟอร์มแก้ไข
   * @returns {void}
   * มีผลข้างเคียงลงทะเบียน callback สำหรับส่งคำขอ ปิด modal และรีเฟรชตาราง
   */
  window.requestUpdateAdmin = function (event) {
    event.preventDefault();
    /** ส่งข้อมูลบัญชีที่แก้แล้วหลังผู้ใช้ยืนยันการเปลี่ยนแปลง */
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
  /**
   * ขอคำยืนยันและปิดใช้งานบัญชีผู้ดูแลที่ระบุ
   * @param {string} id รหัสบัญชีผู้ดูแล
   * @returns {void}
   * มีผลข้างเคียงเปิด confirmation modal และลงทะเบียน callback ที่เรียก API
   */
  window.requestDeleteAdmin = function (id) {
    /** ปิดใช้งานบัญชีหลังการยืนยัน แล้วโหลดข้อมูลใหม่เพื่อสะท้อนสถานะล่าสุด */
    openConfirmModal('Are you sure you want to deactivate this administrator?', async function () {
      try {
        await api.request(`/api/admin/admins/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshAdmins();
        showToast('Administrator account deactivated.');
      } catch (error) { reportError(error); }
    });
  };

  /** ป้องกัน reload กรองสมาชิกตามฟอร์มค้นหา และแสดงผลในตาราง */
  window.handleMemberSearch = function (event) { event.preventDefault(); filteredMembers = filterAccounts(membersData, 'member'); renderMembers(); };
  /**
   * ล้างฟอร์มค้นหาสมาชิกและแสดงบัญชีสมาชิกทั้งหมด
   * @returns {void}
   * มีผลข้างเคียงรีเซ็ต DOM และวาดตาราง
   */
  window.resetMemberSearch = function () {
    document.getElementById('member-search-form')?.reset();
    filteredMembers = membersData.slice();
    renderMembers();
  };
  /**
   * เติมและเปิดฟอร์มแก้ไขบัญชีสมาชิกที่มีรหัสตรงกัน
   * @param {string} id รหัสบัญชีสมาชิก
   * @returns {void}
   * มีผลข้างเคียงอัปเดตค่าฟอร์มและเปิด modal
   */
  window.openEditMemberModal = function (id) {
    /** ค้นหาข้อมูลสมาชิกก่อนเติมรายละเอียดลงในฟอร์ม */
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
  /**
   * ขอคำยืนยันก่อนส่งข้อมูลแก้ไขสมาชิกและโหลดข้อมูลใหม่หลังสำเร็จ
   * @param {SubmitEvent} event เหตุการณ์ submit ของฟอร์มแก้ไขสมาชิก
   * @returns {void}
   * มีผลข้างเคียงป้องกัน reload และลงทะเบียน callback ส่งคำขอ/อัปเดต UI
   */
  window.requestUpdateMember = function (event) {
    event.preventDefault();
    /** บันทึกข้อมูลสมาชิกหลังได้รับการยืนยัน พร้อมจัดการ error และรีเฟรช */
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
  /**
   * ขอคำยืนยันก่อนปิดใช้งานบัญชีสมาชิก
   * @param {string} id รหัสบัญชีสมาชิกที่ต้องการปิดใช้งาน
   * @returns {void}
   * มีผลข้างเคียงเปิด modal และลงทะเบียน callback เรียก API/รีเฟรชตาราง
   */
  window.requestDeleteMember = function (id) {
    /** ปิดใช้งานบัญชีสมาชิกหลังยืนยันและแสดงสถานะผลลัพธ์ */
    openConfirmModal('Are you sure you want to deactivate this member account?', async function () {
      try {
        await api.request(`/api/admin/members/${encodeURIComponent(id)}`, { method: 'DELETE' });
        await refreshMembers();
        showToast('Member account deactivated.');
      } catch (error) { reportError(error); }
    });
  };

  /** ตรวจ session ผู้ดูแลและโหลดข้อมูลเฉพาะตารางที่มีอยู่ในหน้าปัจจุบัน */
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

  /** ดักการคลิกปุ่มออกจากระบบ ส่งคำขอ logout และนำกลับหน้าเข้าสู่ระบบ */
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
