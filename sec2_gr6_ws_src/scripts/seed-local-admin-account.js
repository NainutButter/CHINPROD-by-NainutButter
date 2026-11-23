require('dotenv').config();
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { execFileSync } = require('child_process');
const { loadConfig } = require('../src/config');
const { createPool } = require('../src/db/pool');

/**
 * สร้างบัญชีผู้ดูแล local พร้อมสร้างไฟล์ credential แบบจำกัดสิทธิ์
 * ไม่รับพารามิเตอร์; คืน Promise เมื่อสร้างบัญชีและไฟล์สำเร็จ หรือเมื่อพบไฟล์เดิม
 * เขียนฐานข้อมูลและ credential บนดิสก์; rollback และลบไฟล์ที่เพิ่งสร้างหากเกิดข้อผิดพลาด
 */
async function seedLocalAdminAccount() {
  if (process.env.NODE_ENV === 'production') {
    throw new Error('This script only creates a local development administrator.');
  }

  const config = loadConfig(process.env);
  const credentialsPath = path.join(
    process.env.LOCALAPPDATA || os.homedir(),
    'ChinProdDev',
    'admin-credentials.txt'
  );
  if (fs.existsSync(credentialsPath)) {
    console.log(`Local administrator credentials already exist at ${credentialsPath}.`);
    return;
  }

  const pool = createPool(config.database);
  const username = `dev-admin-${crypto.randomBytes(3).toString('hex')}`;
  const password = crypto.randomBytes(24).toString('base64url');
  const passwordHash = await bcrypt.hash(password, 12);
  const directory = path.dirname(credentialsPath);
  fs.mkdirSync(directory, { recursive: true });

  let connection;
  let credentialsWritten = false;
  try {
    connection = await pool.getConnection();
    await connection.beginTransaction();
    const [accountResult] = await connection.execute(
      `INSERT INTO Admin_Account (Username, Password, Status, Created_Date)
       VALUES (?, ?, 1, CURRENT_TIMESTAMP)`,
      [username, passwordHash]
    );
    await connection.execute(
      `INSERT INTO Admin (Firstname, Lastname, Email, Phone, Admin_Account_ID)
       VALUES ('Local', 'Administrator', ?, '000-000-0000', ?)`,
      [`${username}@localhost`, accountResult.insertId]
    );

    const content = `CHINPROD local development administrator\nUsername: ${username}\nPassword: ${password}\n`;
    fs.writeFileSync(credentialsPath, content, { encoding: 'utf8', flag: 'wx', mode: 0o600 });
    credentialsWritten = true;
    execFileSync('icacls.exe', [
      credentialsPath,
      '/inheritance:r',
      '/grant:r',
      `${process.env.USERDOMAIN}\\${process.env.USERNAME}:(R,W)`,
      'SYSTEM:(F)'
    ], { stdio: 'ignore' });
    await connection.commit();
    console.log(`Created local administrator credentials at ${credentialsPath}.`);
  } catch (error) {
    if (connection) await connection.rollback();
    if (credentialsWritten) fs.unlinkSync(credentialsPath);
    throw error;
  } finally {
    if (connection) connection.release();
    await pool.end();
  }
}

if (require.main === module) {
  seedLocalAdminAccount()
    .catch(
      /**
       * รายงานความล้มเหลวจากการ seed administrator ในเครื่อง
       * รับ error จาก Promise; พิมพ์ข้อความและตั้ง exitCode เพื่อให้ผู้เรียกทราบว่าล้มเหลว
       */
      (error) => {
      console.error('Local administrator seeding failed:', error.message);
      process.exitCode = 1;
      }
    );
}

module.exports = { seedLocalAdminAccount };
