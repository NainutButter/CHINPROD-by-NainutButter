const assert = require('node:assert/strict');
const test = require('node:test');
const { MySQLSessionStore } = require('../src/db/mysql-session-store');

test('MySQL session store writes, reads, touches, and destroys session data',
  /**
   * ใช้ pool จำลองตรวจวงจร set/get/touch/destroy และเงื่อนไขเวลาอ่าน session
   * ไม่มีพารามิเตอร์; เรียก store ผ่าน Promise wrapper และยืนยันข้อมูลใน Map
   */
  async () => {
  const rows = new Map();
  const pool = {
    /**
     * จำลองคำสั่ง SQL ของ MySQLSessionStore และเก็บ session ใน Map
     * รับ SQL กับ values; คืนผลตาม operation เพื่อทดสอบ callback API ของ store
     */
    async execute(sql, values) {
      if (sql.includes('INSERT INTO app_sessions')) {
        rows.set(values[0], { expires_at: values[1], session_data: values[2] });
        return [{ affectedRows: 1 }, []];
      }
      if (sql.includes('SELECT session_data')) {
        assert.match(sql, /expires_at > UTC_TIMESTAMP\(3\)/);
        assert.doesNotMatch(sql, /UTC_TIMESTAMP\(3\)\+/);
        const row = rows.get(values[0]);
        return [row ? [{ session_data: row.session_data }] : [], []];
      }
      if (sql.includes('UPDATE app_sessions')) {
        const row = rows.get(values[1]);
        if (row) row.expires_at = values[0];
        return [{ affectedRows: row ? 1 : 0 }, []];
      }
      if (sql.includes('DELETE FROM app_sessions WHERE session_id')) {
        rows.delete(values[0]);
        return [{ affectedRows: 1 }, []];
      }
      throw new Error(`Unexpected SQL in test: ${sql}`);
    }
  };
  const store = new MySQLSessionStore(pool);
  const sessionData = {
    memberId: 4,
    cookie: { expires: new Date(Date.now() + 60_000).toISOString() }
  };
  /**
   * เรียกเมธอด callback-based ของ store ด้วยรูปแบบที่ await ได้
   * รับชื่อ method และ args ที่ส่งต่อให้ store; คืน Promise ของ value หรือ reject ด้วย error
   */
  const callStore = (method, ...args) => new Promise(
    /**
     * เรียก method ของ store และแปลง callback เป็น Promise ให้ test ใช้ await ได้
     * รับ resolve/reject; ส่งค่ากลับหรือข้อผิดพลาดจาก callback ตามผลที่ store รายงาน
     */
    (resolve, reject) => {
      store[method](
        ...args,
        /** resolve ด้วย value เมื่อไม่มี error และ reject เมื่อ store ส่ง error */
        (error, value) => error ? reject(error) : resolve(value)
      );
    }
  );

  await callStore('set', 'session-1', sessionData);
  assert.deepEqual(await callStore('get', 'session-1'), sessionData);
  await callStore('touch', 'session-1', sessionData);
  assert.equal(rows.has('session-1'), true);
  await callStore('destroy', 'session-1');
  assert.equal(await callStore('get', 'session-1'), null);
});
