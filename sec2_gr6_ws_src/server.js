require('dotenv').config();

const { loadConfig } = require('./src/config');
const { createApp } = require('./src/app');
const { createPool } = require('./src/db/pool');
const { verifySchema } = require('./src/db/verify-schema');
const { MySQLSessionStore } = require('./src/db/mysql-session-store');

/**
 * เตรียมบริการฐานข้อมูลและ session ตรวจ schema ก่อนเปิด HTTP server
 * จากนั้นเริ่มงานล้าง session ที่หมดอายุเป็นระยะ และลงทะเบียนขั้นตอนปิดระบบ
 * หากขั้นตอนเริ่มต้นล้มเหลวจะปิด connection pool แล้วส่งข้อผิดพลาดกลับให้ caller
 */
async function start() {
  const config = loadConfig(process.env);
  const pool = createPool(config.database);
  const sessionStore = new MySQLSessionStore(pool);

  try {
    await verifySchema(pool, config.auth.defaultAdminAccountId);
    await sessionStore.pruneExpired();
  } catch (error) {
    await pool.end();
    throw error;
  }

  const sessionPruner = setInterval(
    // ลบ session ที่หมดอายุทุกชั่วโมง และบันทึกข้อผิดพลาดโดยไม่หยุด server
    () => {
      sessionStore.pruneExpired().catch((error) => {
        // บันทึกปัญหาการล้าง session โดยคงโปรเซสหลักให้ทำงานต่อ
        console.error('Expired session cleanup failed:', error);
      });
    },
    60 * 60 * 1000
  );
  sessionPruner.unref();

  const app = createApp({ pool, sessionStore, config });
  // แจ้ง port หลังจาก Express เปิดรับ connection สำเร็จแล้ว
  const onListening = () => {
    console.log(`CHINPROD application listening on port ${config.port}`);
  };
  const server = config.environment === 'production'
    ? app.listen(config.port, onListening)
    : app.listen(config.port, '127.0.0.1', onListening);

  /**
   * ปิดงานเบื้องหลังและหยุดรับ HTTP request เมื่อได้รับสัญญาณปิดโปรเซส
   * ปิด connection pool หลัง server ปิดเสร็จ และกำหนด exit code เมื่อมีข้อผิดพลาด
   */
  const shutdown = (signal) => {
    console.log(`${signal} received; shutting down CHINPROD.`);
    clearInterval(sessionPruner);
    // รอให้ Express ปิด listener และแจ้ง error หากหยุด HTTP server ไม่สำเร็จ
    server.close((serverError) => {
      if (serverError) {
        console.error('HTTP server shutdown failed:', serverError);
        process.exitCode = 1;
      }

      // ปิด MySQL pool ให้เรียบร้อยก่อนออกจากโปรเซส
      pool.end().then(() => {
        // ออกจากโปรเซสเมื่อปิด connection ทั้งหมดได้ตามปกติ
        process.exit();
      }).catch((databaseError) => {
        // กำหนดสถานะล้มเหลวและออกจากโปรเซสเมื่อปิด connection ไม่สำเร็จ
        console.error('MySQL pool shutdown failed:', databaseError);
        process.exitCode = 1;
        process.exit();
      });
    });
  };

  // ใช้ once เพื่อให้แต่ละสัญญาณเริ่มขั้นตอนปิดระบบได้ครั้งเดียว
  process.once('SIGINT', () => shutdown('SIGINT'));
  process.once('SIGTERM', () => shutdown('SIGTERM'));
}

// ดักข้อผิดพลาดจากการเริ่มระบบไว้ที่จุดเริ่มโปรแกรมและส่ง exit code ที่ล้มเหลวให้ OS
start().catch((error) => {
  console.error('CHINPROD startup failed:', error);
  process.exitCode = 1;
});
