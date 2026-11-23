/**
 * ตรวจความพร้อมของ schema และบัญชีผู้ดูแลเริ่มต้นก่อนให้ backend ทำงาน
 * รับ pool และรหัสบัญชีผู้ดูแลที่ต้องมีสถานะใช้งาน; คืน Promise ที่สำเร็จเมื่อพบตาราง/คอลัมน์ที่จำเป็น
 * อ่าน metadata จาก INFORMATION_SCHEMA และโยน Error พร้อมรายละเอียดเมื่อ schema ไม่ตรงตามข้อกำหนด
 */
async function verifySchema(pool, defaultAdminAccountId) {
  await pool.query('SELECT 1');

  const [memberColumns] = await pool.execute(
    `SELECT COLUMN_NAME, EXTRA
       FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'Member_Account'`
  );
  const memberColumnMap = new Map(
    memberColumns.map(
      /**
       * แปลง metadata คอลัมน์สมาชิกเป็นคู่ชื่อ/คุณสมบัติ EXTRA สำหรับตรวจ AUTO_INCREMENT
       * รับ metadata ของคอลัมน์หนึ่งแถวและคืนอาร์เรย์สองค่า
       */
      (column) => [column.COLUMN_NAME, column.EXTRA]
    )
  );
  const requiredMemberColumns = [
    'Member_Account_ID',
    'Email',
    'Created_Date',
    'Status',
    'Username',
    'Firstname',
    'LastName',
    'Password',
    'Phone',
    'Admin_Account_ID'
  ];

  for (const column of requiredMemberColumns) {
    if (!memberColumnMap.has(column)) {
      throw new Error(`Required column Member_Account.${column} is missing.`);
    }
  }
  if (!memberColumnMap.get('Member_Account_ID').toLowerCase().includes('auto_increment')) {
    throw new Error('Member_Account.Member_Account_ID must be AUTO_INCREMENT; apply the auth migration.');
  }

  for (const column of ['Email', 'Username']) {
    const [indexes] = await pool.execute(
      `SELECT INDEX_NAME
         FROM INFORMATION_SCHEMA.STATISTICS
        WHERE TABLE_SCHEMA = DATABASE()
          AND TABLE_NAME = 'Member_Account'
          AND NON_UNIQUE = 0
        GROUP BY INDEX_NAME
       HAVING COUNT(*) = 1
          AND MAX(COLUMN_NAME) = ?`,
      [column]
    );
    if (indexes.length === 0) {
      throw new Error(`Member_Account.${column} needs a single-column unique index; apply the auth migration.`);
    }
  }

  const [sessionColumns] = await pool.execute(
    `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'app_sessions'`
  );
  const sessionColumnNames = new Set(
    sessionColumns.map(
      /** ดึงชื่อคอลัมน์ session จากแถว metadata หนึ่งแถว */
      (column) => column.COLUMN_NAME
    )
  );
  for (const column of ['session_id', 'expires_at', 'session_data']) {
    if (!sessionColumnNames.has(column)) {
      throw new Error(`Required column app_sessions.${column} is missing; apply the auth migration.`);
    }
  }

  const [adminColumns] = await pool.execute(
    `SELECT COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = 'Admin_Account'`
  );
  const adminColumnNames = new Set(
    adminColumns.map(
      /** ดึงชื่อคอลัมน์ผู้ดูแลจากแถว metadata หนึ่งแถว */
      (column) => column.COLUMN_NAME
    )
  );
  for (const column of ['Admin_Account_ID', 'Status']) {
    if (!adminColumnNames.has(column)) {
      throw new Error(`Required column Admin_Account.${column} is missing.`);
    }
  }

  const requiredBusinessColumns = {
    Category: ['Category_ID', 'Category_Name'],
    Product: [
      'Product_ID', 'Product_Code', 'Product_name', 'Price', 'Material',
      'Weight', 'Description', 'Dimension', 'Product_Image', 'Additional_Image', 'Category_ID'
    ],
    Order: ['Order_ID', 'Status', 'Shipping_Address', 'Shipping_Fee', 'Member_Account_ID'],
    Order_Detail: ['Order_Detail_ID', 'Unit_Price', 'Quantity', 'Product_ID', 'Order_ID'],
    Payment: ['Transaction_Ref', 'Status', 'Payment_Type', 'Order_ID'],
    Admin: ['Admin_ID', 'Admin_Account_ID'],
    Admin_Log: ['Admin_Log_ID', 'Action', 'Admin_Account_ID'],
    Admin_Account_Manage_Product: ['Admin_Account_ID', 'Product_ID'],
    Address: ['Member_Account_ID', 'Address', 'Postcode']
  };
  const [businessColumns] = await pool.execute(
    `SELECT TABLE_NAME, COLUMN_NAME
       FROM INFORMATION_SCHEMA.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()`
  );
  const businessColumnMap = new Map();
  for (const column of businessColumns) {
    const tableName = column.TABLE_NAME.toLowerCase();
    if (!businessColumnMap.has(tableName)) {
      businessColumnMap.set(tableName, new Set());
    }
    businessColumnMap.get(tableName).add(column.COLUMN_NAME);
  }
  for (const [table, columns] of Object.entries(requiredBusinessColumns)) {
    const tableColumns = businessColumnMap.get(table.toLowerCase());
    if (!tableColumns) throw new Error(`Required table ${table} is missing; apply the business schema migration.`);
    for (const column of columns) {
      if (!tableColumns.has(column)) {
        throw new Error(`Required column ${table}.${column} is missing; apply the business schema migration.`);
      }
    }
  }

  const [adminRows] = await pool.execute(
    `SELECT Admin_Account_ID
       FROM Admin_Account
      WHERE Admin_Account_ID = ?
        AND Status = 1
      LIMIT 1`,
    [defaultAdminAccountId]
  );
  if (adminRows.length !== 1) {
    throw new Error('DEFAULT_ADMIN_ACCOUNT_ID must reference an active Admin_Account.');
  }
}

module.exports = { verifySchema };
