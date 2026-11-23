const { AppError } = require('../errors/app-error');
const { asyncHandler } = require('./async-handler');
const { toPublicMember } = require('../modules/auth/auth.mapper');

/**
 * สร้าง middleware ตรวจสอบสมาชิกจาก session และสถานะสมาชิกในฐานข้อมูล
 * รับ pool และคืน Express middleware; เมื่อผ่านจะกำหนดข้อมูลสาธารณะลง request.member
 * อ่านบัญชีสมาชิกและทำลาย session หากบัญชีไม่พบหรือปิดใช้งาน
 */
function requireMember(pool) {
  return asyncHandler(
    /**
     * ตรวจ session แล้วโหลดข้อมูลสมาชิกที่ยัง active
     * รับ request, response และ next; เรียก next เมื่อผ่านหรือส่งข้อผิดพลาดให้ Express
     * query ฐานข้อมูล กำหนด request.member และอาจลบ session ที่ใช้ไม่ได้
     */
    async (request, response, next) => {
    const memberId = request.session && request.session.memberId;
    if (!memberId || request.session.role !== 'member') {
      throw new AppError(401, 'AUTH_REQUIRED', 'Please sign in to continue.');
    }

    const [rows] = await pool.execute(
      `SELECT Member_Account_ID, Username, Firstname, LastName, Email, Phone
         FROM Member_Account
        WHERE Member_Account_ID = ?
          AND Status = 1
        LIMIT 1`,
      [memberId]
    );
    if (rows.length !== 1) {
      /**
       * ล้าง session ที่ไม่สัมพันธ์กับบัญชีสมาชิกที่ใช้งานได้
       * รับ error จาก store; ส่ง error ดังกล่าวหรือ AUTH_REQUIRED ผ่าน next
       */
      request.session.destroy(
        /**
         * ทำลาย session ที่ไม่สัมพันธ์กับบัญชีสมาชิกที่ใช้งานได้
         * รับ error จาก store; ส่ง error ดังกล่าวหรือ AUTH_REQUIRED ผ่าน next
         */
        (error) => {
        if (error) {
          next(error);
          return;
        }
        next(new AppError(401, 'AUTH_REQUIRED', 'Please sign in to continue.'));
        }
      );
      return;
    }

    request.member = toPublicMember(rows[0]);
    next();
    }
  );
}

module.exports = { requireMember, toPublicMember };
