const crypto = require('crypto');
const { AppError } = require('../../errors/app-error');
const { parseBoundedInteger } = require('../catalog/catalog.service');

const SHIPPING_FEE = 100;

function requiredAddressText(value, field, maxLength) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > maxLength) {
    throw new AppError(400, 'VALIDATION_ERROR', `${field} is required and must not exceed ${maxLength} characters.`);
  }
  return value.trim();
}

function normalizeItems(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 50) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Choose between 1 and 50 product lines.');
  }
  const quantities = new Map();
  for (const item of items) {
    const productId = parseBoundedInteger(item && (item.productId || item.id), 'productId', 1, 16777215);
    const quantity = Number(item && item.quantity);
    if (!Number.isSafeInteger(quantity) || quantity < 1 || quantity > 100) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Each quantity must be between 1 and 100.');
    }
    quantities.set(productId, (quantities.get(productId) || 0) + quantity);
    if (quantities.get(productId) > 100) {
      throw new AppError(400, 'VALIDATION_ERROR', 'A product quantity cannot exceed 100.');
    }
  }
  return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
}

function addressParts(input) {
  const houseNumber = requiredAddressText(input.houseNumber, 'House number', 20);
  const street = requiredAddressText(input.street, 'Street address', 100);
  const subdistrict = requiredAddressText(input.subdistrict, 'Subdistrict', 100);
  const district = requiredAddressText(input.district, 'District', 100);
  const province = requiredAddressText(input.province, 'Province', 100);
  const postcode = requiredAddressText(input.postcode, 'Postal code', 5);
  if (!/^\d{5}$/.test(postcode)) throw new AppError(400, 'VALIDATION_ERROR', 'Postal code must contain five digits.');
  const country = typeof input.country === 'string' && input.country.trim()
    ? input.country.trim().slice(0, 100)
    : 'Thailand';
  return {
    houseNumber,
    street,
    subdistrict,
    district,
    province,
    postcode,
    country,
    formatted: [houseNumber, street, subdistrict, district, province, postcode, country].join(', ')
  };
}

async function createOrder(pool, memberId, input) {
  const items = normalizeItems(input.items);
  const address = addressParts(input.shippingAddress || {});
  const paymentType = input.paymentType === 2 || input.paymentType === '2'
    || input.paymentType === 'qr' ? 2
    : input.paymentType === 1 || input.paymentType === '1'
      || input.paymentType === 'card' ? 1 : 0;
  if (!paymentType) throw new AppError(400, 'VALIDATION_ERROR', 'Choose a supported payment method.');

  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    const placeholders = items.map(() => '?').join(', ');
    const [productRows] = await connection.execute(
      `SELECT Product_ID, Product_name, Price
         FROM Product
        WHERE Product_ID IN (${placeholders})
        FOR UPDATE`,
      items.map((item) => item.productId)
    );
    if (productRows.length !== items.length) {
      throw new AppError(400, 'PRODUCT_UNAVAILABLE', 'One or more products are no longer available.');
    }
    const productsById = new Map(productRows.map((product) => [product.Product_ID, product]));
    let subtotalCents = 0;
    for (const item of items) {
      const product = productsById.get(item.productId);
      subtotalCents += Math.round(Number(product.Price) * 100) * item.quantity;
    }

    await connection.execute(
      `INSERT INTO Address
        (Member_Account_ID, Address, House_Num, Street, Postcode, Province, District, Subdistrict)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)
       ON DUPLICATE KEY UPDATE
         Address = VALUES(Address),
         House_Num = VALUES(House_Num),
         Street = VALUES(Street),
         Postcode = VALUES(Postcode),
         Province = VALUES(Province),
         District = VALUES(District),
         Subdistrict = VALUES(Subdistrict)`,
      [
        memberId, address.formatted, address.houseNumber, address.street, address.postcode,
        address.province, address.district, address.subdistrict
      ]
    );

    const [orderResult] = await connection.execute(
      `INSERT INTO \`Order\` (Order_Date, Status, Shipping_Address, Member_Account_ID, Shipping_Fee)
       VALUES (CURRENT_TIMESTAMP, 1, ?, ?, ?)`,
      [address.formatted, memberId, SHIPPING_FEE.toFixed(2)]
    );
    for (const item of items) {
      const product = productsById.get(item.productId);
      await connection.execute(
        `INSERT INTO Order_Detail (Unit_Price, Quantity, Product_ID, Order_ID)
         VALUES (?, ?, ?, ?)`,
        [product.Price, item.quantity, item.productId, orderResult.insertId]
      );
    }

    const transactionRef = `CP-${Date.now()}-${crypto.randomBytes(6).toString('hex')}`;
    await connection.execute(
      `INSERT INTO Payment (Transaction_Ref, Status, Payment_Date, Payment_Type, Order_ID)
       VALUES (?, 1, CURRENT_TIMESTAMP, ?, ?)`,
      [transactionRef, paymentType, orderResult.insertId]
    );
    await connection.commit();
    return {
      id: orderResult.insertId,
      status: 'Pending',
      paymentStatus: 'Pending',
      transactionRef,
      subtotal: subtotalCents / 100,
      shippingFee: SHIPPING_FEE,
      total: (subtotalCents / 100) + SHIPPING_FEE
    };
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
}

async function listMemberOrders(pool, memberId) {
  const [rows] = await pool.execute(
    `SELECT o.Order_ID, o.Order_Date, o.Status, o.Shipping_Address, o.Shipping_Fee,
            p.Transaction_Ref, p.Status AS Payment_Status, p.Payment_Type,
            SUM(d.Unit_Price * d.Quantity) AS Subtotal
       FROM \`Order\` o
       JOIN Order_Detail d ON d.Order_ID = o.Order_ID
       LEFT JOIN Payment p ON p.Order_ID = o.Order_ID
      WHERE o.Member_Account_ID = ?
      GROUP BY o.Order_ID, o.Order_Date, o.Status, o.Shipping_Address,
               o.Shipping_Fee, p.Transaction_Ref, p.Status, p.Payment_Type
      ORDER BY o.Order_Date DESC`,
    [memberId]
  );
  return rows.map((row) => {
    const subtotal = Number(row.Subtotal);
    const shippingFee = Number(row.Shipping_Fee);
    return {
      id: row.Order_ID,
      date: row.Order_Date,
      status: ['Pending', 'Processing', 'Shipped', 'Delivered', 'Cancelled'][row.Status - 1],
      shippingAddress: row.Shipping_Address,
      payment: {
        transactionRef: row.Transaction_Ref,
        status: ['Pending', 'Paid', 'Failed', 'Refunded'][row.Payment_Status - 1],
        method: Number(row.Payment_Type) === 1 ? 'card' : 'qr'
      },
      subtotal,
      shippingFee,
      total: subtotal + shippingFee
    };
  });
}

module.exports = { createOrder, listMemberOrders, normalizeItems, addressParts };
