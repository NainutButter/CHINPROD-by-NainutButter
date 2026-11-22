document.addEventListener('DOMContentLoaded', async () => {
  const cartList = document.getElementById('checkoutCartList');
  const submitButton = document.getElementById('submitCheckout');
  const message = document.getElementById('checkoutMessage');
  const money = (amount) => `฿${Number(amount).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
  let cart = [];
  let signedIn = false;

  function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function showMessage(text, isError = false) {
    if (!message) return;
    message.textContent = text;
    message.setAttribute('role', isError ? 'alert' : 'status');
  }

  function renderCart() {
    if (cart.length === 0) {
      cartList.innerHTML = '<p class="checkout-empty-cart">Your cart is empty. <a href="products.html">Browse products</a>.</p>';
    } else {
      cartList.innerHTML = cart.map((item, index) => `
        <div class="checkout-cart-item">
          <div class="checkout-cart-item-main">
            <img class="checkout-cart-item-image" src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">
            <div>
              <div class="checkout-cart-item-name">${escapeHtml(item.name)}</div>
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

    const subtotal = cart.reduce((total, item) => total + Number(item.price) * item.quantity, 0);
    const shipping = cart.length ? 100 : 0;
    document.getElementById('subtotalPrice').textContent = money(subtotal);
    document.getElementById('shippingPrice').textContent = money(shipping);
    document.getElementById('grandTotal').textContent = money(subtotal + shipping);
  }

  async function loadCart() {
    try {
      const saved = window.ChinprodCart.read();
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

  document.querySelectorAll('.payment-option').forEach((option) => {
    option.addEventListener('click', () => {
      document.querySelectorAll('.payment-option').forEach((item) => item.classList.remove('active'));
      option.classList.add('active');
      const radio = option.querySelector('input[type="radio"]');
      if (radio) radio.checked = true;
    });
  });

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
