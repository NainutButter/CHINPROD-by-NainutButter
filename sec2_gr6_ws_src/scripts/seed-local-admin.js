require('dotenv').config();

const bcrypt = require('bcryptjs');
const crypto = require('node:crypto');
const { loadConfig } = require('../src/config');
const { createPool } = require('../src/db/pool');

/**
 * สร้างบัญชีเจ้าของการลงทะเบียนสำหรับฐานข้อมูล chinprod_dev ที่แยกไว้
 * ไม่รับพารามิเตอร์; คืน Promise หลังตรวจ/สร้างบัญชีและปิด pool
 * ปฏิเสธฐานข้อมูลอื่นหรือมีบัญชีเดิมที่ไม่ตรงเงื่อนไข และ hash รหัสผ่านสุ่มก่อนบันทึก
 */
async function seedLocalAdmin() {
  const config = loadConfig(process.env);
  if (config.environment !== 'development' || config.database.database !== 'chinprod_dev') {
    throw new Error('Refusing to seed outside the isolated chinprod_dev development database.');
  }

  const pool = createPool(config.database);
  try {
    const [existingAdmin] = await pool.execute(
      `SELECT Admin_Account_ID
         FROM Admin_Account
        WHERE Admin_Account_ID = ?
          AND Status = 1
        LIMIT 1`,
      [config.auth.defaultAdminAccountId]
    );
    if (existingAdmin.length === 1) {
      console.log('The configured active local registration owner already exists.');
      return;
    }

    const [rows] = await pool.execute(
      'SELECT COUNT(*) AS account_count FROM Admin_Account'
    );
    if (Number(rows[0].account_count) !== 0) {
      throw new Error('Admin_Account is not empty and the configured active owner was not found; refusing to alter existing rows.');
    }

    const unusableRandomPassword = crypto.randomBytes(48).toString('base64url');
    const passwordHash = await bcrypt.hash(unusableRandomPassword, 12);
    await pool.execute(
      `INSERT INTO Admin_Account
        (Admin_Account_ID, Username, Password, Status)
       VALUES (?, ?, ?, 1)`,
      [
        config.auth.defaultAdminAccountId,
        'chinprod-dev-registration-owner',
        passwordHash
      ]
    );
    console.log('Created the active local registration-owner account.');
  } finally {
    await pool.end();
  }
}

seedLocalAdmin().catch(
  /**
   * รายงานข้อผิดพลาดของการ seed local Auth และทำให้ process ออกด้วยสถานะล้มเหลว
   * รับ error จาก Promise ของ seedLocalAdmin; พิมพ์รายละเอียดและตั้ง exitCode เป็น 1
   */
  (error) => {
  console.error('Local Auth seed failed:', error);
  process.exitCode = 1;
  }
);
