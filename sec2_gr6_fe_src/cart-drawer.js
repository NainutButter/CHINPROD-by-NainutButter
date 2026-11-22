(function () {
  const cartTriggerSelector = [
    'a[aria-label="Shopping cart"]',
    'a[aria-label="Cart"]',
    'button[aria-label="Cart"]',
    'button[aria-label="Shopping bag"]'
  ].join(',');

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function formatPrice(amount) {
    return `฿${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  }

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

    function updateBadges(items) {
      const quantity = items.reduce((total, item) => total + Math.max(0, Number(item.quantity) || 0), 0);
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

      const quantity = items.reduce((total, item) => total + Math.max(0, Number(item.quantity) || 0), 0);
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

    function open(trigger = document.activeElement) {
      returnFocusTarget = trigger;
      refresh();
      backdrop.hidden = false;
      document.body.classList.add('modal-open');
      backdrop.classList.add('is-open');
      closeButton.focus();
      cartTriggers.forEach((cartTrigger) => cartTrigger.setAttribute('aria-expanded', 'true'));
    }

    function close() {
      backdrop.classList.remove('is-open');
      document.body.classList.remove('modal-open');
      cartTriggers.forEach((trigger) => trigger.setAttribute('aria-expanded', 'false'));
      window.setTimeout(() => {
        if (!backdrop.classList.contains('is-open')) backdrop.hidden = true;
      }, 240);
      if (returnFocusTarget && typeof returnFocusTarget.focus === 'function') returnFocusTarget.focus();
    }

    cartTriggers.forEach((trigger) => {
      trigger.classList.add('cart-drawer-trigger');
      trigger.setAttribute('aria-haspopup', 'dialog');
      trigger.setAttribute('aria-expanded', 'false');
      trigger.addEventListener('click', (event) => {
        if (trigger instanceof HTMLAnchorElement) event.preventDefault();
        open(trigger);
      });
    });

    closeButton.addEventListener('click', close);
    continueButton.addEventListener('click', close);
    proceedButton.addEventListener('click', () => {
      window.location.href = '/chinprod_product_checkout/checkout.html';
    });

    backdrop.addEventListener('click', (event) => {
      if (event.target === backdrop) close();
    });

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
    window.addEventListener('storage', (event) => {
      if (event.key === 'cartItems') refresh();
    });

    refresh();
    window.ChinprodCartDrawer = { open, close, refresh };
  });
}());
