/** สร้างลอจิกแผงตะกร้าส่วนกลาง โดยรอ DOM พร้อมก่อนผูกการเปิด ปิด และจัดการรายการ */
(function () {
  const cartTriggerSelector = [
    'a[aria-label="Shopping cart"]',
    'a[aria-label="Cart"]',
    'button[aria-label="Cart"]',
    'button[aria-label="Shopping bag"]'
  ].join(',');

  /**
   * Escape อักขระพิเศษเพื่อให้ข้อความสินค้าแสดงเป็นข้อความ ไม่ถูกตีความเป็น HTML
   * @param {*} value ค่าที่ต้องนำไปแสดงใน markup
   * @returns {string} ข้อความที่แทนอักขระ HTML สำคัญด้วย entities
   */
  function escapeHtml(value) {
    /** แปลงอักขระ HTML ทีละตัวก่อนนำค่ากลับไปประกอบ markup */
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  /**
   * จัดรูปแบบจำนวนเงินเป็นเงินบาทและแสดงทศนิยมสองตำแหน่ง
   * @param {number|string} amount จำนวนเงินที่ต้องการแสดง
   * @returns {string} ข้อความราคาในรูปแบบ ฿1,234.00
   */
  function formatPrice(amount) {
    return `฿${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

  /** สร้างแผงตะกร้าและผูก event handler เมื่อโครงสร้างหน้าเว็บพร้อมใช้งาน */
  document.addEventListener('DOMContentLoaded', () => {
    if (!window.ChinprodCart) {
      console.error('Cart drawer requires cart-store.js.');
      return;
    }

    const cartTriggers = [...document.querySelectorAll(cartTriggerSelector)];
    if (!cartTriggers.length) return;

    let backdrop = document.getElementById('cartDrawer');
    if (!backdrop) {
      document.body.insertAdjacentHTML('beforeend', `
        <div class="cart-drawer-backdrop" id="cartDrawer" hidden>
          <section class="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cartDrawerTitle" tabindex="-1">
            <header class="cart-drawer-header">
              <div>
                <h2 id="cartDrawerTitle">Shopping Cart</h2>
                <span class="cart-drawer-count" id="cartDrawerCount">[ 0 ]</span>
              </div>
              <button class="cart-drawer-close" id="closeCartDrawer" type="button" aria-label="Close shopping cart">&times;</button>
            </header>
            <div class="cart-drawer-items" id="cartDrawerItems"></div>
            <footer class="cart-drawer-footer">
              <div class="cart-drawer-subtotal">
                <span>SUBTOTAL</span>
                <span id="cartDrawerSubtotal">฿0.00</span>
              </div>
              <div class="cart-drawer-actions">
                <button class="cart-continue-button" id="continueShopping" type="button">CONTINUE SHOPPING</button>
                <button class="cart-proceed-button" id="proceedToCheckout" type="button">PROCEED TO CHECKOUT</button>
              </div>
              <p class="cart-drawer-message" id="cartDrawerMessage" role="status" aria-live="polite"></p>
            </footer>
          </section>
        </div>
      `);
      backdrop = document.getElementById('cartDrawer');
    }

    const drawerItems = document.getElementById('cartDrawerItems');
    const drawerCount = document.getElementById('cartDrawerCount');
    const drawerSubtotal = document.getElementById('cartDrawerSubtotal');
    const drawerMessage = document.getElementById('cartDrawerMessage');
    const closeButton = document.getElementById('closeCartDrawer');
    const continueButton = document.getElementById('continueShopping');
    const proceedButton = document.getElementById('proceedToCheckout');
    let returnFocusTarget = null;

    /**
     * คำนวณยอดชิ้นและอัปเดต badge กับ aria-expanded ของปุ่มเปิดตะกร้าทุกจุด
     * @param {Array<object>} items รายการสินค้าในตะกร้าปัจจุบัน
     * @returns {void}
     * มีผลข้างเคียงสร้าง badge เมื่อยังไม่มี และแก้ข้อความ/สถานะ accessibility
     */
    function updateBadges(items) {
      /** รวมจำนวนชิ้น โดยไม่นับค่าจำนวนติดลบหรือค่าที่ไม่ใช่ตัวเลข */
      const quantity = items.reduce((total, item) => total + Math.max(0, Number(item.quantity) || 0), 0);
      /** ปรับ badge และสถานะการเปิดให้กับ trigger แต่ละตัวในส่วนหัว */
      cartTriggers.forEach((trigger) => {
        let badge = trigger.querySelector('#cartItemCount, #cartCount, [data-cart-item-count]');
        if (!badge) {
          badge = document.createElement('span');
          badge.className = 'cart-item-count';
          badge.dataset.cartItemCount = '';
          trigger.appendChild(badge);
        }
        badge.classList.add('cart-item-count');
        badge.textContent = String(quantity);
        badge.hidden = quantity === 0;
        trigger.setAttribute('aria-expanded', String(!backdrop.hidden && backdrop.classList.contains('is-open')));
      });
    }

    /**
     * อ่านตะกร้าใหม่ คำนวณยอดรวม และวาดรายการสินค้า/สถานะว่างในแผง
     * @returns {void}
     * มีผลข้างเคียงอัปเดตหลายส่วนของ DOM; หากอ่านข้อมูลไม่ได้จะแสดง error และปิดการ checkout
     */
    function refresh() {
      let items;
      try {
        items = window.ChinprodCart.read();
      } catch (error) {
        console.error('Could not read the saved cart:', error);
        drawerMessage.textContent = error.message;
        drawerMessage.setAttribute('role', 'alert');
        updateBadges([]);
        drawerCount.textContent = '[ 0 ]';
        drawerSubtotal.textContent = formatPrice(0);
        proceedButton.disabled = true;
        return;
      }

      /** นับจำนวนชิ้นทั้งหมดเพื่อใช้กับหัวแผงและตรวจว่าตะกร้าว่างหรือไม่ */
      const quantity = items.reduce((total, item) => total + Math.max(0, Number(item.quantity) || 0), 0);
      /** คำนวณยอดรวมจากราคาต่อชิ้นและจำนวนของแต่ละรายการ */
      const subtotal = items.reduce((total, item) => {
        return total + (Number(item.price) || 0) * (Number(item.quantity) || 0);
      }, 0);

      updateBadges(items);
      drawerCount.textContent = `[ ${quantity} ]`;
      drawerSubtotal.textContent = formatPrice(subtotal);
      proceedButton.disabled = quantity === 0;
      drawerMessage.textContent = '';
      drawerMessage.setAttribute('role', 'status');

      if (!items.length) {
        drawerItems.innerHTML = '<p class="cart-drawer-empty">Your cart is empty. Continue shopping to add an item.</p>';
        return;
      }

      /** สร้าง markup ของสินค้าแต่ละชิ้น รวมตัวเลือกขนาด ปรับจำนวน และลบรายการ */
      drawerItems.innerHTML = items.map((item, index) => {
        const name = escapeHtml(item.name || 'Product');
        const material = escapeHtml(item.material || item.dimensions || 'Jewellery');
        const quantityInCart = Math.min(100, Math.max(1, Number(item.quantity) || 1));
        const imageValue = String(item.image || '');
        let image = '';
        if (imageValue) {
          try {
            const imageUrl = new URL(imageValue, window.location.href);
            if (imageUrl.protocol === 'http:' || imageUrl.protocol === 'https:') image = imageUrl.href;
          } catch (error) {
            console.error('Could not display a cart item image:', error);
          }
        }

        return `
          <article class="cart-drawer-item">
            <img class="cart-drawer-item-image" src="${escapeHtml(image)}" alt="${name}">
            <div class="cart-drawer-item-details">
              <h3>${name}</h3>
              <p>${material}</p>
              ${item.sizeLabel ? `<p class="cart-drawer-item-size">Size: ${escapeHtml(item.sizeLabel)}</p>` : ''}
              <div class="cart-drawer-quantity" aria-label="Quantity">
                <button type="button" data-cart-change="-1" data-index="${index}" aria-label="Decrease quantity of ${name}">−</button>
                <span>${quantityInCart}</span>
                <button type="button" data-cart-change="1" data-index="${index}" aria-label="Increase quantity of ${name}">+</button>
              </div>
            </div>
            <div class="cart-drawer-item-price">${formatPrice((Number(item.price) || 0) * quantityInCart)}</div>
            <button type="button" class="cart-drawer-remove" data-cart-remove="${index}" aria-label="Remove ${name} from cart">Remove</button>
          </article>
        `;
      }).join('');
    }

    /**
     * เปิดแผงตะกร้า บันทึกจุดคืนโฟกัส รีเฟรชข้อมูล และย้ายโฟกัสเข้าแผง
     * @param {HTMLElement} [trigger=document.activeElement] องค์ประกอบที่จะคืนโฟกัสเมื่อปิด
     * @returns {void}
     * มีผลข้างเคียงเปลี่ยนคลาส/การมองเห็นของหน้า และปรับ aria-expanded ของปุ่มเปิด
     */
    function open(trigger = document.activeElement) {
      returnFocusTarget = trigger;
      refresh();
      backdrop.hidden = false;
      document.body.classList.add('modal-open');
      backdrop.classList.add('is-open');
      closeButton.focus();
      /** ซิงก์ aria-expanded ของปุ่มเปิดทุกตำแหน่งให้ประกาศว่า drawer เปิดอยู่ */
      cartTriggers.forEach((cartTrigger) => cartTrigger.setAttribute('aria-expanded', 'true'));
    }

    /**
     * ปิดแผง คืนสถานะหน้าและโฟกัสให้ปุ่มที่เปิดแผงหลังจบ transition
     * @returns {void}
     * มีผลข้างเคียงปรับคลาส DOM, aria-expanded, timer และโฟกัส
     */
    function close() {
      backdrop.classList.remove('is-open');
      document.body.classList.remove('modal-open');
      /** แจ้งสถานะปิดให้ปุ่มเปิดตะกร้าทั้งหมดก่อนคืนโฟกัส */
      cartTriggers.forEach((trigger) => trigger.setAttribute('aria-expanded', 'false'));
      /** ซ่อนพื้นหลังหลัง transition เฉพาะเมื่อแผงยังไม่ถูกเปิดซ้ำ */
      window.setTimeout(() => {
        if (!backdrop.classList.contains('is-open')) backdrop.hidden = true;
      }, 240);
      if (returnFocusTarget && typeof returnFocusTarget.focus === 'function') returnFocusTarget.focus();
    }

    /** เตรียมปุ่มที่เปิดแผงและดักการคลิกไว้เปิด drawer แทนการนำทางของลิงก์ */
    cartTriggers.forEach((trigger) => {
      trigger.classList.add('cart-drawer-trigger');
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-expanded', 'false');
      /** ป้องกันการนำทางหาก trigger เป็นลิงก์ แล้วเปิดแผงพร้อมเก็บจุดคืนโฟกัส */
      trigger.addEventListener('click', (event) => {
        if (trigger instanceof HTMLAnchorElement) event.preventDefault();
        open(trigger);
      });
    });

    closeButton.addEventListener('click', close);
    continueButton.addEventListener('click', close);
    /** นำผู้ใช้ไปหน้า checkout เมื่อกดปุ่มดำเนินการและข้อมูลตะกร้าผ่านเงื่อนไข */
    proceedButton.addEventListener('click', () => {
      window.location.href = '/chinprod_product_checkout/checkout.html';
    });

    /** ปิดแผงเมื่อคลิกเฉพาะพื้นที่ backdrop ไม่ใช่เนื้อหาภายใน dialog */
    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close();
    });

    /** จัดการการเพิ่ม/ลดจำนวนและลบสินค้าจากปุ่มภายในรายการ โดยตรวจดัชนีก่อนแก้ข้อมูล */
    drawerItems.addEventListener('click', (event) => {
      const removeButton = event.target.closest('[data-cart-remove]');
      const changeButton = event.target.closest('[data-cart-change]');
      if (!removeButton && !changeButton) return;

      try {
        const items = window.ChinprodCart.read();
        const index = Number(removeButton ? removeButton.dataset.cartRemove : changeButton.dataset.index);
        if (!Number.isSafeInteger(index) || !items[index]) return;

        if (removeButton) {
          items.splice(index, 1);
        } else {
          const nextQuantity = Number(items[index].quantity) + Number(changeButton.dataset.cartChange);
          if (nextQuantity < 1) items.splice(index, 1);
          else if (nextQuantity <= 100) items[index].quantity = nextQuantity;
        }

        window.ChinprodCart.write(items);
        drawerMessage.textContent = '';
        refresh();
      } catch (error) {
        console.error('Could not update the saved cart:', error);
        drawerMessage.textContent = error.message;
        drawerMessage.setAttribute('role', 'alert');
      }
    });

    /** รองรับ Escape เพื่อปิดแผงและดัก Tab เพื่อกักโฟกัสไว้ภายใน dialog */
    document.addEventListener('keydown', (event) => {
      if (backdrop.hidden || !backdrop.classList.contains('is-open')) return;
      if (event.key === 'Escape') {
        close();
        return;
      }
      if (event.key !== 'Tab') return;

      const focusable = [...backdrop.querySelectorAll('button:not(:disabled)')];
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    });

    window.addEventListener('chinprod:cart-updated', refresh);
    /** รีเฟรชแผงเมื่อ localStorage เปลี่ยนจากแท็บอื่น โดยสนใจเฉพาะข้อมูลตะกร้า */
    window.addEventListener('storage', (event) => {
      if (event.key === 'cartItems') refresh();
    });

    refresh();
    window.ChinprodCartDrawer = { open, close, refresh };
  });
}());
