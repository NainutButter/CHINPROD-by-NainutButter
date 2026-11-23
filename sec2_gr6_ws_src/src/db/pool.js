const mysql = require('mysql2/promise');

/**
 * สร้าง MySQL connection pool จากค่าการเชื่อมต่อที่กำหนด
 * รับ databaseConfig และคืน pool ที่ตั้งค่า charset, เขตเวลา และจำนวน connection ไว้สำหรับแอป
 * การเปิดการเชื่อมต่อจริงเกิดขึ้นเมื่อ pool ถูกใช้งาน
 */
function createPool(databaseConfig) {
  return mysql.createPool({
    ...databaseConfig,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    charset: 'utf8mb4',
    timezone: 'Z'
  });
}

module.exports = { createPool };
