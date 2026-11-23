const { asyncHandler } = require('../../middleware/async-handler');
const { requireMember } = require('../../middleware/require-member');
const { authenticateMember, registerMember } = require('./auth.service');

/**
 * สร้าง controller สำหรับสมัครสมาชิก เข้าสู่ระบบ ออกจากระบบ และอ่าน session
 * รับ pool/config; คืน object ของ Express handlers ซึ่งเรียก service และจัดการ cookie/session
 */
function createAuthController({ pool, config }) {
  return {
    register: asyncHandler(
      /**
       * สมัครสมาชิกจาก body และตอบข้อมูลสมาชิกที่เปิดเผยได้
       * รับ request/response; ส่ง HTTP 201 หรือส่งข้อผิดพลาดให้ Express
       * เรียก auth service เพื่อเขียนบัญชีใหม่ในฐานข้อมูล
       */
      async (request, response) => {
      const member = await registerMember(
        pool,
        request.body || {},
        config.auth.defaultAdminAccountId
      );
      response.status(201).json({ data: { member } });
      }
    ),

    login: asyncHandler(
      /**
       * ยืนยันข้อมูลเข้าสู่ระบบสมาชิกและสร้าง session เมื่อผ่านการตรวจ
       * รับ request/response; ตอบ HTTP 200 พร้อมสมาชิก หรือส่ง error ให้ Express
       * เขียน memberId/role ลง session และบันทึก session store
       */
      async (request, response) => {
      const member = await authenticateMember(
        pool,
        request.body && request.body.email,
        request.body && request.body.password
      );
      await regenerateSession(request);
      request.session.memberId = member.id;
      request.session.role = 'member';
      await saveSession(request);
      response.status(200).json({ data: { member } });
      }
    ),

    logout: asyncHandler(
      /**
       * ทำลาย session สมาชิกและล้าง cookie สำหรับการออกจากระบบ
       * รับ request/response; ตอบ HTTP 204 หลังทำงานเสร็จ
       * อาจเรียก session store และแก้ไข header cookie
       */
      async (request, response) => {
      if (request.session) {
        await destroySession(request);
      }
      response.clearCookie(config.session.cookieName, {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.environment === 'production',
        path: '/'
      });
      response.status(204).end();
      }
    ),

    me: [
      requireMember(pool),
      /**
       * ส่งข้อมูลสมาชิกที่ middleware ยืนยันไว้กลับไปยังผู้เรียก
       * รับ request/response; ตอบ JSON ด้วย HTTP 200 โดยไม่ query ฐานข้อมูลซ้ำ
       */
      (request, response) => {
        response.status(200).json({ data: { member: request.member } });
      }
    ]
  };
}

/**
 * แปลงการสร้าง session แบบ callback เป็น Promise
 * รับ request; คืน Promise ที่ resolve หลัง session ถูกสร้างใหม่ หรือ reject เมื่อเกิด error
 */
function regenerateSession(request) {
  return new Promise(
    /** รับ resolver/rejector ของ Promise เพื่อรอ callback จาก express-session */
    (resolve, reject) => {
      request.session.regenerate(
        /** resolve เมื่อสร้าง session ใหม่สำเร็จ หรือ reject ด้วย error จาก store */
        (error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        }
      );
    }
  );
}

/**
 * บันทึก session ปัจจุบันและคืน Promise สำหรับรอผลการจัดเก็บ
 * รับ request; resolve เมื่อบันทึกสำเร็จ และ reject เมื่อ store ส่ง error
 */
function saveSession(request) {
  return new Promise(
    /** รับ resolver/rejector เพื่อแปลงการบันทึก session แบบ callback เป็น Promise */
    (resolve, reject) => {
      request.session.save(
        /** resolve เมื่อบันทึก session สำเร็จ หรือ reject เมื่อ store ส่ง error */
        (error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        }
      );
    }
  );
}

/**
 * ทำลาย session ปัจจุบันโดยห่อ callback เป็น Promise
 * รับ request; resolve เมื่อทำลายสำเร็จและ reject เมื่อ store แจ้งข้อผิดพลาด
 */
function destroySession(request) {
  return new Promise(
    /** รับ resolver/rejector เพื่อแปลงการทำลาย session แบบ callback เป็น Promise */
    (resolve, reject) => {
      request.session.destroy(
        /** resolve เมื่อทำลาย session สำเร็จ หรือ reject เมื่อ store ส่ง error */
        (error) => {
          if (error) {
            reject(error);
            return;
          }
          resolve();
        }
      );
    }
  );
}

module.exports = { createAuthController };
