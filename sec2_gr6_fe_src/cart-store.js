(function () {
  const STORAGE_KEY = 'cartItems';

  function read() {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    let items;
    try {
      items = JSON.parse(raw);
    } catch (error) {
      throw new Error('Your saved cart could not be read. Clear the damaged cart data to continue.');
    }
    if (!Array.isArray(items)) {
      throw new Error('Your saved cart has an invalid format. Clear the cart data to continue.');
    }
    return items;
  }

  function write(items) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    window.dispatchEvent(new CustomEvent('chinprod:cart-updated'));
  }

  function clear() {
    localStorage.removeItem(STORAGE_KEY);
    window.dispatchEvent(new CustomEvent('chinprod:cart-updated'));
  }

  function add(product, quantity = 1) {
    const items = read();
    const existing = items.find((item) => Number(item.productId || item.id) === Number(product.id));
    if (existing) {
      existing.productId = Number(product.id);
      existing.quantity = Math.min(100, Number(existing.quantity || 0) + quantity);
      existing.name = product.name;
      existing.image = product.image;
      existing.price = product.price;
      existing.material = product.material;
      existing.size = product.size;
      existing.dimensions = product.dimensions;
    } else {
      items.push({
        productId: Number(product.id),
        code: product.code,
        name: product.name,
        image: product.image,
        price: product.price,
        material: product.material,
        size: product.size,
        dimensions: product.dimensions,
        quantity
      });
    }
    write(items);
  }

  window.ChinprodCart = { read, write, add, clear };
}());
