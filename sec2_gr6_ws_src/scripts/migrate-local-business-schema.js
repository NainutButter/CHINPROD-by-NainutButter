require('dotenv').config();
const fs = require('fs');
const path = require('path');
const mysql = require('mysql2/promise');
const { loadConfig } = require('../src/config');

/**
 * ใช้ schema ส่วนธุรกิจจากไฟล์ SQL เพื่อ migrate ฐานข้อมูล local ที่กำหนดไว้เท่านั้น
 * ไม่รับพารามิเตอร์; คืน Promise หลังรัน SQL และปิด connection
 * อ่าน credential/schema จากดิสก์และปฏิเสธ environment หรือปลายทางที่ไม่ใช่ dev เฉพาะ
 */
async function migrateLocalBusinessSchema() {
  const config = loadConfig(process.env);
  if (config.environment === 'production' || config.database.host !== '127.0.0.1'
      || config.database.port !== 3307 || config.database.database !== 'chinprod_dev') {
    throw new Error('Business schema migration is restricted to 127.0.0.1:3307/chinprod_dev.');
  }

  const credentialsPath = path.join(
    process.env.LOCALAPPDATA || require('os').homedir(),
    'ChinProdDev',
    'mysql-admin.txt'
  );
  const credentials = Object.fromEntries(
    fs.readFileSync(credentialsPath, 'utf8')
      .split(/\r?\n/)
      .map(
        /**
         * แยกบรรทัด credential เป็นคู่ชื่อ/ค่าโดยแบ่งที่เครื่องหมาย colon แรก
         * รับข้อความหนึ่งบรรทัด; คืนคู่ key/value หรือคู่ค่าว่างเมื่อรูปแบบไม่ครบ
         */
        (line) => {
        const separator = line.indexOf(':');
        return separator < 0
          ? ['', '']
          : [line.slice(0, separator).trim().toLowerCase(), line.slice(separator + 1).trim()];
        }
      )
      .filter(
        /** ตัดรายการที่ไม่มีชื่อ credential เพื่อไม่ใส่ข้อมูลว่างใน object */
        ([key]) => key
      )
  );
  if (!credentials.user || !credentials.password) {
    throw new Error('The local MySQL administrator credentials file is incomplete.');
  }

  const databaseSql = fs.readFileSync(
    path.resolve(__dirname, '..', '..', 'sec2_gr6_database.sql'),
    'utf8'
  );
  const startMarker = '-- BEGIN BUSINESS SCHEMA';
  const endMarker = '-- END BUSINESS SCHEMA';
  const start = databaseSql.indexOf(startMarker);
  const end = databaseSql.indexOf(endMarker);
  if (start < 0 || end <= start) {
    throw new Error('The business schema section is missing from sec2_gr6_database.sql.');
  }
  const migration = databaseSql.slice(start + startMarker.length, end).trim();
  const connection = await mysql.createConnection({
    host: config.database.host,
    port: config.database.port,
    user: credentials.user,
    password: credentials.password,
    database: config.database.database,
    multipleStatements: true
  });
  try {
    await connection.query(migration);
    console.log('Applied local workbook-compatible business schema to chinprod_dev.');
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  migrateLocalBusinessSchema().catch(
    /**
     * แสดงสาเหตุเมื่อ local schema migration ล้มเหลวและส่งสถานะผิดพลาดกลับ shell
     * รับ error จาก Promise; พิมพ์ข้อความและตั้ง exit code เป็น 1
     */
    (error) => {
    console.error('Local business schema migration failed:', error.message);
    process.exitCode = 1;
    }
  );
}

module.exports = { migrateLocalBusinessSchema };
