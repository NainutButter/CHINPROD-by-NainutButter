const { AppError } = require('../errors/app-error');
const { asyncHandler } = require('./async-handler');

/**
 * สร้าง middleware ตรวจสอบสิทธิ์ผู้ดูแลจาก session และสถานะบัญชีในฐานข้อมูล
 * รับ pool และคืน Express middleware แบบ async; เมื่อผ่านจะกำหนดข้อมูลลง request.admin
 * อ่านบัญชีผู้ดูแลและทำลาย session ที่อ้างถึงบัญชีซึ่งไม่มีหรือถูกปิดใช้งาน
 */
function requireAdmin(pool) {
  return asyncHandler(
    /**
     * ตรวจ session และโหลดโปรไฟล์ผู้ดูแลที่ยังใช้งานได้
     * รับ request, response และ next; เรียก next เมื่อผ่านหรือส่งข้อผิดพลาดให้ Express
     * อ่านฐานข้อมูล กำหนด request.admin และอาจล้าง session ที่ไม่ถูกต้อง
     */
    async (request, response, next) => {
    const accountId = request.session && request.session.adminAccountId;
    if (!accountId || request.session.role !== 'admin') {
      throw new AppError(401, 'AUTH_REQUIRED', 'Please sign in as an administrator.');
    }

    const [rows] = await pool.execute(
      `SELECT aa.Admin_Account_ID, aa.Username, aa.Status,
              a.Admin_ID, a.Firstname, a.Lastname, a.Email, a.Phone
         FROM Admin_Account aa
         JOIN Admin a ON a.Admin_Account_ID = aa.Admin_Account_ID
        WHERE aa.Admin_Account_ID = ?
          AND aa.Status = 1
        LIMIT 1`,
      [accountId]
    );
    if (rows.length !== 1) {
      /**
       * ล้าง session ที่ผูกกับบัญชีผู้ดูแลที่ไม่พบหรือไม่ active แล้วส่งสถานะไม่ผ่านการยืนยัน
       * รับ error จาก session store; ส่ง error จริงหรือ AUTH_REQUIRED ต่อผ่าน next
       */
      request.session.destroy(
        /**
         * ทำลาย session ที่ผูกกับบัญชีผู้ดูแลซึ่งใช้ไม่ได้ แล้วรายงานผลต่อ Express
         * รับ error จาก session store; ส่ง error จริงหรือ AUTH_REQUIRED ผ่าน next
         */
        (error) => {
        if (error) {
          next(error);
          return;
        }
        next(new AppError(401, 'AUTH_REQUIRED', 'Please sign in as an administrator.'));
        }
      );
      return;
    }

    const row = rows[0];
    request.admin = {
      id: row.Admin_ID,
      accountId: row.Admin_Account_ID,
      username: row.Username,
      firstName: row.Firstname,
      lastName: row.Lastname,
      email: row.Email,
      phone: row.Phone
    };
    next();
    }
  );
}

module.exports = { requireAdmin };
