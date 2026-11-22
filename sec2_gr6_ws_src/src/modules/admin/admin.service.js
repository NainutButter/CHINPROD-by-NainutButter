const bcrypt = require('bcryptjs');
const { AppError } = require('../../errors/app-error');
const { mapProduct, parseBoundedInteger } = require('../catalog/catalog.service');
const { PLACEHOLDER_IMAGE, removeStoredImage, storeProductImage } = require('./image-storage');

function text(value, field, max, optional = false) {
  if (typeof value !== 'string') {
    if (optional && (value === undefined || value === null)) return '';
    throw new AppError(400, 'VALIDATION_ERROR', `${field} is required.`);
  }
  const result = value.trim();
  if (!result && !optional) throw new AppError(400, 'VALIDATION_ERROR', `${field} is required.`);
  if (result.length > max) throw new AppError(400, 'VALIDATION_ERROR', `${field} must not exceed ${max} characters.`);
  return result;
}

function numeric(value, field, max, allowEmpty = false) {
  if ((value === '' || value === null || value === undefined) && allowEmpty) return null;
  const number = Number(value);
  if (!Number.isFinite(number) || number < 0 || number > max) {
    throw new AppError(400, 'VALIDATION_ERROR', `${field} must be a non-negative number within range.`);
  }
  return number;
}

function statusValue(value) {
  if (value === 'Active' || value === 1 || value === '1') return 1;
  if (value === 'Inactive' || value === 2 || value === '2') return 2;
  throw new AppError(400, 'VALIDATION_ERROR', 'Status must be Active or Inactive.');
}

function adminShape(row) {
  return {
    id: `A-${String(row.Admin_ID).padStart(2, '0')}`,
    accountId: row.Admin_Account_ID,
    firstName: row.Firstname,
    lastName: row.Lastname,
    email: row.Email,
    username: row.Username,
    phone: row.Phone,
    status: Number(row.Status) === 1 ? 'Active' : 'Inactive'
  };
}

function memberShape(row) {
  return {
    id: `M-${String(row.Member_Account_ID).padStart(2, '0')}`,
    accountId: row.Member_Account_ID,
    firstName: row.Firstname,
    lastName: row.LastName,
    username: row.Username,
    email: row.Email,
    phone: row.Phone,
    status: Number(row.Status) === 1 ? 'Active' : 'Inactive',
    registeredDate: row.Created_Date,
    address: row.Address || ''
  };
}

function parseDisplayId(value, prefix, name) {
  const id = typeof value === 'number' ? value : Number(String(value || '').replace(new RegExp(`^${prefix}-`, 'i'), ''));
  return parseBoundedInteger(id, name, 1, prefix === 'A' ? 65535 : 16777215);
}

async function listAdminProducts(pool) {
  return pool.execute(
    `SELECT p.Product_ID, p.Product_Code, p.Product_name, p.Category_ID,
            c.Category_Name, p.Material, p.Size_Value, p.Weight, p.Price,
            p.Dimension, p.Description, p.Product_Image, p.Additional_Image
       FROM Product p
       JOIN Category c ON c.Category_ID = p.Category_ID
      ORDER BY p.Product_ID DESC`
  ).then(([rows]) => ({ products: rows.map(mapProduct), total: rows.length }));
}

async function getCategoryId(pool, value) {
  const category = text(value, 'Category', 50);
  const [rows] = await pool.execute(
    'SELECT Category_ID FROM Category WHERE LOWER(Category_Name) = LOWER(?) LIMIT 1',
    [category]
  );
  if (rows.length !== 1) throw new AppError(400, 'VALIDATION_ERROR', 'Choose a valid product category.');
  return rows[0].Category_ID;
}

async function validateProduct(pool, input) {
  const name = text(input.name, 'Product name', 100);
  const code = text(input.code, 'Product code', 20).toUpperCase();
  const material = text(input.material, 'Material', 255, true);
  const dimensions = text(input.dimensions, 'Dimensions', 255, true);
  const description = text(input.description, 'Description', 60000, true);
  const price = numeric(input.price, 'Price', 99999999.99);
  const weight = numeric(input.weight, 'Weight', 999.99);
  const sizeMap = { S: 1, M: 2, L: 3, XL: 4 };
  const sizeValue = input.size === '' || input.size === null || input.size === undefined
    ? null
    : typeof input.size === 'string' && sizeMap[input.size.toUpperCase()]
      ? sizeMap[input.size.toUpperCase()]
      : Number(input.size);
  if (sizeValue !== null && !Number.isInteger(sizeValue)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Choose a valid product size.');
  }
  const mappedSize = sizeValue;
  if (mappedSize !== null && ![1, 2, 3, 4].includes(mappedSize)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Choose a valid product size.');
  }
  const categoryId = await getCategoryId(pool, input.category);
  const image = await storeProductImage(input.image, 'Product image') || PLACEHOLDER_IMAGE;
  const additionalImage = await storeProductImage(input.additionalImage, 'Additional image') || PLACEHOLDER_IMAGE;
  return { name, code, material, dimensions, description, price, weight, sizeValue: mappedSize, categoryId, image, additionalImage };
}

async function createProduct(pool, admin, input) {
  const product = await validateProduct(pool, input);
  try {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute(
        `INSERT INTO Product
          (Material, Product_name, Price, Product_Code, Size_Value, Weight,
           Description, Dimension, Product_Image, Additional_Image, Category_ID)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
          product.material, product.name, product.price, product.code, product.sizeValue,
          product.weight, product.description, product.dimensions, product.image,
          product.additionalImage, product.categoryId
        ]
      );
      await writeAdminLog(connection, admin.accountId, 1);
      await connection.commit();
      return result.insertId;
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'PRODUCT_CODE_EXISTS', 'A product with this code already exists.');
    }
    throw error;
  }
}

async function updateProduct(pool, admin, productId, input) {
  const id = parseBoundedInteger(productId, 'productId', 1, 16777215);
  const current = await pool.execute(
    `SELECT Product_Image, Additional_Image
       FROM Product
      WHERE Product_ID = ?
      LIMIT 1`,
    [id]
  );
  if (current[0].length !== 1) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');

  const product = await validateProduct(pool, input);
  if (input.image === undefined || input.image === '') product.image = current[0][0].Product_Image;
  if (input.additionalImage === undefined || input.additionalImage === '') {
    product.additionalImage = current[0][0].Additional_Image;
  }
  try {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [result] = await connection.execute(
        `UPDATE Product
            SET Material = ?, Product_name = ?, Price = ?, Product_Code = ?,
                Size_Value = ?, Weight = ?, Description = ?, Dimension = ?,
                Product_Image = ?, Additional_Image = ?, Category_ID = ?
          WHERE Product_ID = ?`,
        [
          product.material, product.name, product.price, product.code, product.sizeValue,
          product.weight, product.description, product.dimensions, product.image,
          product.additionalImage, product.categoryId, id
        ]
      );
      await writeAdminLog(connection, admin.accountId, 2);
      await connection.commit();
      if (result.affectedRows && current[0][0].Product_Image !== product.image) {
        removeStoredImage(current[0][0].Product_Image).catch((error) => {
          console.error('Unable to remove previous product image:', error);
        });
      }
      if (result.affectedRows && current[0][0].Additional_Image !== product.additionalImage) {
        removeStoredImage(current[0][0].Additional_Image).catch((error) => {
          console.error('Unable to remove previous additional product image:', error);
        });
      }
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'PRODUCT_CODE_EXISTS', 'A product with this code already exists.');
    }
    throw error;
  }
}

async function deleteProduct(pool, admin, productId) {
  const id = parseBoundedInteger(productId, 'productId', 1, 16777215);
  const [references] = await pool.execute(
    'SELECT Order_Detail_ID FROM Order_Detail WHERE Product_ID = ? LIMIT 1',
    [id]
  );
  if (references.length) {
    throw new AppError(409, 'PRODUCT_HAS_ORDERS', 'This product has order history and cannot be deleted.');
  }
  const [result] = await pool.execute('DELETE FROM Product WHERE Product_ID = ?', [id]);
  if (!result.affectedRows) throw new AppError(404, 'PRODUCT_NOT_FOUND', 'Product was not found.');
  await writeAdminLog(pool, admin.accountId, 3);
}

async function listMembers(pool, query = {}) {
  const filters = [];
  const values = [];
  if (query.search) {
    const term = `%${String(query.search).trim().slice(0, 100)}%`;
    filters.push('(m.Username LIKE ? OR m.Email LIKE ? OR m.Firstname LIKE ? OR m.LastName LIKE ?)');
    values.push(term, term, term, term);
  }
  if (query.status === 'Active' || query.status === 'Inactive') {
    filters.push('m.Status = ?');
    values.push(query.status === 'Active' ? 1 : 2);
  }
  const [rows] = await pool.execute(
    `SELECT m.Member_Account_ID, m.Firstname, m.LastName, m.Username,
            m.Email, m.Phone, m.Status, m.Created_Date, a.Address
       FROM Member_Account m
       LEFT JOIN Address a ON a.Member_Account_ID = m.Member_Account_ID
       ${filters.length ? `WHERE ${filters.join(' AND ')}` : ''}
      ORDER BY m.Member_Account_ID DESC`,
    values
  );
  return rows.map(memberShape);
}

async function updateMember(pool, admin, displayId, input) {
  const id = parseDisplayId(displayId, 'M', 'memberId');
  const firstName = text(input.firstName, 'First name', 50);
  const lastName = text(input.lastName, 'Last name', 50);
  const username = text(input.username, 'Username', 50);
  const email = text(input.email, 'Email', 100).toLowerCase();
  const phone = text(input.phone, 'Phone', 15);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[\x00-\x7F]+$/.test(email)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a valid email address.');
  }
  if (!/^[A-Za-z0-9_.]{4,50}$/.test(username)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Username must be 4-50 characters using letters, numbers, _ or .');
  }
  const status = statusValue(input.status);
  const address = text(input.address || '', 'Address', 500, true);
  try {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();
      const [rows] = await connection.execute(
        'SELECT Member_Account_ID FROM Member_Account WHERE Member_Account_ID = ? FOR UPDATE',
        [id]
      );
      if (rows.length !== 1) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member was not found.');
      await connection.execute(
        `UPDATE Member_Account
            SET Firstname = ?, LastName = ?, Username = ?, Email = ?, Phone = ?, Status = ?
          WHERE Member_Account_ID = ?`,
        [firstName, lastName, username, email, phone, status, id]
      );
      await connection.execute(
        `INSERT INTO Address
          (Member_Account_ID, Address, House_Num, Street, Postcode, Province, District, Subdistrict)
         VALUES (?, ?, '', ?, '', '', '', '')
         ON DUPLICATE KEY UPDATE
           Address = VALUES(Address),
           House_Num = VALUES(House_Num),
           Street = VALUES(Street),
           Postcode = VALUES(Postcode),
           Province = VALUES(Province),
           District = VALUES(District),
           Subdistrict = VALUES(Subdistrict)`,
        [id, address, address]
      );
      await writeAdminLog(connection, admin.accountId, 2);
      await connection.commit();
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'ACCOUNT_EXISTS', 'Email or username is already in use.');
    }
    throw error;
  }
}

async function deactivateMember(pool, admin, displayId) {
  const id = parseDisplayId(displayId, 'M', 'memberId');
  const [result] = await pool.execute(
    'UPDATE Member_Account SET Status = 2 WHERE Member_Account_ID = ?',
    [id]
  );
  if (!result.affectedRows) throw new AppError(404, 'MEMBER_NOT_FOUND', 'Member was not found.');
  await writeAdminLog(pool, admin.accountId, 3);
}

async function listAdmins(pool, query = {}) {
  const filters = [];
  const values = [];
  if (query.search) {
    const term = `%${String(query.search).trim().slice(0, 100)}%`;
    filters.push('(aa.Username LIKE ? OR a.Email LIKE ? OR a.Firstname LIKE ? OR a.Lastname LIKE ?)');
    values.push(term, term, term, term);
  }
  if (query.status === 'Active' || query.status === 'Inactive') {
    filters.push('aa.Status = ?');
    values.push(query.status === 'Active' ? 1 : 2);
  }
  const [rows] = await pool.execute(
    `SELECT a.Admin_ID, aa.Admin_Account_ID, a.Firstname, a.Lastname,
            a.Email, a.Phone, aa.Username, aa.Status
       FROM Admin a
       JOIN Admin_Account aa ON aa.Admin_Account_ID = a.Admin_Account_ID
       ${filters.length ? `WHERE ${filters.join(' AND ')}` : ''}
      ORDER BY a.Admin_ID DESC`,
    values
  );
  return rows.map(adminShape);
}

async function createAdmin(pool, actor, input) {
  const username = text(input.username, 'Username', 50);
  const password = text(input.password, 'Password', 128);
  const firstName = text(input.firstName, 'First name', 50);
  const lastName = text(input.lastName, 'Last name', 50);
  const email = text(input.email, 'Email', 100).toLowerCase();
  const phone = text(input.phone, 'Phone', 15);
  const status = statusValue(input.status);
  if (password.length < 8 || !/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Password must be at least 8 characters and include upper/lowercase letters and a number.');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a valid email address.');
  }
  const passwordHash = await bcrypt.hash(password, 12);
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [account] = await connection.execute(
      `INSERT INTO Admin_Account (Username, Password, Status, Created_Date)
       VALUES (?, ?, ?, CURRENT_TIMESTAMP)`,
      [username, passwordHash, status]
    );
    const [profile] = await connection.execute(
      `INSERT INTO Admin (Firstname, Lastname, Email, Phone, Admin_Account_ID)
       VALUES (?, ?, ?, ?, ?)`,
      [firstName, lastName, email, phone, account.insertId]
    );
    await writeAdminLog(connection, actor.accountId, 1);
    await connection.commit();
    return `A-${String(profile.insertId).padStart(2, '0')}`;
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'ACCOUNT_EXISTS', 'That administrator username already exists.');
    }
    throw error;
  } finally {
    connection.release();
  }
}

async function updateAdmin(pool, actor, displayId, input) {
  const id = parseDisplayId(displayId, 'A', 'adminId');
  const firstName = text(input.firstName, 'First name', 50);
  const lastName = text(input.lastName, 'Last name', 50);
  const username = text(input.username, 'Username', 50);
  const email = text(input.email, 'Email', 100).toLowerCase();
  const phone = text(input.phone, 'Phone', 15);
  const status = statusValue(input.status);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a valid email address.');
  }
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT Admin_Account_ID FROM Admin WHERE Admin_ID = ? FOR UPDATE',
      [id]
    );
    if (rows.length !== 1) throw new AppError(404, 'ADMIN_NOT_FOUND', 'Administrator was not found.');
    const accountId = rows[0].Admin_Account_ID;
    if (accountId === actor.accountId && status !== 1) {
      throw new AppError(400, 'CANNOT_DEACTIVATE_SELF', 'You cannot deactivate your own administrator account.');
    }
    await connection.execute(
      `UPDATE Admin
          SET Firstname = ?, Lastname = ?, Email = ?, Phone = ?
        WHERE Admin_ID = ?`,
      [firstName, lastName, email, phone, id]
    );
    await connection.execute(
      'UPDATE Admin_Account SET Username = ?, Status = ? WHERE Admin_Account_ID = ?',
      [username, status, accountId]
    );
    await writeAdminLog(connection, actor.accountId, 2);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'ACCOUNT_EXISTS', 'That administrator username already exists.');
    }
    throw error;
  } finally {
    connection.release();
  }
}

async function deactivateAdmin(pool, actor, displayId) {
  const id = parseDisplayId(displayId, 'A', 'adminId');
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const [rows] = await connection.execute(
      'SELECT Admin_Account_ID FROM Admin WHERE Admin_ID = ? FOR UPDATE',
      [id]
    );
    if (rows.length !== 1) throw new AppError(404, 'ADMIN_NOT_FOUND', 'Administrator was not found.');
    if (rows[0].Admin_Account_ID === actor.accountId) {
      throw new AppError(400, 'CANNOT_DEACTIVATE_SELF', 'You cannot deactivate your own administrator account.');
    }
    await connection.execute(
      'UPDATE Admin_Account SET Status = 2 WHERE Admin_Account_ID = ?',
      [rows[0].Admin_Account_ID]
    );
    await writeAdminLog(connection, actor.accountId, 3);
    await connection.commit();
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function writeAdminLog(connectionOrPool, accountId, action) {
  await connectionOrPool.execute(
    'INSERT INTO Admin_Log (Action, Admin_Account_ID) VALUES (?, ?)',
    [action, accountId]
  );
}

module.exports = {
  createAdmin,
  createProduct,
  deactivateAdmin,
  deactivateMember,
  deleteProduct,
  listAdminProducts,
  listAdmins,
  listMembers,
  validateProduct,
  statusValue,
  updateAdmin,
  updateMember,
  updateProduct
};
