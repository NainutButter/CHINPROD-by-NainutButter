/** เตรียมตะกร้า ข้อมูลลูกค้า และการส่งคำสั่งซื้อเมื่อหน้า checkout โหลดเสร็จ */
document.addEventListener('DOMContentLoaded', async () => {
  const cartList = document.getElementById('checkoutCartList');
  const submitButton = document.getElementById('submitCheckout');
  const message = document.getElementById('checkoutMessage');
  /** จัดรูปแบบตัวเลขเป็นราคาบาทที่มีตัวคั่นหลักพันและทศนิยมสองตำแหน่ง */
  const money = (amount) => `฿${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  let cart = [];
  let signedIn = false;

  /**
   * Escape อักขระ HTML ก่อนนำข้อมูลจาก API หรือ localStorage ไปแสดง
   * @param {*} value ค่าที่ต้องแสดงใน markup
   * @returns {string} ข้อความที่แทนอักขระพิเศษด้วย HTML entities
   */
  function escapeHtml(value) {
    /** แทนอักขระ HTML ทีละตัวเพื่อป้องกันการแทรก markup จากข้อมูล */
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  /**
   * แสดงข้อความสถานะ checkout พร้อมกำหนดบทบาทการช่วยการเข้าถึง
   * @param {string} text ข้อความที่ต้องการแสดง
   * @param {boolean} [isError=false] ระบุว่าข้อความเป็นข้อผิดพลาดหรือไม่
   * @returns {void}
   * มีผลข้างเคียงเขียนข้อความและ role ลงในองค์ประกอบข้อความ หากไม่มีองค์ประกอบจะไม่ทำอะไร
   */
  function showMessage(text, isError = false) {
    if (!message) return;
    message.textContent = text;
    message.setAttribute('role', isError ? 'alert' : 'status');
  }

  /**
   * วาดรายการในตะกร้าและคำนวณยอดสินค้า ค่าจัดส่ง และยอดรวม
   * @returns {void}
   * มีผลข้างเคียงเขียน markup และยอดเงินลงใน DOM โดยใช้ข้อความสินค้าที่ escape แล้ว
   */
  function renderCart() {
    if (cart.length === 0) {
      cartList.innerHTML = '<p class="checkout-empty-cart">Your cart is empty. <a href="products.html">Browse products</a>.</p>';
    } else {
      /** สร้างบรรทัดสินค้าแต่ละรายการพร้อมปุ่มปรับจำนวนและนำออก */
      cartList.innerHTML = cart.map((item, index) => `
        <div class="checkout-cart-item">
          <div class="checkout-cart-item-main">
            <img class="checkout-cart-item-image" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">
            <div>
              <div class="checkout-cart-item-name">${escapeHtml(item.name)}</div>
              ${item.sizeLabel ? `<div class="checkout-cart-item-size">Size: ${escapeHtml(item.sizeLabel)}</div>` : ''}
              <div class="checkout-cart-item-unit-price">${money(item.price)}</div>
              <div class="checkout-cart-item-quantity">
                <button type="button" data-index="${index}" data-change="-1" aria-label="Decrease quantity">-</button>
                <span>${item.quantity}</span>
                <button type="button" data-index="${index}" data-change="1" aria-label="Increase quantity">+</button>
              </div>
            </div>
          </div>
          <div class="checkout-cart-item-summary">
            <div class="checkout-cart-item-total">${money(item.price * item.quantity)}</div>
            <button class="checkout-cart-item-remove" type="button" data-remove="${index}">Remove</button>
          </div>
        </div>
      `).join('');
    }

    /** รวมราคาสินค้าทั้งหมดก่อนบวกค่าจัดส่ง */
    const subtotal = cart.reduce((total, item) => total + Number(item.price) * item.quantity, 0);
    const shipping = cart.length ? 100 : 0;
    document.getElementById('subtotalPrice').textContent = money(subtotal);
    document.getElementById('shippingPrice').textContent = money(shipping);
    document.getElementById('grandTotal').textContent = money(subtotal + shipping);
  }

  /**
   * โหลดตะกร้าที่บันทึกไว้ เติมรายละเอียดล่าสุดจาก API และแสดงผล
   * @returns {Promise<void>}
   * มีผลข้างเคียงเรียก API เขียนข้อมูลตะกร้าที่ปรับแล้ว และแสดงข้อความ/รายการในหน้า
   * หากพบรายการเดิมที่ไม่มีรหัสสินค้าถูกต้อง จะแจ้งข้อผิดพลาดและแสดงตะกร้าว่าง
   */
  async function loadCart() {
    try {
      const saved = window.ChinprodCart.read();
      /** เติมข้อมูลล่าสุดของแต่ละรายการแบบ async และจำกัดจำนวนต่อรายการไว้ระหว่าง 1–100 */
      const details = await Promise.all(saved.map(async (item) => {
        const productId = Number(item.productId);
        if (!Number.isSafeInteger(productId) || productId < 1) {
          throw new Error('Your saved cart contains an item from the old demo catalog. Remove it and add the product again.');
        }
        const result = await window.ChinprodApi.request(`/api/products/${productId}`);
        return {
          productId,
          code: result.product.code,
          name: result.product.name,
          image: result.product.image,
          price: result.product.price,
          material: result.product.material,
          size: result.product.size,
          sizeLabel: result.product.sizeLabel || item.sizeLabel,
          dimensions: result.product.dimensions,
          quantity: Math.min(100, Math.max(1, Number(item.quantity) || 1))
        };
      }));
      cart = details;
      window.ChinprodCart.write(cart);
    } catch (error) {
      showMessage(error.message, true);
      cart = [];
    }
    renderCart();
  }

  /**
   * โหลดข้อมูลบัญชีและที่อยู่ที่บันทึกไว้เพื่อเติมฟอร์ม checkout
   * @returns {Promise<void>}
   * มีผลข้างเคียงอัปเดตสถานะ signedIn, ค่า input และข้อความพร้อมลิงก์เข้าสู่ระบบ
   */
  async function loadCustomer() {
    try {
      const result = await window.ChinprodApi.request('/api/auth/me');
      signedIn = true;
      document.getElementById('firstName').value = result.member.firstname;
      document.getElementById('lastName').value = result.member.lastname;
      document.getElementById('email').value = result.member.email;
      document.getElementById('phone').value = result.member.phone;
      const saved = await window.ChinprodApi.request('/api/orders/address');
      if (saved.address) {
        document.getElementById('houseNumber').value = saved.address.House_Num;
        document.getElementById('street').value = saved.address.Street;
        document.getElementById('subdistrict').value = saved.address.Subdistrict;
        document.getElementById('district').value = saved.address.District;
        document.getElementById('province').value = saved.address.Province;
        document.getElementById('postcode').value = saved.address.Postcode;
      }
    } catch (error) {
      signedIn = false;
      showMessage('Sign in before placing an order. ', true);
      const signInLink = document.createElement('a');
      signInLink.href = '/chinprod_page/signin.html';
      signInLink.textContent = 'Go to sign in';
      message.append(signInLink);
    }
  }

  /** จัดการการนำรายการออกหรือปรับจำนวนจากปุ่มในรายการ แล้วบันทึกและวาดตะกร้าใหม่ */
  cartList.addEventListener('click', (event) => {
    const removeButton = event.target.closest('[data-remove]');
    const changeButton = event.target.closest('[data-change]');
    if (removeButton) {
      cart.splice(Number(removeButton.dataset.remove), 1);
    } else if (changeButton) {
      const index = Number(changeButton.dataset.index);
      const next = cart[index].quantity + Number(changeButton.dataset.change);
      if (next < 1) cart.splice(index, 1);
      else if (next <= 100) cart[index].quantity = next;
    } else {
      return;
    }
    window.ChinprodCart.write(cart);
    renderCart();
  });

  /** ผูกแต่ละตัวเลือกการชำระเงินให้เลือกได้ด้วยการคลิกทั้งพื้นที่ตัวเลือก */
  document.querySelectorAll('.payment-option').forEach((option) => {
    /** ทำให้ตัวเลือกปัจจุบัน active และซิงก์สถานะ checked ของ radio */
    option.addEventListener('click', () => {
      /** ยกเลิกสถานะ active จากตัวเลือกอื่นก่อนเลือกตัวที่ถูกคลิก */
      document.querySelectorAll('.payment-option').forEach((item) => item.classList.remove('active'));
      option.classList.add('active');
      const radio = option.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
    });
  });

  /**
   * ตรวจสิทธิ์ ข้อมูลที่จำเป็น และส่งคำสั่งซื้อพร้อมที่อยู่จัดส่งไปยัง API
   * @returns {Promise<void>}
   * มีผลข้างเคียงส่งคำขอ สลับสถานะปุ่ม ล้างตะกร้า และแสดงผลสำเร็จหรือข้อผิดพลาด
   */
  submitButton.addEventListener('click', async () => {
    if (!signedIn) {
      showMessage('Sign in before placing an order. ', true);
      return;
    }
    if (!cart.length) {
      showMessage('Add at least one product to your cart before checking out.', true);
      return;
    }
    const requiredIds = ['firstName', 'lastName', 'email', 'phone', 'houseNumber', 'street', 'subdistrict', 'district', 'province', 'postcode', 'country'];
    /** หา input ตัวแรกที่ว่างหรือไม่ผ่าน validation เพื่อรายงานและย้ายโฟกัสให้ผู้ใช้ */
    const invalidField = requiredIds.map((id) => document.getElementById(id)).find((field) => !field.value.trim() || !field.checkValidity());
    if (invalidField) {
      invalidField.reportValidity();
      return;
    }

    submitButton.disabled = true;
    try {
      const selectedPayment = document.querySelector('input[name="payment"]:checked');
      const result = await window.ChinprodApi.request('/api/orders', {
        method: 'POST',
        body: {
          /** ส่งเฉพาะรหัสสินค้าและจำนวนที่ API ต้องใช้สร้างรายการสั่งซื้อ */
          items: cart.map((item) => ({ productId: item.productId, quantity: item.quantity })),
          paymentType: selectedPayment ? selectedPayment.value : 'card',
          shippingAddress: {
            houseNumber: document.getElementById('houseNumber').value.trim(),
            street: document.getElementById('street').value.trim(),
            subdistrict: document.getElementById('subdistrict').value.trim(),
            district: document.getElementById('district').value.trim(),
            province: document.getElementById('province').value.trim(),
            postcode: document.getElementById('postcode').value.trim(),
            country: document.getElementById('country').value.trim()
          }
        }
      });
      window.ChinprodCart.clear();
      cart = [];
      renderCart();
      showMessage(`Order #${result.order.id} saved. Status: Pending. Payment reference: ${result.order.transactionRef}. No payment was charged.`);
    } catch (error) {
      showMessage(error.message, true);
    } finally {
      submitButton.disabled = false;
    }
  });

  await Promise.all([loadCart(), loadCustomer()]);
});
