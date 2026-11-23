const session = require('express-session');

class MySQLSessionStore extends session.Store {
  /** เชื่อมต่อ store กับ connection pool ที่ใช้จัดเก็บข้อมูล session ใน MySQL */
  constructor(pool) {
    super();
    this.pool = pool;
  }

  /**
   * อ่านข้อมูล session ที่ยังไม่หมดอายุจากฐานข้อมูล
   * รับ sessionId และ callback แบบ Express Store; callback ได้รับ error และข้อมูลที่แปลงจาก JSON
   * มีผลข้างเคียงคือส่งคำสั่ง SELECT และรายงานผลหรือข้อผิดพลาดผ่าน callback
   */
  get(sessionId, callback) {
    this.pool.execute(
      `SELECT session_data
         FROM app_sessions
        WHERE session_id = ?
           AND expires_at > UTC_TIMESTAMP(3)
        LIMIT 1`,
      [sessionId]
    ).then(
      /**
       * ตรวจผล SELECT แล้วเรียก callback ด้วยข้อมูล session ที่อ่านได้
       * รับ rows จากผล query; คืน undefined และส่ง null/session data หรือ parse error ผ่าน callback
       */
      ([rows]) => {
      if (rows.length === 0) {
        callback(null, null);
        return;
      }
      callback(null, JSON.parse(rows[0].session_data));
      }
    ).catch(callback);
  }

  /**
   * บันทึกหรือแทนที่ข้อมูล session พร้อมวันหมดอายุในฐานข้อมูล
   * รับ sessionId, sessionData และ callback; callback ได้รับ error หรือ null เมื่อบันทึกสำเร็จ
   * แปลงข้อมูลเป็น JSON และเขียนลงตาราง app_sessions
   */
  set(sessionId, sessionData, callback) {
    let expiresAt;
    try {
      expiresAt = this.getExpiry(sessionData);
    } catch (error) {
      callback(error);
      return;
    }
    this.pool.execute(
      `INSERT INTO app_sessions (session_id, expires_at, session_data)
       VALUES (?, ?, ?)
       ON DUPLICATE KEY UPDATE
         expires_at = VALUES(expires_at),
         session_data = VALUES(session_data)`,
      [sessionId, expiresAt, JSON.stringify(sessionData)]
    ).then(
      /** แจ้ง callback ว่าการ INSERT/UPDATE session สำเร็จ */
      () => callback(null)
    ).catch(callback);
  }

  /**
   * ต่ออายุ session ที่มีอยู่โดยปรับเวลาหมดอายุจาก cookie
   * รับ sessionId, sessionData และ callback สำหรับรายงานผล; ไม่เขียนทับเนื้อหา session
   * มีผลข้างเคียงคือ UPDATE แถวของ session ในฐานข้อมูล
   */
  touch(sessionId, sessionData, callback) {
    let expiresAt;
    try {
      expiresAt = this.getExpiry(sessionData);
    } catch (error) {
      callback(error);
      return;
    }
    this.pool.execute(
      'UPDATE app_sessions SET expires_at = ? WHERE session_id = ?',
      [expiresAt, sessionId]
    ).then(
      /** แจ้ง callback ว่าการต่ออายุ session สำเร็จ */
      () => callback(null)
    ).catch(callback);
  }

  /**
   * ลบ session ตามรหัสที่ระบุและแจ้งผลผ่าน callback
   * รับ sessionId และ callback; คืนผลการลบผ่าน callback โดยไม่มีค่า return ที่ใช้โดยตรง
   */
  destroy(sessionId, callback) {
    this.pool.execute(
      'DELETE FROM app_sessions WHERE session_id = ?',
      [sessionId]
    ).then(
      /** แจ้ง callback ว่าการลบ session สำเร็จ */
      () => callback(null)
    ).catch(callback);
  }

  /**
   * ลบ session ทั้งหมดที่หมดอายุแล้ว
   * คืน Promise ของคำสั่ง DELETE เพื่อให้ผู้เรียกรอผลหรือจัดการข้อผิดพลาดได้
   */
  pruneExpired() {
    return this.pool.execute(
      'DELETE FROM app_sessions WHERE expires_at <= UTC_TIMESTAMP(3)'
    );
  }

  /**
   * คำนวณเวลาหมดอายุจาก cookie ของ session หรือใช้ค่าเริ่มต้นเจ็ดวัน
   * รับ sessionData และคืน Date; โยน Error หากวันหมดอายุที่ระบุแปลงเป็นวันที่ไม่ได้
   */
  getExpiry(sessionData) {
    const expiresAt = sessionData.cookie && sessionData.cookie.expires
      ? new Date(sessionData.cookie.expires)
      : new Date(Date.now() + 1000 * 60 * 60 * 24 * 7);
    if (Number.isNaN(expiresAt.getTime())) {
      throw new Error('Session cookie expiry is invalid.');
    }
    return expiresAt;
  }
}

module.exports = { MySQLSessionStore };
