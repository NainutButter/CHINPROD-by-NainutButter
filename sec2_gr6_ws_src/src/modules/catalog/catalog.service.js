const { AppError } = require('../../errors/app-error');
const { resolveProductGallery } = require('./product-image-catalog');

const SORT_COLUMNS = Object.freeze({
  newest: 'p.Product_ID DESC',
  'price-low': 'p.Price ASC, p.Product_ID DESC',
  'price-high': 'p.Price DESC, p.Product_ID DESC',
  name: 'p.Product_name ASC, p.Product_ID DESC'
});

function mapProduct(row) {
  const gallery = resolveProductGallery({
    category: row.Category_Name,
    code: row.Product_Code,
    material: row.Material,
    name: row.Product_name
  });
  const storedGallery = [row.Product_Image, row.Additional_Image]
    .filter((image, index, images) => typeof image === 'string' && image.trim() && images.indexOf(image) === index);
  const productGallery = gallery || storedGallery;

  return {
    id: row.Product_ID,
    code: row.Product_Code,
    name: row.Product_name,
    categoryId: row.Category_ID,
    category: row.Category_Name,
    material: row.Material,
    size: row.Size_Value === null ? null : Number(row.Size_Value),
    weight: Number(row.Weight),
    price: Number(row.Price),
    dimensions: row.Dimension,
    description: row.Description,
    image: productGallery[0] || row.Product_Image,
    additionalImage: productGallery[1] || row.Additional_Image,
    gallery: productGallery
  };
}

function parseBoundedInteger(value, name, fallback, maximum) {
  if (value === undefined || value === '') return fallback;
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed < 1 || parsed > maximum) {
    throw new AppError(400, 'VALIDATION_ERROR', `${name} must be a positive integer no greater than ${maximum}.`);
  }
  return parsed;
}

async function listProducts(pool, query = {}) {
  const page = parseBoundedInteger(query.page, 'page', 1, 100000);
  const limit = parseBoundedInteger(query.limit, 'limit', 12, 100);
  const sort = SORT_COLUMNS[query.sort] ? query.sort : 'newest';
  const filters = [];
  const values = [];

  if (typeof query.search === 'string' && query.search.trim()) {
    const search = `%${query.search.trim().slice(0, 100)}%`;
    filters.push('(p.Product_name LIKE ? OR p.Product_Code LIKE ? OR p.Description LIKE ?)');
    values.push(search, search, search);
  }
  if (typeof query.category === 'string' && query.category.trim()) {
    filters.push('LOWER(c.Category_Name) = LOWER(?)');
    values.push(query.category.trim());
  }
  if (typeof query.material === 'string' && query.material.trim()) {
    filters.push('p.Material LIKE ?');
    values.push(`%${query.material.trim().slice(0, 100)}%`);
  }
  const minPrice = parseOptionalPrice(query.minPrice, 'minPrice');
  const maxPrice = parseOptionalPrice(query.maxPrice, 'maxPrice');
  if (minPrice !== null) {
    filters.push('p.Price >= ?');
    values.push(minPrice);
  }
  if (maxPrice !== null) {
    filters.push('p.Price <= ?');
    values.push(maxPrice);
  }
  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    throw new AppError(400, 'VALIDATION_ERROR', 'minPrice must not exceed maxPrice.');
  }

  const where = filters.length ? `WHERE ${filters.join(' AND ')}` : '';
  const [countRows] = await pool.execute(
    `SELECT COUNT(*) AS total
       FROM Product p
       JOIN Category c ON c.Category_ID = p.Category_ID
       ${where}`,
    values
  );
  const total = Number(countRows[0].total);
  const offset = (page - 1) * limit;
  const [rows] = await pool.execute(
    `SELECT p.Product_ID, p.Product_Code, p.Product_name, p.Category_ID,
            c.Category_Name, p.Material, p.Size_Value, p.Weight, p.Price,
            p.Dimension, p.Description, p.Product_Image, p.Additional_Image
       FROM Product p
       JOIN Category c ON c.Category_ID = p.Category_ID
       ${where}
      ORDER BY ${SORT_COLUMNS[sort]}
      LIMIT ? OFFSET ?`,
    [...values, limit, offset]
  );
  return {
    products: rows.map(mapProduct),
    pagination: { page, limit, total, pages: Math.ceil(total / limit) }
  };
}

function parseOptionalPrice(value, name) {
  if (value === undefined || value === '') return null;
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < 0 || parsed > 99999999.99) {
    throw new AppError(400, 'VALIDATION_ERROR', `${name} must be a non-negative price.`);
  }
  return parsed;
}

async function getProduct(pool, productId) {
  const id = parseBoundedInteger(productId, 'productId', 0, 16777215);
  const [rows] = await pool.execute(
    `SELECT p.Product_ID, p.Product_Code, p.Product_name, p.Category_ID,
            c.Category_Name, p.Material, p.Size_Value, p.Weight, p.Price,
            p.Dimension, p.Description, p.Product_Image, p.Additional_Image
       FROM Product p
       JOIN Category c ON c.Category_ID = p.Category_ID
      WHERE p.Product_ID = ?
      LIMIT 1`,
    [id]
  );
  if (rows.length !== 1) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');
  return mapProduct(rows[0]);
}

async function listCategories(pool) {
  const [rows] = await pool.execute(
    `SELECT c.Category_ID, c.Category_Name, COUNT(p.Product_ID) AS Product_Count
       FROM Category c
       LEFT JOIN Product p ON p.Category_ID = c.Category_ID
      GROUP BY c.Category_ID, c.Category_Name
      ORDER BY c.Category_ID`
  );
  return rows.map((row) => ({
    id: row.Category_ID,
    name: row.Category_Name,
    productCount: Number(row.Product_Count)
  }));
}

module.exports = {
  getProduct,
  listCategories,
  listProducts,
  mapProduct,
  parseBoundedInteger
};
