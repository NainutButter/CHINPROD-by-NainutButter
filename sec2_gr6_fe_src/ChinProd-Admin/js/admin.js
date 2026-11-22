/* ==========================================================================
   Pages Supported & Key Functions:
     1. Administrator Login Page (login-admin.html)
        - togglePasswordVisibility(): สลับการแสดง/ซ่อนรหัสผ่านและเปลี่ยนไอคอนดวงตา
        - handleAdminLogin(): ตรวจสอบการเข้าสู่ระบบ บันทึกชื่อผู้ดูแลลง localStorage และเปลี่ยนหน้าไป Product Management

     2. Product Management Page (product-management.html)
        - renderProductTable(): แสดงรายการสินค้าในตารางพร้อมรูปตัวอย่างและปุ่มจัดการ
        - handleProductSearch() / resetProductSearch(): ค้นหาสินค้าแบบหลายเงื่อนไขและล้างค่าการค้นหา
        - openAddProductModal() / submitAddProduct(): เปิดฟอร์มและบันทึกข้อมูลสินค้าใหม่
        - openEditProductModal() / requestUpdateProduct(): ดึงข้อมูลสินค้าเดิมมาแก้ไขและยืนยันการอัปเดต
        - requestDeleteProduct(): ยืนยันและลบรายการสินค้า
        - handleProductImageSelection() / handleProductImageDrop(): อัปโหลดและแสดงตัวอย่างรูปภาพสินค้า (Click & Drag-and-Drop)

     3. User (Admin) Account Management Page (admin-management.html)
        - renderAdminTable(): แสดงรายการบัญชีผู้ดูแลระบบและป้ายสถานะ (Active/Inactive)
        - handleAdminSearch() / resetAdminSearch(): ค้นหาบัญชีผู้ดูแลระบบและล้างค่าการค้นหา
        - openAddAdminModal() / submitAddAdmin(): เปิดฟอร์มและบันทึกบัญชีผู้ดูแลระบบใหม่
        - openEditAdminModal() / requestUpdateAdmin(): ดึงข้อมูลผู้ดูแลระบบมาแก้ไขและยืนยันการอัปเดต
        - requestDeleteAdmin(): ยืนยันและลบบัญชีผู้ดูแลระบบ

     4. Member Account Management Page (member-management.html)
        - renderMemberTable(): แสดงรายการบัญชีสมาชิกและป้ายสถานะ (Active/Inactive)
        - handleMemberSearch() / resetMemberSearch(): ค้นหาบัญชีสมาชิกและล้างค่าการค้นหา
        - openEditMemberModal() / requestUpdateMember(): ดึงข้อมูลสมาชิกมาแก้ไขและยืนยันการอัปเดต
        - requestDeleteMember(): ยืนยันและลบบัญชีสมาชิก

   Shared Utilities (ฟังก์ชันส่วนกลางที่ใช้ร่วมกันทุกหน้า):
        - initializeSharedFormOptions() / initializeMaterialOptions() / initializeCustomSelects(): สร้างตัวเลือก Dropdown ส่วนกลาง
        - initializeConfirmationModal() / openConfirmModal() / executeConfirmedAction(): จัดการหน้าต่างยืนยันการแก้ไข/ลบส่วนกลาง
        - renderTablePagination() / handlePaginationClick() / handlePaginationStep(): ระบบแบ่งหน้าตารางข้อมูล (Pagination)
        - initializePhoneInputs() / formatPhoneNumber() / formatTHB() / showToast(): จัดรูปแบบเบอร์โทร สกุลเงิน และแจ้งเตือนสถานะ
   ========================================================================== */
   
// ============================================================================
// 1. INITIAL MOCK DATASETS (ข้อมูลตั้งต้นจำลองสำหรับแสดงผลในตารางก่อนเชื่อมฐานข้อมูลจริงในงานที่ 4)
// ============================================================================

// ข้อมูลสินค้าเริ่มต้น (Product Catalog)
const INITIAL_PRODUCTS = [
  {
    code: 'PE-G-E2-PL',
    name: 'Square Pearl Statement',
    category: 'Earrings',
    material: '18ct Gold Plated, Pearl',
    size: 'Fixed Size',
    weight: 15.9,
    price: 8079.00,
    dimensions: 'Earring: 33mm (h) x 18mm (w)\nButton Pearl: 10mm\nSquare Pearl: 18mm',
    description: 'Reimagined gold pearl drop studs. Featuring naturally irregular button and square pearls, they are designed to make a statement.',
    image: 'assets/products/p1-e-g.png',
    additionalImage: 'assets/products/products-banners/pb1-e-g.png'
  },
  {
    code: 'PE-S-E2-PL',
    name: 'Square Pearl Statement',
    category: 'Earrings',
    material: 'Silver Plated, Pearl',
    size: 'Fixed Size',
    weight: 17.9,
    price: 7617.00,
    dimensions: 'Earring: 33mm (h) x 18mm (w)\nButton Pearl: 10mm\nSquare Pearl: 18mm',
    description: 'Reimagined silver pearl drop studs. Featuring large button and square pearls, they are designed to make a statement.',
    image: 'assets/products/p1-e-s.png',
    additionalImage: 'assets/products/products-banners/pb1-e-s.png'
  },
  {
    code: 'VLT-G-N6-NS',
    name: 'Mini Ridge Heart Charm Pendant',
    category: 'Necklaces',
    material: '18ct Gold Plated',
    size: 'M',
    weight: 8.4,
    price: 8658.00,
    dimensions: 'Total length: 450mm\nPendant: 14mm x 12mm',
    description: 'Signature ridged heart pendant crafted in 18ct gold plating on a delicate adjustable bobble chain.',
    image: 'assets/products/p8-n-g.png',
    additionalImage: 'assets/products/p8-n-g.png'
  },
  {
    code: 'VLT-S-N6-NS',
    name: 'Mini Ridge Heart Charm Pendant',
    category: 'Necklaces',
    material: 'Silver Plated',
    size: 'M',
    weight: 8.2,
    price: 8200.00,
    dimensions: 'Total length: 450mm\nPendant: 14mm x 12mm',
    description: 'Signature ridged heart pendant crafted in sterling silver plating for effortless everyday layering.',
    image: 'assets/products/p9-n-s.png',
    additionalImage: 'assets/products/p9-n-s.png'
  },
  {
    code: 'YN-G-B1-DL',
    name: 'Double Chain Bracelet',
    category: 'Bracelets',
    material: '18ct Gold Vermeil',
    size: 'S',
    weight: 4.5,
    price: 5727.00,
    dimensions: 'Chain length: 185mm adjustable',
    description: 'Pre-layered double chain bracelet in 18ct gold vermeil featuring fine cable and bobble chains.',
    image: 'assets/products/p5-b-g.png',
    additionalImage: 'assets/products/p5-b-g.png'
  },
  {
    code: 'GM-G-B7-NS',
    name: 'Molten Cuff Bracelet',
    category: 'Bracelets',
    material: '18ct Gold Plated',
    size: 'M',
    weight: 19.2,
    price: 4994.00,
    dimensions: 'Inner diameter: 60mm x 52mm\nCuff width: 8mm',
    description: 'Organic sculptural molten cuff bracelet crafted in 18ct gold plating for bold everyday styling.',
    image: 'assets/products/p6-b-g.png',
    additionalImage: 'assets/products/p6-b-g.png'
  }
];

// ข้อมูลบัญชีผู้ดูแลระบบเริ่มต้น (Administrator Accounts)
const INITIAL_ADMINS = [
  {
    id: 'A-01',
    firstName: 'Thanchanok',
    lastName: 'Malisorn',
    username: 'Thanchanok',
    email: 'thanchanok@gmail.com',
    phone: '081-111-0001',
    password: '••••••••••',
    status: 'Active'
  },
  {
    id: 'A-02',
    firstName: 'Phrueksamon',
    lastName: 'Suanlim',
    username: 'Phrueksamon',
    email: 'phrueksamon@gmail.com',
    phone: '081-111-0002',
    password: '••••••••••',
    status: 'Inactive'
  },
  {
    id: 'A-03',
    firstName: 'Nattharini',
    lastName: 'Phatkoet',
    username: 'Nattharini',
    email: 'nattharini@gmail.com',
    phone: '081-111-0003',
    password: '••••••••••',
    status: 'Active'
  },
  {
    id: 'A-04',
    firstName: 'Laphatrada',
    lastName: 'Chaiyajak',
    username: 'Laphatrada',
    email: 'laphatrada@gmail.com',
    phone: '081-111-0004',
    password: '••••••••••',
    status: 'Inactive'
  },
  {
    id: 'A-05',
    firstName: 'Supanut',
    lastName: 'Kaewkarawek',
    username: 'Supanut',
    email: 'supanut@gmail.com',
    phone: '081-111-0005',
    password: '••••••••••',
    status: 'Inactive'
  },
  {
    id: 'A-06',
    firstName: 'Chin',
    lastName: 'Prod',
    username: 'ChinProd',
    email: 'chinprod@gmail.com',
    phone: '081-111-0006',
    password: '••••••••••',
    status: 'Active'
  }
];

// ข้อมูลบัญชีสมาชิกเริ่มต้น (Customer Member Accounts)
const INITIAL_MEMBERS = [
  {
    id: 'M-01',
    firstName: 'Walter',
    lastName: 'Gibson',
    username: 'Walter',
    email: 'Walter@gmail.com',
    phone: '091-648-4640',
    registeredDate: '30/07/2569',
    status: 'Active',
    address: '999 Phutthamonthon Sai 4 Road, Salaya, Phutthamonthon District, Nakhon Pathom 73170, Thailand'
  },
  {
    id: 'M-02',
    firstName: 'Lenora',
    lastName: 'Robinson',
    username: 'RobinLe',
    email: 'Lenora@gmail.com',
    phone: '089-234-5678',
    registeredDate: '02/08/2569',
    status: 'Active',
    address: '128 Sukhumvit Road, Khlong Toei, Bangkok 10110, Thailand'
  },
  {
    id: 'M-03',
    firstName: 'Daisy',
    lastName: 'Tran',
    username: 'Daisy_Tran',
    email: 'Daisy@gmail.com',
    phone: '082-345-6789',
    registeredDate: '05/08/2569',
    status: 'Active',
    address: '45 Nimmanhaemin Road, Suthep, Mueang Chiang Mai 50200, Thailand'
  },
  {
    id: 'M-04',
    firstName: 'Alejandro',
    lastName: 'Holland',
    username: 'AH',
    email: 'Alejandro@gmail.com',
    phone: '086-789-0123',
    registeredDate: '10/08/2569',
    status: 'Active',
    address: '77 Sathorn Tai Road, Thung Maha Mek, Sathon, Bangkok 10120, Thailand'
  },
  {
    id: 'M-05',
    firstName: 'Rose',
    lastName: 'Foster',
    username: 'Rose',
    email: 'Rose@gmail.com',
    phone: '094-567-8901',
    registeredDate: '14/08/2569',
    status: 'Inactive',
    address: '210 Charoen Krung Road, Bang Rak, Bangkok 10500, Thailand'
  },
  {
    id: 'M-06',
    firstName: 'Ophelia',
    lastName: 'Figueroa',
    username: 'Ophelia_',
    email: 'Ophelia@gmail.com',
    phone: '095-678-9012',
    registeredDate: '19/08/2569',
    status: 'Inactive',
    address: '88 Ratchadaphisek Road, Huai Khwang, Bangkok 10310, Thailand'
  }
];

// ============================================================================
// 2. SHARED OPTIONS & APPLICATION STATE (ตัวเลือกส่วนกลางและตัวแปรเก็บสถานะของระบบ)
// ============================================================================

// รวมรายการตัวเลือก Category, Size และ Status ไว้ที่ศูนย์กลาง เพื่อให้ฟอร์มค้นหาและฟอร์ม Add/Edit ทุกหน้าใช้ข้อมูลชุดเดียวกัน
const SHARED_SELECT_OPTIONS = {
  categories: [
    { value: 'Earrings', label: 'Earrings' },
    { value: 'Necklaces', label: 'Necklaces' },
    { value: 'Bracelets', label: 'Bracelets' }
  ],
  sizes: [
    { value: 'Fixed Size', label: 'Fixed Size' },
    { value: 'S', label: 'S' },
    { value: 'M', label: 'M' },
    { value: 'L', label: 'L' },
    { value: 'XL', label: 'XL' }
  ],
  statuses: [
    { value: 'Active', label: 'Active' },
    { value: 'Inactive', label: 'Inactive' }
  ]
};

// รายการวัสดุเครื่องประดับส่วนกลางสำหรับสร้าง Checkbox ในแผงค้นหาและฟอร์มสินค้า
const MATERIAL_OPTIONS = [
  '18ct Gold Plated',
  '18ct Gold Vermeil',
  'Silver Plated',
  'Pearl'
];

// ตัวแปรเก็บรายการข้อมูลทั้งหมดและรายการที่ผ่านการกรองค้นหา (Filtered State)
let productsData = INITIAL_PRODUCTS.slice();
let filteredProducts = productsData.slice();
const selectedProductImages = {
  add: { image: '', additionalImage: '' },
  edit: { image: '', additionalImage: '' }
};

let adminsData = INITIAL_ADMINS.slice();
let filteredAdmins = adminsData.slice();

let membersData = INITIAL_MEMBERS.slice();
let filteredMembers = membersData.slice();

// กำหนดจำนวนแถวต่อหน้า (5 รายการต่อหน้า) และเก็บหมายเลขหน้าปัจจุบันของแต่ละตาราง
const TABLE_PAGE_SIZE = 5;
const currentTablePages = {
  products: 1,
  admins: 1,
  members: 1
};

// เก็บฟังก์ชัน Callback ที่รอทำงานเมื่อผู้ใช้กดปุ่ม Confirm ในหน้าต่างยืนยัน
let pendingConfirmCallback = null;

// ============================================================================
// 3. SHARED FORM, DROPDOWN & UTILITY HELPERS (ฟังก์ชันช่วยเหลือและตั้งค่าฟอร์มส่วนกลาง)
// ============================================================================

// แปลงตัวเลขราคาให้เป็นรูปแบบสกุลเงินบาท (เช่น ฿8,079.00)
function formatTHB(num) {
  const n = Number(num) || 0;
  return '฿' + n.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

// แสดงแถบข้อความแจ้งเตือน (Toast Notification) ที่มุมขวาล่างของหน้าจอเป็นเวลา 2.8 วินาที
function showToast(message) {
  const toast = document.getElementById('toast-notification');
  if (!toast) return;
  toast.textContent = message;
  toast.classList.add('show');
  if (window._toastTimer) clearTimeout(window._toastTimer);
  window._toastTimer = setTimeout(function () {
    toast.classList.remove('show');
  }, 2800);
}

// สร้าง HTML ปุ่มไอคอนแก้ไข (Edit) และลบ (Delete) ในคอลัมน์ ACTIONS ของทุกตารางเพื่อลดโค้ดซ้ำซ้อน
function createActionButtonsHTML(editTitle, editOnClick, deleteTitle, deleteOnClick) {
  return (
    '<div class="action-btn-group">' +
      '<button type="button" class="icon-action-btn" title="' + editTitle + '" onclick="' + editOnClick + '">' +
        '<img src="assets/icons/Edit%20action.png" alt="" aria-hidden="true" />' +
      '</button>' +
      '<button type="button" class="icon-action-btn delete" title="' + deleteTitle + '" onclick="' + deleteOnClick + '">' +
        '<img src="assets/icons/Delete%20action.png" alt="" aria-hidden="true" />' +
      '</button>' +
    '</div>'
  );
}

// แปลงข้อมูลวัสดุ (Array หรือ String คั่นด้วยลูกน้ำ) ให้เป็นข้อความเดียวกัน
function getProductMaterialText(material) {
  return (Array.isArray(material) ? material : String(material || '').split(','))
    .map(function (value) { return value.trim(); })
    .filter(Boolean)
    .join(', ');
}

// ดึงรายการวัสดุทั้งหมดที่ถูกติ๊กเลือก (Checked) จากกล่อง Material Multi-Select ตาม ID ที่ระบุ
function getSelectedMaterials(materialId) {
  const control = document.getElementById(materialId);
  if (!control) return [];
  return Array.from(control.querySelectorAll('input[type="checkbox"]:checked'))
    .map(function (input) { return input.value; });
}

// อัปเดตข้อความสรุปบนหัวกล่อง Material Multi-Select ตามรายการที่ผู้ใช้ติ๊กเลือก
function updateMaterialSelection(materialId) {
  const control = document.getElementById(materialId);
  if (!control) return;
  const summary = control.querySelector('summary span');
  if (!summary) return;
  const selected = getSelectedMaterials(materialId);
  summary.textContent = selected.length ? selected.join(', ') : 'Select material';
  summary.classList.toggle('placeholder', selected.length === 0);
}

// ตั้งค่าสถานะการติ๊กเลือก Checkbox วัสดุตามข้อมูลของสินค้า (ใช้ตอนเปิดฟอร์ม Add/Edit Product)
function setSelectedMaterials(materialId, material) {
  const control = document.getElementById(materialId);
  if (!control) return;
  const selectedValues = (Array.isArray(material) ? material : String(material || '').split(','))
    .map(function (value) { return value.trim(); })
    .filter(Boolean);
  control.querySelectorAll('input[type="checkbox"]').forEach(function (input) {
    input.checked = selectedValues.includes(input.value);
  });
  updateMaterialSelection(materialId);
}

// จัดรูปแบบเบอร์โทรศัพท์ให้มีขีดคั่นอัตโนมัติ (0XX-XXX-XXXX) ขณะพิมพ์
function formatPhoneNumber(value) {
  const digits = value.replace(/\D/g, '').slice(0, 10);
  if (digits.length <= 3) return digits;
  if (digits.length <= 6) return digits.slice(0, 3) + '-' + digits.slice(3);
  return digits.slice(0, 3) + '-' + digits.slice(3, 6) + '-' + digits.slice(6);
}

// ผูก Event Listener กับช่องกรอกเบอร์โทรศัพท์ (input[type="tel"]) ทุกช่องเพื่อจัดรูปแบบอัตโนมัติ
function initializePhoneInputs() {
  document.querySelectorAll('input[type="tel"]').forEach(function (input) {
    input.value = formatPhoneNumber(input.value);
    input.addEventListener('input', function () {
      const cursor = input.selectionStart;
      const digitsBeforeCursor = input.value.slice(0, cursor).replace(/\D/g, '').length;
      const formatted = formatPhoneNumber(input.value);
      input.value = formatted;

      let formattedCursor = 0;
      let digitsCounted = 0;
      while (formattedCursor < formatted.length && digitsCounted < digitsBeforeCursor) {
        if (/\d/.test(formatted[formattedCursor])) digitsCounted++;
        formattedCursor++;
      }
      if (formatted[formattedCursor] === '-' && digitsCounted === 3 && digitsBeforeCursor < 10) {
        formattedCursor++;
      }
      input.setSelectionRange(formattedCursor, formattedCursor);
    });
  });
}

// จัดรูปแบบรหัสสินค้า (Product Code) ให้เป็นตัวพิมพ์ใหญ่ (A-Z, 0-9) และเติมขีดคั่นอัตโนมัติ (รูปแบบ XX-X-XX-XX และ XXX-X-XX-XX)
function formatProductCode(rawValue) {
  const upper = String(rawValue || '').toUpperCase();

  // ตรวจสอบว่าผู้ใช้พิมพ์ขีดคั่นหลังตัวที่ 3 เองหรือไม่ (กรณีรหัสขึ้นต้น 3 ตัว เช่น VLT-...)
  const hasThreeCharPrefix = /^[A-Z0-9]{3}-/.test(upper);

  // กรองเอาเฉพาะตัวอักษร A-Z และตัวเลข 0-9 สูงสุดไม่เกิน 8 ตัว
  const clean = upper.replace(/[^A-Z0-9]/g, '').slice(0, 8);

  // กรณีความยาวครบ 8 ตัว หรือขึ้นต้นด้วย 3 ตัวชัดเจน -> จัดรูปแบบเป็น XXX-X-XX-XX
  if (clean.length === 8 || (hasThreeCharPrefix && clean.length >= 3)) {
    if (clean.length <= 3) return clean;
    if (clean.length <= 4) return clean.slice(0, 3) + '-' + clean.slice(3);
    if (clean.length <= 6) return clean.slice(0, 3) + '-' + clean.slice(3, 4) + '-' + clean.slice(4);
    return clean.slice(0, 3) + '-' + clean.slice(3, 4) + '-' + clean.slice(4, 6) + '-' + clean.slice(6, 8);
  }

  // กรณีทั่วไป (1-7 ตัว) -> จัดรูปแบบเป็น XX-X-XX-XX
  if (clean.length <= 2) return clean;
  if (clean.length <= 3) return clean.slice(0, 2) + '-' + clean.slice(2);
  if (clean.length <= 5) return clean.slice(0, 2) + '-' + clean.slice(2, 3) + '-' + clean.slice(3);
  return clean.slice(0, 2) + '-' + clean.slice(2, 3) + '-' + clean.slice(3, 5) + '-' + clean.slice(5, 7);
}

// ผูก Event Listener กับช่องกรอกรหัสสินค้า (Search, Add, Edit) เพื่อแปลงตัวพิมพ์ใหญ่และใส่ขีดอัตโนมัติ
function initializeProductCodeInputs() {
  ['search-prod-code', 'add-prod-code', 'edit-prod-code'].forEach(function (id) {
    const input = document.getElementById(id);
    if (!input) return;

    input.addEventListener('input', function () {
      const cursor = input.selectionStart;
      const charsBeforeCursor = input.value.slice(0, cursor).replace(/[^A-Za-z0-9]/g, '').length;
      const formatted = formatProductCode(input.value);
      input.value = formatted;

      // คำนวณตำแหน่ง Cursor ใหม่ให้เลื่อนตามตัวอักษรอย่างเป็นธรรมชาติแม้มีขีด '-' แทรกเข้ามา
      let newCursor = 0;
      let charsCounted = 0;
      while (newCursor < formatted.length && charsCounted < charsBeforeCursor) {
        if (/[A-Z0-9]/.test(formatted[newCursor])) charsCounted++;
        newCursor++;
      }
      input.setSelectionRange(newCursor, newCursor);
    });
  });
}

// สร้าง <option> ให้กับทุกแท็ก <select data-option-group="..."> โดยดึงข้อมูลจาก SHARED_SELECT_OPTIONS
function initializeSharedFormOptions() {
  document.querySelectorAll('select[data-option-group]').forEach(function (select) {
    const options = SHARED_SELECT_OPTIONS[select.dataset.optionGroup];
    if (!options) return;

    const fragment = document.createDocumentFragment();
    if (select.hasAttribute('data-placeholder')) {
      const placeholder = document.createElement('option');
      placeholder.value = '';
      placeholder.textContent = select.dataset.placeholder;
      placeholder.selected = true;
      fragment.appendChild(placeholder);
    }

    options.forEach(function (option) {
      const item = document.createElement('option');
      item.value = option.value;
      item.textContent = option.label;
      fragment.appendChild(item);
    });
    select.replaceChildren(fragment);
    select.value = '';
  });
}

// สร้างรายการ Checkbox วัสดุจาก MATERIAL_OPTIONS ลงในทุกกล่อง .material-options
function initializeMaterialOptions() {
  document.querySelectorAll('.material-options').forEach(function (container) {
    const control = container.closest('.material-multi-select');
    if (!control) return;

    const fragment = document.createDocumentFragment();
    MATERIAL_OPTIONS.forEach(function (material) {
      const label = document.createElement('label');
      const checkbox = document.createElement('input');
      checkbox.type = 'checkbox';
      checkbox.value = material;
      if (control.id === 'search-prod-material') checkbox.name = 'materials';
      checkbox.addEventListener('change', function () {
        updateMaterialSelection(control.id);
      });
      label.append(checkbox, document.createTextNode(' ' + material));
      fragment.appendChild(label);
    });
    container.replaceChildren(fragment);
  });
}

// แปลงแท็ก <select> ให้เป็น Custom Dropdown และรองรับการสั่งงานด้วยคีย์บอร์ด
function initializeCustomSelects() {
  document.querySelectorAll('select').forEach(function (select) {
    if (select.dataset.customized) return;

    const wrapper = document.createElement('div');
    wrapper.className = 'custom-select';
    select.parentNode.insertBefore(wrapper, select);
    wrapper.appendChild(select);

    select.dataset.customized = 'true';
    select.classList.add('custom-select-native');
    select.setAttribute('aria-hidden', 'true');
    select.tabIndex = -1;

    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'custom-select-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', select.id + '-options');
    const label = document.querySelector('label[for="' + select.id + '"]');
    trigger.setAttribute('aria-label', label ? label.textContent.trim() : 'Select an option');
    if (select.required) trigger.setAttribute('aria-required', 'true');

    const value = document.createElement('span');
    value.className = 'custom-select-value';
    const arrow = document.createElement('span');
    arrow.className = 'custom-select-arrow';
    arrow.setAttribute('aria-hidden', 'true');
    trigger.append(value, arrow);

    const listbox = document.createElement('div');
    listbox.className = 'custom-select-options';
    listbox.id = select.id + '-options';
    listbox.setAttribute('role', 'listbox');
    listbox.setAttribute('aria-label', trigger.getAttribute('aria-label'));
    listbox.hidden = true;

    Array.from(select.options).forEach(function (option, index) {
      const item = document.createElement('div');
      item.className = 'custom-select-option';
      item.id = select.id + '-option-' + index;
      item.setAttribute('role', 'option');
      item.tabIndex = -1;
      item.dataset.value = option.value;
      item.textContent = option.textContent.trim();
      item.setAttribute('aria-selected', option.selected ? 'true' : 'false');
      if (option.disabled) item.setAttribute('aria-disabled', 'true');
      listbox.appendChild(item);
    });

    wrapper.append(trigger, listbox);

    function syncValue() {
      const selected = select.options[select.selectedIndex];
      value.textContent = selected ? selected.textContent.trim() : '';
      trigger.classList.toggle('is-placeholder', !selected || selected.value === '');
      Array.from(listbox.children).forEach(function (item) {
        item.setAttribute('aria-selected', item.dataset.value === select.value ? 'true' : 'false');
      });
      if (select.value !== '') trigger.removeAttribute('aria-invalid');
    }

    function enabledOptions() {
      return Array.from(listbox.children).filter(function (item) {
        return item.getAttribute('aria-disabled') !== 'true';
      });
    }

    function closeListbox(returnFocus) {
      listbox.hidden = true;
      trigger.setAttribute('aria-expanded', 'false');
      wrapper.classList.remove('is-open');
      if (returnFocus) trigger.focus();
    }

    function openListbox() {
      listbox.hidden = false;
      trigger.setAttribute('aria-expanded', 'true');
      wrapper.classList.add('is-open');
      const options = enabledOptions();
      const selected = options.find(function (item) { return item.dataset.value === select.value; });
      (selected || options[0])?.focus();
    }

    function selectOption(item) {
      if (!item || item.getAttribute('aria-disabled') === 'true') return;
      select.value = item.dataset.value;
      select.dispatchEvent(new Event('input', { bubbles: true }));
      select.dispatchEvent(new Event('change', { bubbles: true }));
      syncValue();
      closeListbox(true);
    }

    trigger.addEventListener('click', function () {
      if (listbox.hidden) openListbox();
      else closeListbox(false);
    });

    trigger.addEventListener('keydown', function (event) {
      if (event.key === 'ArrowDown' || event.key === 'ArrowUp' || event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        openListbox();
      }
    });

    listbox.addEventListener('click', function (event) {
      selectOption(event.target.closest('.custom-select-option'));
    });

    listbox.addEventListener('keydown', function (event) {
      const options = enabledOptions();
      const currentIndex = options.indexOf(document.activeElement);
      let nextIndex = currentIndex;
      if (event.key === 'ArrowDown') nextIndex = Math.min(currentIndex + 1, options.length - 1);
      else if (event.key === 'ArrowUp') nextIndex = Math.max(currentIndex - 1, 0);
      else if (event.key === 'Home') nextIndex = 0;
      else if (event.key === 'End') nextIndex = options.length - 1;
      else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        selectOption(document.activeElement);
        return;
      } else if (event.key === 'Escape' || event.key === 'Tab') {
        closeListbox(true);
        return;
      } else {
        return;
      }
      event.preventDefault();
      options[nextIndex]?.focus();
    });

    select.addEventListener('change', syncValue);
    select.addEventListener('invalid', function (event) {
      event.preventDefault();
      trigger.setAttribute('aria-invalid', 'true');
      trigger.focus();
      openListbox();
    });
    select.form?.addEventListener('reset', function () {
      window.setTimeout(syncValue);
    });

    syncValue();
  });

  // ปิดเมนู Dropdown อัตโนมัติเมื่อผู้ใช้คลิกพื้นที่ว่างนอกเมนู
  document.addEventListener('click', function (event) {
    document.querySelectorAll('.custom-select.is-open').forEach(function (wrapper) {
      if (!wrapper.contains(event.target)) {
        wrapper.querySelector('.custom-select-options').hidden = true;
        wrapper.querySelector('.custom-select-trigger').setAttribute('aria-expanded', 'false');
        wrapper.classList.remove('is-open');
      }
    });
    document.querySelectorAll('.material-multi-select[open]').forEach(function (wrapper) {
      if (!wrapper.contains(event.target)) wrapper.open = false;
    });
  });
}

// ซิงค์ค่าที่แสดงบนปุ่ม Custom Dropdown ให้ตรงกับค่าใน <select> (ใช้เมื่อเซ็ตค่าผ่าน JS ตอนเปิด Modal แก้ไข)
function refreshCustomSelect(selectId) {
  const select = document.getElementById(selectId);
  if (select) select.dispatchEvent(new Event('change', { bubbles: true }));
}

// ============================================================================
// 4. TABLE PAGINATION UTILITIES (ระบบแบ่งหน้าตารางข้อมูลส่วนกลาง)
// ============================================================================

// คืนค่ารายการข้อมูลที่ผ่านการกรองของตารางตามชื่อคีย์ ('products', 'admins', หรือ 'members')
function getFilteredListByKey(tableKey) {
  if (tableKey === 'products') return filteredProducts;
  if (tableKey === 'admins') return filteredAdmins;
  return filteredMembers;
}

// ตัดแบ่งรายการข้อมูลเฉพาะหน้าปัจจุบัน (5 รายการต่อหน้า) เพื่อนำไปแสดงในตาราง
function getTablePageItems(tableKey, items) {
  const pageCount = Math.max(1, Math.ceil(items.length / TABLE_PAGE_SIZE));
  currentTablePages[tableKey] = Math.min(currentTablePages[tableKey], pageCount);
  const start = (currentTablePages[tableKey] - 1) * TABLE_PAGE_SIZE;
  return items.slice(start, start + TABLE_PAGE_SIZE);
}

// สร้างปุ่มหมายเลขหน้า (Pagination Bar) ด้านล่างตารางโดยอัตโนมัติเมื่อมีข้อมูลเกิน 1 หน้า
function renderTablePagination(tableKey, itemCount) {
  const pagination = document.querySelector('.pagination-bar[data-pagination="' + tableKey + '"]');
  if (!pagination) return;

  const pageCount = Math.ceil(itemCount / TABLE_PAGE_SIZE);
  if (pageCount <= 1) {
    pagination.hidden = true;
    pagination.innerHTML = '';
    return;
  }

  pagination.hidden = false;
  const currentPage = currentTablePages[tableKey];
  const pageButtons = Array.from({ length: pageCount }, function (_, index) {
    const pageNumber = index + 1;
    return '<button type="button" class="page-num-btn' + (pageNumber === currentPage ? ' active' : '') +
      '" aria-current="' + (pageNumber === currentPage ? 'page' : 'false') +
      '" onclick="handlePaginationClick(this, ' + pageNumber + ')">' + pageNumber + '</button>';
  }).join('');

  pagination.innerHTML =
    '<button type="button" class="page-num-btn" aria-label="Previous page"' +
      (currentPage === 1 ? ' disabled' : '') +
      ' onclick="handlePaginationStep(this, -1)">&lsaquo;</button>' +
    pageButtons +
    '<button type="button" class="page-num-btn" aria-label="Next page"' +
      (currentPage === pageCount ? ' disabled' : '') +
      ' onclick="handlePaginationStep(this, 1)">&rsaquo;</button>';
}

// สั่งวาดตารางใหม่ตามชื่อคีย์ของตารางเมื่อเปลี่ยนหน้า
function renderTableByKey(tableKey) {
  if (tableKey === 'products') renderProductTable();
  else if (tableKey === 'admins') renderAdminTable();
  else if (tableKey === 'members') renderMemberTable();
}

// จัดการเมื่อผู้ใช้คลิกหมายเลขหน้าโดยตรง
function handlePaginationClick(btnEl, pageNumber) {
  const pagination = btnEl.closest('.pagination-bar');
  const tableKey = pagination && pagination.dataset.pagination;
  if (!tableKey || !Object.prototype.hasOwnProperty.call(currentTablePages, tableKey)) return;

  const pageCount = Math.ceil(getFilteredListByKey(tableKey).length / TABLE_PAGE_SIZE);
  if (pageNumber < 1 || pageNumber > pageCount || pageNumber === currentTablePages[tableKey]) return;

  currentTablePages[tableKey] = pageNumber;
  renderTableByKey(tableKey);
  showToast('Viewing page ' + pageNumber);
}

// จัดการเมื่อผู้ใช้คลิกปุ่มลูกศรเลื่อนหน้าก่อนหน้า (<) หรือหน้าถัดไป (>)
function handlePaginationStep(btnEl, direction) {
  const pagination = btnEl.closest('.pagination-bar');
  const tableKey = pagination && pagination.dataset.pagination;
  if (!tableKey || !Object.prototype.hasOwnProperty.call(currentTablePages, tableKey)) return;

  const pageCount = Math.ceil(getFilteredListByKey(tableKey).length / TABLE_PAGE_SIZE);
  const nextPage = Math.max(1, Math.min(pageCount, currentTablePages[tableKey] + direction));
  if (nextPage !== currentTablePages[tableKey]) {
    currentTablePages[tableKey] = nextPage;
    renderTableByKey(tableKey);
  }
  showToast(direction > 0 ? 'Next page' : 'Previous page');
}

// ============================================================================
// 5. PAGE 1: ADMINISTRATOR LOGIN PAGE (ระบบเข้าสู่ระบบผู้ดูแลระบบ)
// ============================================================================

// สลับการแสดงผลช่องรหัสผ่านระหว่างซ่อน ('password') กับแสดงข้อความ ('text') พร้อมเปลี่ยนไอคอนดวงตา
function togglePasswordVisibility(inputId, btnEl) {
  const input = document.getElementById(inputId);
  if (!input) return;

  const isHidden = input.type === 'password';
  input.type = isHidden ? 'text' : 'password';

  const icon = btnEl ? btnEl.querySelector('img') : null;
  if (icon) {
    icon.src = isHidden ? 'assets/icons/eye-open.png' : 'assets/icons/eye-off.png';
    btnEl.setAttribute('aria-label', isHidden ? 'Hide password' : 'Show password');
  }
}

// ตรวจสอบการล็อกอินของผู้ดูแลระบบ บันทึกชื่อผู้ดูแลลงใน localStorage และเปลี่ยนหน้าไปยัง Product Management
function handleAdminLogin(event) {
  if (event) event.preventDefault();
  showToast('Administrator sign-in is unavailable. Please reload and try again.');
}

// ============================================================================
// 6. PAGE 2: PRODUCT MANAGEMENT (ค้นหา แสดงผล เพิ่ม แก้ไข ลบ และอัปโหลดรูปสินค้า)
// ============================================================================

// อ่านไฟล์รูปภาพที่ผู้ใช้อัปโหลด (PNG/JPG) ตรวจสอบขนาดไฟล์ และแสดงภาพตัวอย่าง (Preview) ใน Dropzone
function handleProductImageSelection(mode, field, input) {
  const file = input.files && input.files[0];
  if (!file) return;
  const maxSize = field === 'image' ? 2 * 1024 * 1024 : 5 * 1024 * 1024;
  if (!['image/png', 'image/jpeg'].includes(file.type)) {
    input.value = '';
    showToast('Choose a PNG or JPG image.');
    return;
  }
  if (file.size > maxSize) {
    input.value = '';
    showToast('Image must be no larger than ' + (field === 'image' ? '2 MB.' : '5 MB.'));
    return;
  }

  const reader = new FileReader();
  reader.onload = function () {
    if (typeof reader.result !== 'string') {
      showToast('Could not load the selected image. Please try again.');
      return;
    }
    selectedProductImages[mode][field] = reader.result;
    const previewId = mode === 'add'
      ? (field === 'image' ? 'add-prod-image-preview' : 'add-prod-additional-image-preview')
      : (field === 'image' ? 'edit-prod-img-preview' : 'edit-prod-add-img-preview');
    const preview = document.getElementById(previewId);
    if (!preview) return;
    preview.src = reader.result;
    preview.hidden = false;
    preview.closest('.upload-dropzone').classList.add('has-image');
  };
  reader.onerror = function () {
    input.value = '';
    showToast('Could not read the selected image. Please try again.');
  };
  reader.readAsDataURL(file);
}

// รองรับการลากไฟล์รูปภาพมาวาง (Drag & Drop) ลงในกรอบอัปโหลดของฟอร์มสินค้า
function handleProductImageDrop(event, mode, field, inputId) {
  event.preventDefault();
  event.currentTarget.classList.remove('dragover');
  const input = document.getElementById(inputId);
  const files = event.dataTransfer && event.dataTransfer.files;
  if (!input || !files || files.length === 0) return;
  input.files = files;
  handleProductImageSelection(mode, field, input);
}

// วาดแถวข้อมูลสินค้าลงในตาราง #product-table-body พร้อมปุ่มแก้ไขและลบ
function renderProductTable() {
  const tbody = document.getElementById('product-table-body');
  if (!tbody) return;

  const pageItems = getTablePageItems('products', filteredProducts);
  renderTablePagination('products', filteredProducts.length);
  if (filteredProducts.length === 0) {
    tbody.innerHTML = '<tr><td class="empty-state-cell" colspan="6">No products match your search criteria. Click "Clear" to view all products.</td></tr>';
    return;
  }

  tbody.innerHTML = pageItems.map(function (item) {
    return (
      '<tr>' +
        '<td><strong>' + item.code + '</strong></td>' +
        '<td>' +
          '<figure class="product-thumb-figure">' +
            '<img src="' + item.image + '" alt="' + item.name + '" class="product-thumb-img" />' +
          '</figure>' +
        '</td>' +
        '<td>' + item.name + '</td>' +
        '<td>' + item.category + '</td>' +
        '<td>' + formatTHB(item.price) + '</td>' +
        '<td>' +
          createActionButtonsHTML(
            'Edit Product',
            'openEditProductModal(\'' + item.code + '\')',
            'Delete Product',
            'requestDeleteProduct(\'' + item.code + '\')'
          ) +
        '</td>' +
      '</tr>'
    );
  }).join('');
}

// ค้นหาสินค้าแบบหลายเงื่อนไข (รหัสสินค้า, ชื่อ, หมวดหมู่, วัสดุ, และช่วงราคาต่ำสุด-สูงสุด)
function handleProductSearch(event) {
  if (event) event.preventDefault();
  const materialControl = document.getElementById('search-prod-material');
  if (materialControl) materialControl.open = false;

  const codeVal = (document.getElementById('search-prod-code')?.value || '').trim().toLowerCase();
  const nameVal = (document.getElementById('search-prod-name')?.value || '').trim().toLowerCase();
  const minPriceStr = (document.getElementById('search-prod-min-price')?.value || '').trim();
  const maxPriceStr = (document.getElementById('search-prod-max-price')?.value || '').trim();
  const categoryVal = (document.getElementById('search-prod-category')?.value || '').trim();
  const materialVals = getSelectedMaterials('search-prod-material');

  const minPrice = minPriceStr !== '' ? parseFloat(minPriceStr) : null;
  const maxPrice = maxPriceStr !== '' ? parseFloat(maxPriceStr) : null;

  filteredProducts = productsData.filter(function (p) {
    if (codeVal && !p.code.toLowerCase().includes(codeVal)) return false;
    if (nameVal && !p.name.toLowerCase().includes(nameVal)) return false;
    if (categoryVal && p.category !== categoryVal) return false;
    if (materialVals.length) {
      const productMaterials = getProductMaterialText(p.material)
        .split(',')
        .map(function (material) { return material.trim().toLowerCase(); });
      if (!materialVals.every(function (material) {
        return productMaterials.includes(material.toLowerCase());
      })) return false;
    }
    if (minPrice !== null && !isNaN(minPrice) && p.price < minPrice) return false;
    if (maxPrice !== null && !isNaN(maxPrice) && p.price > maxPrice) return false;
    return true;
  });

  currentTablePages.products = 1;
  renderProductTable();
  showToast('Found ' + filteredProducts.length + ' product(s).');
}

// ล้างค่าในฟอร์มค้นหาสินค้าและแสดงสินค้าทั้งหมด (Select All)
function resetProductSearch() {
  const form = document.getElementById('product-search-form');
  if (form) form.reset();
  updateMaterialSelection('search-prod-material');
  const materialControl = document.getElementById('search-prod-material');
  if (materialControl) materialControl.open = false;
  filteredProducts = productsData.slice();
  currentTablePages.products = 1;
  renderProductTable();
  showToast('Showing all ' + filteredProducts.length + ' products.');
}

// เปิดหน้าต่าง Modal สำหรับเพิ่มสินค้าใหม่ พร้อมรีเซ็ตค่าและรูปตัวอย่างเดิม
function openAddProductModal() {
  const form = document.getElementById('add-product-form');
  if (form) form.reset();
  selectedProductImages.add.image = '';
  selectedProductImages.add.additionalImage = '';
  ['add-prod-image-preview', 'add-prod-additional-image-preview'].forEach(function (id) {
    const preview = document.getElementById(id);
    if (preview) {
      preview.removeAttribute('src');
      preview.hidden = true;
      preview.closest('.upload-dropzone').classList.remove('has-image');
    }
  });
  ['add-prod-image', 'add-prod-additional-image'].forEach(function (id) {
    const input = document.getElementById(id);
    if (input) input.value = '';
  });
  setSelectedMaterials('add-prod-material', []);
  openModalById('add-product-modal');
}

// บันทึกสินค้าใหม่จากฟอร์ม Add New Product เข้าสู่รายการสินค้าและอัปเดตตาราง
function submitAddProduct(event) {
  if (event) event.preventDefault();
  const materials = getSelectedMaterials('add-prod-material');
  if (!materials.length) {
    showToast('Select at least one material.');
    return;
  }
  const code = (document.getElementById('add-prod-code')?.value || '').trim() || ('NW-G-P' + (productsData.length + 1));
  if (productsData.some(function (product) { return product.code.toLowerCase() === code.toLowerCase(); })) {
    showToast('Product code ' + code + ' already exists.');
    return;
  }
  const name = (document.getElementById('add-prod-name')?.value || '').trim() || 'New Signature Piece';
  const category = document.getElementById('add-prod-category')?.value || 'Earrings';
  const size = document.getElementById('add-prod-size')?.value || 'Fixed Size';
  const weight = parseFloat(document.getElementById('add-prod-weight')?.value) || 10.0;
  const price = parseFloat(document.getElementById('add-prod-price')?.value) || 5500.00;
  const dimensions = (document.getElementById('add-prod-dimensions')?.value || '').trim() || 'Standard fit';
  const description = (document.getElementById('add-prod-description')?.value || '').trim() || 'Handcrafted demi-fine jewelry piece.';

  const defaultImg = productsData[0] ? productsData[0].image : '';
  const defaultAddImg = productsData[0] ? productsData[0].additionalImage : '';

  productsData.unshift({
    code: code,
    name: name,
    category: category,
    material: materials,
    size: size,
    weight: weight,
    price: price,
    dimensions: dimensions,
    description: description,
    image: selectedProductImages.add.image || defaultImg,
    additionalImage: selectedProductImages.add.additionalImage || defaultAddImg
  });

  filteredProducts = productsData.slice();
  currentTablePages.products = Math.ceil(filteredProducts.length / TABLE_PAGE_SIZE);
  renderProductTable();
  closeModalById('add-product-modal');
  showToast('Added product "' + name + '" (' + code + ').');
}

// เปิดหน้าต่าง Modal แก้ไขสินค้า พร้อมดึงข้อมูลเดิมของสินค้าชิ้นนั้นมาเติมลงในฟอร์ม
function openEditProductModal(code) {
  const prod = productsData.find(function (p) { return p.code === code; });
  if (!prod) return;

  document.getElementById('edit-prod-original-code').value = prod.code;
  document.getElementById('edit-prod-code').value = prod.code;
  document.getElementById('edit-prod-name').value = prod.name;
  document.getElementById('edit-prod-category').value = prod.category;
  refreshCustomSelect('edit-prod-category');
  setSelectedMaterials('edit-prod-material', prod.material);
  document.getElementById('edit-prod-size').value = prod.size;
  refreshCustomSelect('edit-prod-size');
  document.getElementById('edit-prod-weight').value = prod.weight;
  document.getElementById('edit-prod-price').value = prod.price;
  document.getElementById('edit-prod-dimensions').value = prod.dimensions;
  document.getElementById('edit-prod-description').value = prod.description;

  const imgPreview = document.getElementById('edit-prod-img-preview');
  const addImgPreview = document.getElementById('edit-prod-add-img-preview');
  selectedProductImages.edit.image = '';
  selectedProductImages.edit.additionalImage = '';
  ['edit-prod-image', 'edit-prod-additional-image'].forEach(function (id) {
    const input = document.getElementById(id);
    if (input) input.value = '';
  });
  if (imgPreview) {
    imgPreview.src = prod.image;
    imgPreview.closest('.upload-dropzone').classList.add('has-image');
  }
  if (addImgPreview) {
    addImgPreview.src = prod.additionalImage;
    addImgPreview.closest('.upload-dropzone').classList.add('has-image');
  }

  openModalById('edit-product-modal');
}

// แสดงหน้าต่างยืนยัน (Confirmation Modal) ก่อนบันทึกการอัปเดตข้อมูลสินค้า
function requestUpdateProduct(event) {
  if (event) event.preventDefault();
  const materials = getSelectedMaterials('edit-prod-material');
  if (!materials.length) {
    showToast('Select at least one material.');
    return;
  }
  openConfirmModal(
    'Are you sure you want to <u>update</u> this product?',
    function () {
      const origCode = document.getElementById('edit-prod-original-code').value;
      const prod = productsData.find(function (p) { return p.code === origCode; });
      if (prod) {
        const updatedCode = document.getElementById('edit-prod-code').value.trim() || prod.code;
        if (productsData.some(function (product) {
          return product !== prod && product.code.toLowerCase() === updatedCode.toLowerCase();
        })) {
          showToast('Product code ' + updatedCode + ' already exists.');
          return;
        }
        prod.code = updatedCode;
        prod.name = document.getElementById('edit-prod-name').value.trim() || prod.name;
        prod.category = document.getElementById('edit-prod-category').value;
        prod.material = materials;
        prod.size = document.getElementById('edit-prod-size').value;
        prod.weight = parseFloat(document.getElementById('edit-prod-weight').value) || prod.weight;
        prod.price = parseFloat(document.getElementById('edit-prod-price').value) || prod.price;
        prod.dimensions = document.getElementById('edit-prod-dimensions').value;
        prod.description = document.getElementById('edit-prod-description').value;
        if (selectedProductImages.edit.image) prod.image = selectedProductImages.edit.image;
        if (selectedProductImages.edit.additionalImage) prod.additionalImage = selectedProductImages.edit.additionalImage;
      }
      filteredProducts = productsData.slice();
      currentTablePages.products = 1;
      renderProductTable();
      closeModalById('edit-product-modal');
      showToast('Updated product ' + origCode + ' successfully.');
    }
  );
}

// แสดงหน้าต่างยืนยัน (Confirmation Modal) ก่อนลบสินค้าออกจากรายการ
function requestDeleteProduct(code) {
  openConfirmModal(
    'Are you sure you want to <u>delete</u> this product?',
    function () {
      productsData = productsData.filter(function (p) { return p.code !== code; });
      filteredProducts = filteredProducts.filter(function (p) { return p.code !== code; });
      renderProductTable();
      showToast('Deleted product ' + code + '.');
    }
  );
}

// ============================================================================
// 7. PAGE 3: ADMIN ACCOUNT MANAGEMENT (ค้นหา แสดงผล เพิ่ม แก้ไข และลบบัญชีผู้ดูแลระบบ)
// ============================================================================

// วาดแถวข้อมูลบัญชีผู้ดูแลระบบลงในตาราง #admin-table-body
function renderAdminTable() {
  const tbody = document.getElementById('admin-table-body');
  if (!tbody) return;

  const pageItems = getTablePageItems('admins', filteredAdmins);
  renderTablePagination('admins', filteredAdmins.length);
  if (filteredAdmins.length === 0) {
    tbody.innerHTML = '<tr><td class="empty-state-cell" colspan="6">No administrator accounts match your search criteria.</td></tr>';
    return;
  }

  tbody.innerHTML = pageItems.map(function (adm) {
    const fullName = adm.firstName + ' ' + adm.lastName;
    const badgeClass = adm.status === 'Active' ? 'status-badge active' : 'status-badge inactive';
    return (
      '<tr>' +
        '<td><strong>' + adm.id + '</strong></td>' +
        '<td>' + adm.username + '</td>' +
        '<td>' + fullName + '</td>' +
        '<td>' + adm.email + '</td>' +
        '<td><span class="' + badgeClass + '">' + adm.status + '</span></td>' +
        '<td>' +
          createActionButtonsHTML(
            'Edit Admin Account',
            'openEditAdminModal(\'' + adm.id + '\')',
            'Delete Admin Account',
            'requestDeleteAdmin(\'' + adm.id + '\')'
          ) +
        '</td>' +
      '</tr>'
    );
  }).join('');
}

// ฟังก์ชันตัวกรองบัญชีผู้ใช้ส่วนกลาง (ใช้ร่วมกันระหว่างการค้นหา Admin และการค้นหา Member)
function filterAccountsByQuery(sourceList, prefix) {
  const idVal = (document.getElementById('search-' + prefix + '-id')?.value || '').trim().toLowerCase();
  const userVal = (document.getElementById('search-' + prefix + '-username')?.value || '').trim().toLowerCase();
  const nameVal = (document.getElementById('search-' + prefix + '-fullname')?.value || '').trim().toLowerCase();
  const emailVal = (document.getElementById('search-' + prefix + '-email')?.value || '').trim().toLowerCase();
  const statusVal = (document.getElementById('search-' + prefix + '-status')?.value || '').trim();

  return sourceList.filter(function (acc) {
    const fullName = (acc.firstName + ' ' + acc.lastName).toLowerCase();
    if (idVal && !acc.id.toLowerCase().includes(idVal)) return false;
    if (userVal && !acc.username.toLowerCase().includes(userVal)) return false;
    if (nameVal && !fullName.includes(nameVal)) return false;
    if (emailVal && !acc.email.toLowerCase().includes(emailVal)) return false;
    if (statusVal && acc.status !== statusVal) return false;
    return true;
  });
}

// ค้นหาบัญชีผู้ดูแลระบบตามเงื่อนไขที่ระบุในฟอร์ม
function handleAdminSearch(event) {
  if (event) event.preventDefault();
  filteredAdmins = filterAccountsByQuery(adminsData, 'admin');
  currentTablePages.admins = 1;
  renderAdminTable();
  showToast('Found ' + filteredAdmins.length + ' admin account(s).');
}

// ล้างค่าการค้นหาผู้ดูแลระบบและแสดงบัญชีทั้งหมด
function resetAdminSearch() {
  const form = document.getElementById('admin-search-form');
  if (form) form.reset();
  filteredAdmins = adminsData.slice();
  currentTablePages.admins = 1;
  renderAdminTable();
  showToast('Showing all ' + filteredAdmins.length + ' admin accounts.');
}

// เปิดหน้าต่าง Modal สำหรับเพิ่มบัญชีผู้ดูแลระบบใหม่
function openAddAdminModal() {
  const form = document.getElementById('add-admin-form');
  if (form) form.reset();
  openModalById('add-admin-modal');
}

// บันทึกบัญชีผู้ดูแลระบบใหม่จากฟอร์ม Add New Admin ลงในรายการข้อมูล
function submitAddAdmin(event) {
  if (event) event.preventDefault();
  const id = (document.getElementById('add-admin-id')?.value || '').trim();
  if (!id) {
    showToast('Admin ID is required.');
    return;
  }
  if (adminsData.some(function (admin) { return admin.id.toLowerCase() === id.toLowerCase(); })) {
    showToast('Admin ID ' + id + ' already exists.');
    return;
  }
  const firstName = (document.getElementById('add-admin-fname')?.value || '').trim() || 'Admin';
  const lastName = (document.getElementById('add-admin-lname')?.value || '').trim() || 'User';
  const email = (document.getElementById('add-admin-email')?.value || '').trim() || 'admin@chinprod.com';
  const username = (document.getElementById('add-admin-username')?.value || '').trim() || firstName;
  const phone = (document.getElementById('add-admin-phone')?.value || '').trim();
  const status = document.getElementById('add-admin-status')?.value || 'Active';

  adminsData.push({
    id: id,
    firstName: firstName,
    lastName: lastName,
    username: username,
    email: email,
    phone: phone,
    password: '••••••••••',
    status: status
  });

  filteredAdmins = adminsData.slice();
  currentTablePages.admins = Math.ceil(filteredAdmins.length / TABLE_PAGE_SIZE);
  renderAdminTable();
  closeModalById('add-admin-modal');
  showToast('Added administrator account ' + id + ' (' + username + ').');
}

// เปิดหน้าต่าง Modal แก้ไขบัญชีผู้ดูแลระบบ พร้อมดึงข้อมูลเดิมมาแสดงในฟอร์ม
function openEditAdminModal(id) {
  const adm = adminsData.find(function (a) { return a.id === id; });
  if (!adm) return;

  document.getElementById('edit-admin-original-id').value = adm.id;
  document.getElementById('edit-admin-id').value = adm.id;
  document.getElementById('edit-admin-fname').value = adm.firstName;
  document.getElementById('edit-admin-lname').value = adm.lastName;
  document.getElementById('edit-admin-email').value = adm.email;
  document.getElementById('edit-admin-username').value = adm.username;
  document.getElementById('edit-admin-phone').value = adm.phone || '';
  document.getElementById('edit-admin-status').value = adm.status;
  refreshCustomSelect('edit-admin-status');

  openModalById('edit-admin-modal');
}

// แสดงหน้าต่างยืนยันก่อนอัปเดตข้อมูลบัญชีผู้ดูแลระบบ
function requestUpdateAdmin(event) {
  if (event) event.preventDefault();
  openConfirmModal(
    'Are you sure you want to <u>update</u> this account?',
    function () {
      const origId = document.getElementById('edit-admin-original-id').value;
      const adm = adminsData.find(function (a) { return a.id === origId; });
      if (adm) {
        const updatedId = document.getElementById('edit-admin-id').value.trim() || adm.id;
        if (adminsData.some(function (admin) {
          return admin !== adm && admin.id.toLowerCase() === updatedId.toLowerCase();
        })) {
          showToast('Admin ID ' + updatedId + ' already exists.');
          return;
        }
        adm.id = updatedId;
        adm.firstName = document.getElementById('edit-admin-fname').value.trim() || adm.firstName;
        adm.lastName = document.getElementById('edit-admin-lname').value.trim() || adm.lastName;
        adm.email = document.getElementById('edit-admin-email').value.trim() || adm.email;
        adm.username = document.getElementById('edit-admin-username').value.trim() || adm.username;
        adm.phone = document.getElementById('edit-admin-phone').value.trim();
        adm.status = document.getElementById('edit-admin-status').value;
      }
      filteredAdmins = adminsData.slice();
      currentTablePages.admins = 1;
      renderAdminTable();
      closeModalById('edit-admin-modal');
      showToast('Updated administrator account ' + origId + '.');
    }
  );
}

// แสดงหน้าต่างยืนยันก่อนลบบัญชีผู้ดูแลระบบ
function requestDeleteAdmin(id) {
  openConfirmModal(
    'Are you sure you want to <u>delete</u> this account?',
    function () {
      adminsData = adminsData.filter(function (a) { return a.id !== id; });
      filteredAdmins = filteredAdmins.filter(function (a) { return a.id !== id; });
      renderAdminTable();
      showToast('Deleted administrator account ' + id + '.');
    }
  );
}

// ============================================================================
// 8. PAGE 4: MEMBER ACCOUNT MANAGEMENT (ค้นหา แสดงผล แก้ไข และลบบัญชีสมาชิก)
// ============================================================================

// วาดแถวข้อมูลบัญชีสมาชิกลงในตาราง #member-table-body
function renderMemberTable() {
  const tbody = document.getElementById('member-table-body');
  if (!tbody) return;

  const pageItems = getTablePageItems('members', filteredMembers);
  renderTablePagination('members', filteredMembers.length);
  if (filteredMembers.length === 0) {
    tbody.innerHTML = '<tr><td class="empty-state-cell" colspan="6">No member accounts match your search criteria.</td></tr>';
    return;
  }

  tbody.innerHTML = pageItems.map(function (mem) {
    const fullName = mem.firstName + ' ' + mem.lastName;
    const badgeClass = mem.status === 'Active' ? 'status-badge active' : 'status-badge inactive';
    return (
      '<tr>' +
        '<td><strong>' + mem.id + '</strong></td>' +
        '<td>' + mem.username + '</td>' +
        '<td>' + fullName + '</td>' +
        '<td>' + mem.email + '</td>' +
        '<td><span class="' + badgeClass + '">' + mem.status + '</span></td>' +
        '<td>' +
          createActionButtonsHTML(
            'Edit Member Account',
            'openEditMemberModal(\'' + mem.id + '\')',
            'Delete Member Account',
            'requestDeleteMember(\'' + mem.id + '\')'
          ) +
        '</td>' +
      '</tr>'
    );
  }).join('');
}

// ค้นหาบัญชีสมาชิกตามเงื่อนไขที่ระบุในฟอร์ม
function handleMemberSearch(event) {
  if (event) event.preventDefault();
  filteredMembers = filterAccountsByQuery(membersData, 'member');
  currentTablePages.members = 1;
  renderMemberTable();
  showToast('Found ' + filteredMembers.length + ' member account(s).');
}

// ล้างค่าการค้นหาสมาชิกและแสดงบัญชีทั้งหมด
function resetMemberSearch() {
  const form = document.getElementById('member-search-form');
  if (form) form.reset();
  filteredMembers = membersData.slice();
  currentTablePages.members = 1;
  renderMemberTable();
  showToast('Showing all ' + filteredMembers.length + ' member accounts.');
}

// เปิดหน้าต่าง Modal แก้ไขข้อมูลสมาชิก พร้อมดึงข้อมูลเดิมมาแสดงในฟอร์ม (โดยวันที่สมัครเป็นแบบอ่านอย่างเดียว)
function openEditMemberModal(id) {
  const mem = membersData.find(function (m) { return m.id === id; });
  if (!mem) return;

  document.getElementById('edit-member-original-id').value = mem.id;
  document.getElementById('edit-member-id').value = mem.id;
  document.getElementById('edit-member-fname').value = mem.firstName;
  document.getElementById('edit-member-lname').value = mem.lastName;
  document.getElementById('edit-member-username').value = mem.username;
  document.getElementById('edit-member-email').value = mem.email;
  document.getElementById('edit-member-phone').value = mem.phone;
  document.getElementById('edit-member-regdate').value = mem.registeredDate;
  document.getElementById('edit-member-status').value = mem.status;
  refreshCustomSelect('edit-member-status');
  document.getElementById('edit-member-address').value = mem.address;

  openModalById('edit-member-modal');
}

// แสดงหน้าต่างยืนยันก่อนอัปเดตข้อมูลบัญชีสมาชิก
function requestUpdateMember(event) {
  if (event) event.preventDefault();
  openConfirmModal(
    'Are you sure you want to <u>update</u> this account?',
    function () {
      const origId = document.getElementById('edit-member-original-id').value;
      const mem = membersData.find(function (m) { return m.id === origId; });
      if (mem) {
        const updatedId = document.getElementById('edit-member-id').value.trim() || mem.id;
        if (membersData.some(function (member) {
          return member !== mem && member.id.toLowerCase() === updatedId.toLowerCase();
        })) {
          showToast('Member ID ' + updatedId + ' already exists.');
          return;
        }
        mem.id = updatedId;
        mem.firstName = document.getElementById('edit-member-fname').value.trim() || mem.firstName;
        mem.lastName = document.getElementById('edit-member-lname').value.trim() || mem.lastName;
        mem.username = document.getElementById('edit-member-username').value.trim() || mem.username;
        mem.email = document.getElementById('edit-member-email').value.trim() || mem.email;
        mem.phone = document.getElementById('edit-member-phone').value.trim() || mem.phone;
        mem.status = document.getElementById('edit-member-status').value;
        mem.address = document.getElementById('edit-member-address').value.trim() || mem.address;
      }
      filteredMembers = membersData.slice();
      currentTablePages.members = 1;
      renderMemberTable();
      closeModalById('edit-member-modal');
      showToast('Updated member account ' + (mem ? mem.id : origId) + ' (' + (mem ? mem.status : '') + ').');
    }
  );
}

// แสดงหน้าต่างยืนยันก่อนลบบัญชีสมาชิก
function requestDeleteMember(id) {
  openConfirmModal(
    'Are you sure you want to <u>delete</u> this account?',
    function () {
      membersData = membersData.filter(function (m) { return m.id !== id; });
      filteredMembers = filteredMembers.filter(function (m) { return m.id !== id; });
      renderMemberTable();
      showToast('Deleted member account ' + id + '.');
    }
  );
}

// ============================================================================
// 9. MODAL & CONFIRMATION DIALOG UTILITIES (การเปิด-ปิด Modal และกล่องยืนยันส่วนกลาง)
// ============================================================================

// เปิดหน้าต่าง Modal ตาม ID ที่ระบุ
function openModalById(modalId) {
  const el = document.getElementById(modalId);
  if (el) el.classList.add('open');
}

// ปิดหน้าต่าง Modal ตาม ID ที่ระบุ
function closeModalById(modalId) {
  const el = document.getElementById(modalId);
  if (el) el.classList.remove('open');
}

// สร้างหน้าต่างยืนยันการแก้ไข/ลบ (Confirmation Modal) จากจุดเดียวใน JS เพื่อใช้ร่วมกันทุกหน้าจัดการ
function initializeConfirmationModal() {
  const backdrop = document.createElement('div');
  backdrop.id = 'confirm-action-modal';
  backdrop.className = 'modal-backdrop';
  backdrop.setAttribute('role', 'dialog');
  backdrop.setAttribute('aria-modal', 'true');
  backdrop.setAttribute('aria-labelledby', 'confirm-modal-message');

  const dialog = document.createElement('article');
  dialog.className = 'confirm-dialog';

  const message = document.createElement('p');
  message.id = 'confirm-modal-message';
  message.className = 'confirm-message';
  message.innerHTML = 'Are you sure you want to <u>update</u> this item?';

  const buttonRow = document.createElement('div');
  buttonRow.className = 'confirm-btn-row';

  const cancelButton = document.createElement('button');
  cancelButton.type = 'button';
  cancelButton.className = 'btn-clear';
  cancelButton.textContent = 'Cancel';
  cancelButton.addEventListener('click', function () {
    closeModalById('confirm-action-modal');
  });

  const confirmButton = document.createElement('button');
  confirmButton.type = 'button';
  confirmButton.className = 'btn-search';
  confirmButton.textContent = 'Confirm';
  confirmButton.addEventListener('click', executeConfirmedAction);

  buttonRow.append(cancelButton, confirmButton);
  dialog.append(message, buttonRow);
  backdrop.appendChild(dialog);
  document.body.appendChild(backdrop);
}

// เปิดหน้าต่างยืนยันพร้อมกำหนดข้อความและฟังก์ชันที่จะทำงานเมื่อกดปุ่ม Confirm
function openConfirmModal(htmlMessage, onConfirm) {
  const msgEl = document.getElementById('confirm-modal-message');
  if (msgEl) msgEl.innerHTML = htmlMessage;
  pendingConfirmCallback = onConfirm;
  openModalById('confirm-action-modal');
}

// ประมวลผลคำสั่งที่รออยู่หลังจากผู้ใช้กดปุ่ม Confirm
function executeConfirmedAction() {
  closeModalById('confirm-action-modal');
  if (typeof pendingConfirmCallback === 'function') {
    const fn = pendingConfirmCallback;
    pendingConfirmCallback = null;
    fn();
  }
}

// ============================================================================
// 10. INITIALIZATION ON DOM CONTENT LOADED (เริ่มต้นระบบเมื่อโหลดหน้าเว็บเสร็จสมบูรณ์)
// ============================================================================
document.addEventListener('DOMContentLoaded', function () {
  // สร้าง Confirmation Modal และเติมตัวเลือกส่วนกลางลงในฟอร์มก่อนแปลงเป็น Custom Select
  initializeConfirmationModal();
  initializeSharedFormOptions();
  initializeMaterialOptions();
  initializeCustomSelects();
  initializePhoneInputs();
  initializeProductCodeInputs();

});