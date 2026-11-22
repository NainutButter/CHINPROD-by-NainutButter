const imageCatalog = require('./product-image-catalog.json');

function normalizeCategory(value) {
  return String(value || '').trim().toLowerCase().replace(/s$/, '');
}

function normalizeProductName(value) {
  return String(value || '')
    .normalize('NFKD')
    .toLowerCase()
    .replace(/\s*\((?:gold|silver|sliver|solid\s+gold|(?:gold|silver|sliver)\s*(?:&|and)\s*(?:gold|silver|sliver))\)\s*$/i, '')
    .replace(/\b(?:earrings?|necklaces?|bracelets?)\b/g, ' ')
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function variantColor(value) {
  const normalized = String(value || '').toLowerCase().replace(/sliver/g, 'silver');
  const gold = /\bgold\b/.test(normalized);
  const silver = /\bsilver\b/.test(normalized);
  if (gold && silver) return 'mixed';
  if (silver) return 'silver';
  if (gold) return 'gold';
  return null;
}

function productColor(product) {
  const nameColor = variantColor(product.name);
  if (nameColor) return nameColor;
  const materialColor = variantColor(product.material);
  if (materialColor) return materialColor;
  const codeColor = String(product.code || '').split('-')[1];
  if (codeColor === 'S') return 'silver';
  if (codeColor === 'G') return 'gold';
  return null;
}

function variantRank(variantName, color) {
  const candidateColor = variantColor(variantName);
  if (color === 'mixed') return candidateColor === 'mixed' ? 0 : 1;
  if (color === 'silver') {
    if (candidateColor === 'silver') return 0;
    return candidateColor === 'mixed' ? 1 : 2;
  }
  if (candidateColor === 'gold') return 0;
  return candidateColor === 'mixed' ? 1 : 2;
}

function resolveProductGallery(product) {
  const category = normalizeCategory(product.category);
  const name = normalizeProductName(product.name);
  if (!category || !name) return null;

  const matches = imageCatalog
    .filter((entry) => normalizeCategory(entry.category) === category
      && normalizeProductName(entry.variantName) === name)
    .sort((left, right) => {
      const rankDifference = variantRank(left.variantName, productColor(product))
        - variantRank(right.variantName, productColor(product));
      return rankDifference || left.variantName.localeCompare(right.variantName);
    });

  return matches.length ? matches[0].images : null;
}

module.exports = { resolveProductGallery };
