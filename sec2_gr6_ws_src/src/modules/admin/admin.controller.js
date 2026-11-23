const bcrypt = require('bcryptjs');
const { asyncHandler } = require('../../middleware/async-handler');
const { requireAdmin } = require('../../middleware/require-admin');
const { AppError } = require('../../errors/app-error');
const {
  createAdmin,
  createProduct,
  deactivateAdmin,
  deactivateMember,
  deleteProduct,
  listAdminProducts,
  listAdmins,
  listMembers,
  updateAdmin,
  updateMember,
  updateProduct
} = require('./admin.service');

/**
 * ประกอบ router สำหรับ API ผู้ดูแล รวมการเข้าสู่ระบบและการจัดการข้อมูลหลังผ่านสิทธิ์
 * รับ pool สำหรับ query และ config สำหรับตั้งค่าคุกกี้; คืน Express Router
 * ลงทะเบียน route ที่อ่าน/แก้ไขข้อมูลและจัดการ session ของผู้ดูแล
 */
function createAdminRouter({ pool, config }) {
  const express = require('express');
  const router = express.Router();

  router.post('/login', asyncHandler(
    /**
     * ตรวจข้อมูลเข้าสู่ระบบผู้ดูแล ตรวจรหัสผ่าน และสร้าง session ใหม่
     * รับ request/response จาก Express; ตอบข้อมูลผู้ดูแลเมื่อสำเร็จหรือโยน AppError เมื่อไม่ผ่าน
     * query ฐานข้อมูล ใช้ bcrypt และเขียนสถานะผู้ดูแลลง session
     */
    async (request, response) => {
    const username = request.body && request.body.username;
    const password = request.body && request.body.password;
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
      throw new AppError(400, 'VALIDATION_ERROR', 'Username and password are required.');
    }

    const [rows] = await pool.execute(
      `SELECT aa.Admin_Account_ID, aa.Username, aa.Password, aa.Status,
              a.Admin_ID, a.Firstname, a.Lastname, a.Email, a.Phone
         FROM Admin_Account aa
         JOIN Admin a ON a.Admin_Account_ID = aa.Admin_Account_ID
        WHERE aa.Username = ?
          AND aa.Status = 1
        LIMIT 1`,
      [username.trim()]
    );
    if (rows.length !== 1 || !(await bcrypt.compare(password, rows[0].Password.toString('utf8')))) {
      throw new AppError(401, 'INVALID_CREDENTIALS', 'Username or password is incorrect.');
    }

    await regenerateSession(request);
    request.session.adminAccountId = rows[0].Admin_Account_ID;
    request.session.role = 'admin';
    await saveSession(request);
    response.status(200).json({
      data: {
        admin: {
          id: `A-${String(rows[0].Admin_ID).padStart(2, '0')}`,
          username: rows[0].Username,
          firstName: rows[0].Firstname,
          lastName: rows[0].Lastname,
          email: rows[0].Email
        }
      }
    });
    }
  ));

  router.post('/logout', asyncHandler(
    /**
     * ออกจากระบบผู้ดูแลโดยทำลาย session และล้างคุกกี้
     * รับ request/response; ตอบ HTTP 204 หลังทำลาย session สำเร็จ
     * อาจเรียก session store และส่ง Set-Cookie สำหรับลบคุกกี้
     */
    async (request, response) => {
    if (request.session) await destroySession(request);
    response.clearCookie(config.session.cookieName, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.environment === 'production',
      path: '/'
    });
    response.status(204).end();
    }
  ));

  router.get('/me', requireAdmin(pool),
    /** ส่งข้อมูลผู้ดูแลที่ middleware ยืนยันแล้วกลับไปใน JSON ด้วย HTTP 200 */
    (request, response) => {
      response.status(200).json({ data: { admin: request.admin } });
    }
  );

  router.use(requireAdmin(pool));

  router.get('/products', asyncHandler(
    /** อ่านรายการสินค้าในหน้าจัดการและตอบข้อมูลพร้อม HTTP 200 */
    async (request, response) => {
    response.status(200).json({ data: await listAdminProducts(pool, request.query) });
    }
  ));
  router.post('/products', asyncHandler(
    /** สร้างสินค้าจาก body และตอบรหัสสินค้าที่สร้างด้วย HTTP 201 */
    async (request, response) => {
    const id = await createProduct(pool, request.admin, request.body || {});
    response.status(201).json({ data: { id } });
    }
  ));
  router.patch('/products/:id', asyncHandler(
    /** ปรับปรุงข้อมูลสินค้าตามพารามิเตอร์ id แล้วตอบผลการอัปเดต */
    async (request, response) => {
    await updateProduct(pool, request.admin, request.params.id, request.body || {});
    response.status(200).json({ data: { updated: true } });
    }
  ));
  router.delete('/products/:id', asyncHandler(
    /** ลบสินค้าตาม id และตอบ HTTP 204 เมื่อดำเนินการสำเร็จ */
    async (request, response) => {
    await deleteProduct(pool, request.admin, request.params.id);
    response.status(204).end();
    }
  ));

  router.get('/members', asyncHandler(
    /** ค้นหารายชื่อสมาชิกตาม query string และตอบเป็นรายการ members */
    async (request, response) => {
    const members = await listMembers(pool, request.query);
    response.status(200).json({ data: { members } });
    }
  ));
  router.patch('/members/:id', asyncHandler(
    /** แก้ไขข้อมูลสมาชิกตาม id และตอบสถานะการอัปเดต */
    async (request, response) => {
    await updateMember(pool, request.admin, request.params.id, request.body || {});
    response.status(200).json({ data: { updated: true } });
    }
  ));
  router.delete('/members/:id', asyncHandler(
    /** ปิดใช้งานบัญชีสมาชิกตาม id และตอบ HTTP 204 */
    async (request, response) => {
    await deactivateMember(pool, request.admin, request.params.id);
    response.status(204).end();
    }
  ));

  router.get('/admins', asyncHandler(
    /** ค้นหารายชื่อผู้ดูแลตาม query string และตอบเป็นรายการ admins */
    async (request, response) => {
    const admins = await listAdmins(pool, request.query);
    response.status(200).json({ data: { admins } });
    }
  ));
  router.post('/admins', asyncHandler(
    /** สร้างบัญชีผู้ดูแลจาก body และตอบรหัสที่สร้างด้วย HTTP 201 */
    async (request, response) => {
    const id = await createAdmin(pool, request.admin, request.body || {});
    response.status(201).json({ data: { id } });
    }
  ));
  router.patch('/admins/:id', asyncHandler(
    /** แก้ไขข้อมูลผู้ดูแลตาม id และตอบสถานะการอัปเดต */
    async (request, response) => {
    await updateAdmin(pool, request.admin, request.params.id, request.body || {});
    response.status(200).json({ data: { updated: true } });
    }
  ));
  router.delete('/admins/:id', asyncHandler(
    /** ปิดใช้งานบัญชีผู้ดูแลตาม id และตอบ HTTP 204 */
    async (request, response) => {
    await deactivateAdmin(pool, request.admin, request.params.id);
    response.status(204).end();
    }
  ));

  return router;
}

/**
 * แปลง callback ของ regenerate session ให้เรียกใช้งานด้วย Promise
 * รับ request ที่มี session และคืน Promise ซึ่ง resolve เมื่อสร้าง session ใหม่สำเร็จ
 * ส่ง error ของ session store ไปเป็น rejection
 */
function regenerateSession(request) {
  return new Promise(
    /** รับ resolver/rejector เพื่อรอผลการสร้าง session แบบ callback */
    (resolve, reject) => {
    request.session.regenerate(
      /** ส่งผลสร้าง session ใหม่ไปยัง Promise โดย reject เมื่อมี error */
      (error) => error ? reject(error) : resolve()
    );
    }
  );
}

/**
 * บันทึกข้อมูล session ลง store และคืน Promise สำหรับรอผลการเขียน
 * รับ request ที่มี session; reject เมื่อ store ส่ง error และ resolve เมื่อบันทึกสำเร็จ
 */
function saveSession(request) {
  /** แปลง callback ของ session.save ให้เป็นผลสำเร็จหรือ rejection ของ Promise */
  return new Promise(
    /** รับ resolver/rejector เพื่อรอผลการทำงานแบบ callback */
    (resolve, reject) => {
    request.session.save(
      /** ส่งผลบันทึก session ไปยัง Promise โดย reject เมื่อมี error */
      (error) => error ? reject(error) : resolve()
    );
    }
  );
}

/**
 * ทำลาย session ปัจจุบันและห่อ callback เป็น Promise
 * รับ request ที่มี session; resolve เมื่อทำลายสำเร็จ หรือ reject เมื่อ store ส่ง error
 */
function destroySession(request) {
  /** ส่งผลลัพธ์จาก session.destroy กลับผ่าน Promise */
  return new Promise(
    /** รับ resolver/rejector เพื่อรอผลการทำงานแบบ callback */
    (resolve, reject) => {
    request.session.destroy(
      /** ส่งผลทำลาย session ไปยัง Promise โดย reject เมื่อมี error */
      (error) => error ? reject(error) : resolve()
    );
    }
  );
}

module.exports = { createAdminRouter };
