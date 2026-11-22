const PRODUCT_REFERENCES = [
  { category: 'Earrings', name: 'Square Pearl Statement Earrings', variant: 'G', title: 'Square Pearl Statement Earrings (Gold)', url: 'https://www.missoma.com/products/square-pearl-statement-stud-earrings-18ct-gold-plated-pearl' },
  { category: 'Earrings', name: 'Square Pearl Statement Earrings', variant: 'S', title: 'Square Pearl Statement Earrings (Silver)', url: 'https://www.missoma.com/products/square-pearl-statement-stud-earrings-silver-plated-pearl' },
  { category: 'Earrings', name: 'Pearl Baya Charm Hoop Earrings', variant: 'G', title: 'Pearl Baya Charm Hoop Earrings (Gold)', url: 'https://www.missoma.com/products/pearl-baya-hoop-drop-earrings-18ct-gold-plated' },
  { category: 'Earrings', name: 'Pearl Baya Charm Hoop Earrings', variant: 'S', title: 'Pearl Baya Charm Hoop Earrings (Silver)', url: 'https://www.missoma.com/products/pearl-baya-hoop-drop-earrings-silver-plated' },
  { category: 'Earrings', name: 'Pearl Wave Small Hoop Earrings', variant: 'G', title: 'Pearl Wave Small Hoop Earrings (Gold)', url: 'https://www.missoma.com/products/pearl-wave-small-hoop-earrings-18ct-gold-plated' },
  { category: 'Earrings', name: 'Trinal Stud Earrings', variant: 'G', title: 'Trinal Stud Earrings (Gold)', url: 'https://www.missoma.com/products/white-zircon-gold-trinal-prism-studs-18ct-gold-plated-vermeil' },
  { category: 'Earrings', name: 'Claw Lacuna Ear Cuff', variant: 'G', title: 'Claw Lacuna Ear Cuff (Gold)', url: 'https://www.missoma.com/products/claw-lacuna-ear-cuff-bracelet-18ct-gold-plated' },
  { category: 'Earrings', name: 'Claw Lacuna Ear Cuff', variant: 'S', title: 'Claw Lacuna Ear Cuff (Silver)', url: 'https://www.missoma.com/products/claw-lacuna-ear-cuff-bracelet-silver-plated' },
  { category: 'Necklaces', name: 'Mini Ridge Heart Charm Pendant Necklace', variant: 'G', title: 'Mini Ridge Heart Charm Pendant Necklace (Gold)', url: 'https://www.missoma.com/products/mini-ridge-heart-charm-pendant-necklace-18ct-gold-plated' },
  { category: 'Necklaces', name: 'Mini Ridge Heart Charm Pendant Necklace', variant: 'S', title: 'Mini Ridge Heart Charm Pendant Necklace (Silver)', url: 'https://www.missoma.com/products/mini-ridge-heart-charm-pendant-necklace-silver-plated' },
  { category: 'Necklaces', name: 'Molten Heart Mini Charm Choker', variant: 'G', title: 'Molten Heart Mini Charm Choker (Gold)', url: 'https://www.missoma.com/products/molten-heart-mini-charm-choker-18ct-gold-plated' },
  { category: 'Necklaces', name: 'Molten Heart Mini Charm Choker', variant: 'S', title: 'Molten Heart Mini Charm Choker (Silver)', url: 'https://www.missoma.com/products/molten-heart-mini-charm-choker-silver-plated' },
  { category: 'Necklaces', name: 'Lucy Williams Malachite Choker', variant: 'G', title: 'Lucy Williams Malachite Choker (Gold)', url: 'https://www.missoma.com/products/lucy-williams-malachite-choker-18ct-gold-plated-malachite' },
  { category: 'Necklaces', name: 'The Friendship Talisman Necklace', variant: 'G', title: 'The Friendship Talisman Necklace (Gold)', url: 'https://www.missoma.com/products/the-friendship-talisman-necklace-18ct-gold-plated' },
  { category: 'Necklaces', name: 'Solid Gold Vervelle Chain Choker', variant: 'G', title: 'Solid Gold Vervelle Chain Choker (Gold)', url: 'https://www.missoma.com/products/fine-gold-vervelle-chain-choker-14ct-solid-gold' },
  { category: 'Bracelets', name: 'Lucy Williams Knot Hinged Bangle', variant: 'GS', title: 'Lucy Williams Knot Hinged Bangle (Gold)', url: 'https://www.missoma.com/products/lucy-williams-knot-hinged-bangle-mixed-metal' },
  { category: 'Bracelets', name: 'Molten Heart Mini Charm Bracelet', variant: 'G', title: 'Molten Heart Mini Charm Bracelet (Gold)', url: 'https://www.missoma.com/products/molten-heart-mini-charm-bracelet-18ct-gold-plated' },
  { category: 'Bracelets', name: 'Molten Heart Mini Charm Bracelet', variant: 'S', title: 'Molten Heart Mini Charm Bracelet (Silver)', url: 'https://www.missoma.com/products/molten-heart-mini-charm-bracelet-silver-plated' },
  { category: 'Bracelets', name: 'Molten Cuff Bracelet', variant: 'G', title: 'Molten Cuff Bracelet (Gold)', url: 'https://www.missoma.com/products/molten-cuff-bracelet-18ct-gold-plated' },
  { category: 'Bracelets', name: 'Molten Cuff Bracelet', variant: 'S', title: 'Molten Cuff Bracelet (Silver)', url: 'https://www.missoma.com/products/molten-cuff-bracelet-silver-plated' },
  { category: 'Bracelets', name: 'Double Chain Bracelet', variant: 'G', title: 'Double Chain Bracelet (Gold)', url: 'https://www.missoma.com/products/double-chain-bracelet-18ct-gold-plated-vermeil' },
  { category: 'Bracelets', name: 'Double Chain Bracelet', variant: 'S', title: 'Double Chain Bracelet (Silver)', url: 'https://www.missoma.com/products/double-chain-bracelet-sterling-silver' },
  { category: 'Bracelets', name: 'Engravable Bar Chain Bracelet', variant: 'G', title: 'Engravable Bar Chain Bracelet (Gold)', url: 'https://www.missoma.com/products/engravable-bar-chain-bracelet-18ct-gold-plated' },
  { category: 'Bracelets', name: 'Engravable Bar Chain Bracelet', variant: 'S', title: 'Engravable Bar Chain Bracelet (Silver)', url: 'https://www.missoma.com/products/engravable-bar-chain-bracelet-silver-plated' }
];

function renderProductReference(product) {
  const matchingReferences = PRODUCT_REFERENCES.filter((reference) => (
    reference.category === product.category && reference.name === product.name
  ));
  const variant = String(product.code || '').toUpperCase().split('-')[1] || '';
  const reference = matchingReferences.find((item) => item.variant === variant)
    || (matchingReferences.length === 1 ? matchingReferences[0] : null);
  if (!reference) return;

  document.getElementById('productReferenceTitle').textContent = reference.title;
  document.getElementById('productReferenceCitation').textContent =
    'แหล่งอ้างอิง: เว็บไซต์ Missoma (เครื่องประดับและแค็ตตาล็อกสินค้า). [ระบบออนไลน์]. สืบค้นเมื่อ 30 สิงหาคม 2569.';
  document.getElementById('productReferenceLink').href = reference.url;
  document.getElementById('productReference').hidden = false;
}

function getProductColor(product) {
  const codeVariant = String(product.code || '').toUpperCase().split('-')[1];
  if (codeVariant === 'G') return 'gold';
  if (codeVariant === 'S') return 'silver';
  if (codeVariant === 'GS' || codeVariant === 'SG') return 'mixed';

  const material = String(product.material || '').toLowerCase().replace(/sliver/g, 'silver');
  const hasGold = /\bgold\b/.test(material);
  const hasSilver = /\bsilver\b/.test(material);
  if (hasGold && hasSilver) return 'mixed';
  if (hasGold) return 'gold';
  if (hasSilver) return 'silver';
  return null;
}

function renderProductColors(product, products) {
  const selector = document.getElementById('productColorSelector');
  const colors = new Map();
  const family = [product, ...products].filter((item) => (
    String(item.name).toLowerCase() === String(product.name).toLowerCase()
      && String(item.category).toLowerCase() === String(product.category).toLowerCase()
  ));

  for (const item of family) {
    const color = getProductColor(item);
    if (color && !colors.has(color)) colors.set(color, item);
  }

  const colorLabels = { gold: 'Gold', silver: 'Silver', mixed: 'Gold and Silver' };
  const colorOrder = ['gold', 'silver', 'mixed'];
  for (const color of colorOrder) {
    const variant = colors.get(color);
    if (!variant) continue;

    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'color-option';
    button.setAttribute('aria-label', colorLabels[color]);
    button.setAttribute('aria-pressed', String(color === getProductColor(product)));
    button.title = colorLabels[color];

    const swatch = document.createElement('span');
    swatch.className = `color-swatch ${color}`;
    swatch.setAttribute('aria-hidden', 'true');
    button.append(swatch, document.createTextNode(colorLabels[color]));
    button.addEventListener('click', () => {
      if (String(variant.id) === String(product.id)) return;
      const nextUrl = new URL(location.href);
      nextUrl.searchParams.set('id', variant.id);
      location.assign(nextUrl.href);
    });
    selector.append(button);
  }
}

document.addEventListener('DOMContentLoaded', async () => {
  const productId = new URLSearchParams(location.search).get('id');
  const title = document.getElementById('productTitle');
  const addToCartButton = document.getElementById('addToCartButton');
  const actionMessage = document.getElementById('cartActionMessage');
  let product;

  function showError(message) {
    if (title) title.textContent = message;
    if (addToCartButton) addToCartButton.disabled = true;
  }

  if (!productId || !/^\d+$/.test(productId)) {
    showError('Product was not found.');
    return;
  }

  try {
    const result = await window.ChinprodApi.request(`/api/products/${encodeURIComponent(productId)}`);
    product = result.product;
    title.textContent = product.name;
    document.getElementById('productCategory').textContent = product.category;
    renderProductReference(product);
    document.getElementById('productCode').textContent = `PRODUCT CODE  ${product.code}`;
    document.getElementById('productDesc').textContent = product.description;
    document.getElementById('productDesc').hidden = !product.description;
    document.getElementById('materialSpec').textContent = product.material;
    document.getElementById('sizeSpec').textContent = product.size === null
      ? (product.dimensions ? 'Refer to dimensions' : 'Not specified')
      : ({ 1: 'S', 2: 'M', 3: 'L', 4: 'XL' }[product.size] || 'Not specified');
    document.getElementById('dimensionsSpec').textContent = product.dimensions || 'Not specified';
    document.getElementById('weightSpec').textContent = `${product.weight}g`;
    document.getElementById('productPrice').innerHTML = `฿${product.price.toLocaleString('en-US', { minimumFractionDigits: 2 })} <span>THB</span>`;
    addToCartButton.disabled = false;

    try {
      const variantQuery = new URLSearchParams({
        search: product.name,
        category: product.category,
        limit: '100'
      });
      const result = await window.ChinprodApi.request(`/api/products?${variantQuery.toString()}`);
      renderProductColors(product, result.products);
    } catch (error) {
      const selectorStatus = document.getElementById('productColorSelectorStatus');
      selectorStatus.textContent = `Unable to load color options: ${error.message}`;
      selectorStatus.hidden = false;
    }

    const mainImage = document.getElementById('mainImg');
    const galleryContainer = document.getElementById('productGalleryThumbnails');
    const images = [...new Set([
      ...(Array.isArray(product.gallery) ? product.gallery : []),
      product.image,
      product.additionalImage
    ].filter((image) => typeof image === 'string' && image.trim()))];
    if (images.length === 0) images.push('/assets/product-placeholder.svg');
    product.image = images[0];
    mainImage.src = images[0];
    mainImage.alt = product.name;

    images.forEach((image, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'product-gallery-thumbnail';
      button.setAttribute('aria-label', `View product image ${index + 1}`);
      button.setAttribute('aria-pressed', String(index === 0));

      const thumbnail = document.createElement('img');
      thumbnail.src = image;
      thumbnail.alt = '';
      thumbnail.loading = 'lazy';
      thumbnail.decoding = 'async';
      button.append(thumbnail);
      button.addEventListener('click', () => {
        mainImage.src = image;
        mainImage.alt = `${product.name}, image ${index + 1}`;
        galleryContainer.querySelectorAll('.product-gallery-thumbnail').forEach((item, itemIndex) => {
          item.setAttribute('aria-pressed', String(itemIndex === index));
        });
      });
      galleryContainer.append(button);
    });
    document.title = `CHINPROD | ${product.name}`;
  } catch (error) {
    showError(error.message);
    return;
  }

  addToCartButton.addEventListener('click', () => {
    try {
      window.ChinprodCart.add(product);
      actionMessage.textContent = `${product.name} added to your cart.`;
      actionMessage.setAttribute('role', 'status');
    } catch (error) {
      actionMessage.textContent = error.message;
      actionMessage.setAttribute('role', 'alert');
    }
  });
});
