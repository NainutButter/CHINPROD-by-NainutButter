require('dotenv').config();

const bcrypt = require('bcryptjs');
const { loadConfig } = require('../src/config');
const { createPool } = require('../src/db/pool');

/**
 * อ่าน environment variable ที่จำเป็นและปฏิเสธค่า placeholder
 * รับชื่อ name; คืนค่าที่ตัดช่องว่างหรือโยน Error เมื่อไม่มีค่าที่ใช้ได้
 */
function requiredValue(name) {
  const value = process.env[name];
  if (typeof value !== 'string' || value.trim() === '' || value.startsWith('replace-this-')) {
    throw new Error(`${name} must be set to a non-placeholder value.`);
  }
  return value.trim();
}

/**
 * สร้างบัญชีผู้ดูแลเริ่มต้นสำหรับ production Docker หากยังไม่มีบัญชีดังกล่าว
 * ไม่รับพารามิเตอร์; คืน Promise เมื่อ seed เสร็จหรือบัญชีเดิม active อยู่แล้ว
 * ตรวจ environment, hash รหัสผ่าน และเขียนบัญชี/โปรไฟล์ใน transaction ก่อนปิด pool
 */
async function seedDockerAdmin() {
  const config = loadConfig(process.env);
  if (config.environment !== 'production' || config.database.database !== 'chinprod') {
    throw new Error('The Docker administrator seed is restricted to the production-mode chinprod database.');
  }

  const username = requiredValue('ADMIN_USERNAME');
  const password = requiredValue('ADMIN_PASSWORD');
  if (username.length > 50) throw new Error('ADMIN_USERNAME must not exceed 50 characters.');
  if (Buffer.byteLength(password, 'utf8') < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new Error('ADMIN_PASSWORD must be between 12 and 72 UTF-8 bytes.');
  }

  const pool = createPool(config.database);
  let connection;
  try {
    connection = await pool.getConnection();
    const [existingAccounts] = await connection.execute(
      `SELECT Status
         FROM Admin_Account
        WHERE Admin_Account_ID = ?
        LIMIT 1`,
      [config.auth.defaultAdminAccountId]
    );
    if (existingAccounts.length === 1) {
      if (Number(existingAccounts[0].Status) !== 1) {
        throw new Error('The configured default administrator account exists but is inactive.');
      }
      console.log('The configured Docker administrator already exists; keeping its current credentials.');
      return;
    }

    const [existingUsernames] = await connection.execute(
      'SELECT Admin_Account_ID FROM Admin_Account WHERE Username = ? LIMIT 1',
      [username]
    );
    if (existingUsernames.length > 0) {
      throw new Error('ADMIN_USERNAME is already assigned to a different administrator account.');
    }

    const passwordHash = await bcrypt.hash(password, 12);
    await connection.beginTransaction();
    const [accountResult] = await connection.execute(
      `INSERT INTO Admin_Account (Admin_Account_ID, Username, Password, Status)
       VALUES (?, ?, ?, 1)`,
      [config.auth.defaultAdminAccountId, username, passwordHash]
    );
    await connection.execute(
      `INSERT INTO Admin (Firstname, Lastname, Email, Phone, Admin_Account_ID)
       VALUES ('CHINPROD', 'Administrator', ?, '000-000-0000', ?)`,
      [process.env.ADMIN_EMAIL || `${username}@example.invalid`, accountResult.insertId]
    );
    await connection.commit();
    console.log('Created the initial Docker administrator from environment credentials.');
  } catch (error) {
    if (connection) await connection.rollback();
    throw error;
  } finally {
    if (connection) connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  seedDockerAdmin().catch(
    /**
     * รายงานความล้มเหลวของการสร้าง Docker administrator และกำหนด exit status
     * รับ error ที่ reject จาก seedDockerAdmin; พิมพ์ข้อความและตั้ง exitCode เป็น 1
     */
    (error) => {
    console.error('Docker administrator initialization failed:', error.message);
    process.exitCode = 1;
    }
  );
}

module.exports = { seedDockerAdmin };
