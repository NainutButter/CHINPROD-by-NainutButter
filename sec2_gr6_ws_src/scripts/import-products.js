require('dotenv').config();
const path = require('path');
const ExcelJS = require('exceljs');
const { loadConfig } = require('../src/config');
const { createPool } = require('../src/db/pool');

const PLACEHOLDER_IMAGE = '/assets/product-placeholder.svg';
const CATEGORY_IDS = new Map([
  ['earrings', 1],
  ['necklaces', 2],
  ['bracelets', 3]
]);

function cellText(row, column) {
  const cell = row.getCell(column);
  const value = cell.value;
  if (value === null || value === undefined) return '';
  if (typeof value === 'object') return String(cell.text || '').trim();
  return String(value).trim();
}

function mapProduct(row, rowNumber) {
  const name = cellText(row, 2);
  if (!name) return null;

  const categoryName = cellText(row, 3).toLowerCase();
  const categoryId = CATEGORY_IDS.get(categoryName);
  const code = cellText(row, 6);
  const price = Number(cellText(row, 4));
  const weightText = cellText(row, 8);
  const weightMatch = weightText.match(/\d+(?:\.\d+)?/);
  const weight = weightMatch ? Number(weightMatch[0]) : NaN;
  const material = cellText(row, 7);
  const dimensions = cellText(row, 9);

  if (!categoryId || !Number.isFinite(price) || price < 0
      || !Number.isFinite(weight) || weight < 0) {
    throw new Error(`Invalid product fields at workbook row ${rowNumber}.`);
  }
  const productCode = code || `WB-${String(rowNumber).padStart(6, '0')}`;
  if (productCode.length > 20 || name.length > 100 || material.length > 255 || dimensions.length > 255) {
    throw new Error(`A product field exceeds the database limit at workbook row ${rowNumber}.`);
  }

  return {
    name,
    categoryId,
    price: price.toFixed(2),
    code: productCode,
    material,
    weight: weight.toFixed(2),
    description: cellText(row, 5),
    dimensions,
    image: PLACEHOLDER_IMAGE,
    additionalImage: PLACEHOLDER_IMAGE
  };
}

async function loadProducts(workbookPath) {
  const workbook = new ExcelJS.Workbook();
  await workbook.xlsx.readFile(workbookPath);
  const worksheet = workbook.worksheets[0];
  if (!worksheet) throw new Error('The workbook does not contain a worksheet.');

  const products = [];
  worksheet.eachRow((row, rowNumber) => {
    if (rowNumber > 1) {
      const product = mapProduct(row, rowNumber);
      if (product) products.push({ ...product, sourceRow: rowNumber });
    }
  });
  if (products.length === 0) throw new Error('The first worksheet contains no product rows.');

  return products;
}

async function importProducts(workbookPath = path.resolve(__dirname, '..', '..', '..', 'web241-products.xlsx')) {
  const config = loadConfig(process.env);
  const products = await loadProducts(workbookPath);
  const pool = createPool(config.database);
  let connection;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    for (const product of products) {
      const [existingImport] = await connection.execute(
        `SELECT Product_ID
           FROM catalog_import_rows
          WHERE Source_Name = 'web241-products.xlsx'
            AND Source_Row = ?
          LIMIT 1
          FOR UPDATE`,
        [product.sourceRow]
      );
      if (existingImport.length === 1) {
        await connection.execute(
          `UPDATE Product
              SET Material = ?, Product_name = ?, Price = ?, Product_Code = ?,
                  Weight = ?, Description = ?, Dimension = ?, Category_ID = ?
            WHERE Product_ID = ?`,
          [
            product.material,
            product.name,
            product.price,
            product.code,
            product.weight,
            product.description,
            product.dimensions,
            product.categoryId,
            existingImport[0].Product_ID
          ]
        );
        continue;
      }
      const [insertResult] = await connection.execute(
        `INSERT INTO Product
          (Material, Product_name, Price, Product_Code, Size_Value, Weight,
           Description, Dimension, Product_Image, Additional_Image, Category_ID)
         VALUES (?, ?, ?, ?, NULL, ?, ?, ?, ?, ?, ?)`,
        [
          product.material,
          product.name,
          product.price,
          product.code,
          product.weight,
          product.description,
          product.dimensions,
          product.image,
          product.additionalImage,
          product.categoryId
        ]
      );
      await connection.execute(
        `INSERT INTO catalog_import_rows (Source_Name, Source_Row, Product_ID)
         VALUES ('web241-products.xlsx', ?, ?)`,
        [product.sourceRow, insertResult.insertId]
      );
    }
    await connection.commit();
    console.log(`Imported ${products.length} products from ${path.basename(workbookPath)} (Sheet 1).`);
  } catch (error) {
    if (connection) await connection.rollback();
    throw error;
  } finally {
    if (connection) connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  importProducts(process.argv[2])
    .catch((error) => {
      console.error('Product import failed:', error.message);
      process.exitCode = 1;
    });
}

module.exports = { cellText, importProducts, loadProducts, mapProduct };
