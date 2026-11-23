const express = require('express');
const { asyncHandler } = require('../../middleware/async-handler');
const { requireMember } = require('../../middleware/require-member');
const { createOrder, listMemberOrders } = require('./orders.service');

/**
 * สร้าง router สำหรับที่อยู่และคำสั่งซื้อของสมาชิกที่ผ่านการยืนยันตัวตน
 * รับ pool; คืน Express Router ซึ่งป้องกันทุก route ด้วย requireMember
 */
function createOrdersRouter({ pool }) {
  const router = express.Router();
  router.use(requireMember(pool));

  router.get('/address', asyncHandler(
    /** อ่านที่อยู่จัดส่งล่าสุดของสมาชิกและตอบ null เมื่อยังไม่มีข้อมูล */
    async (request, response) => {
    const [rows] = await pool.execute(
      `SELECT House_Num, Street, Postcode, Province, District, Subdistrict
         FROM Address
        WHERE Member_Account_ID = ?
        LIMIT 1`,
      [request.member.id]
    );
    response.status(200).json({ data: { address: rows[0] || null } });
    }
  ));

  router.get('/', asyncHandler(
    /** โหลดประวัติคำสั่งซื้อของสมาชิกปัจจุบันและตอบเป็น JSON */
    async (request, response) => {
    const orders = await listMemberOrders(pool, request.member.id);
    response.status(200).json({ data: { orders } });
    }
  ));

  router.post('/', asyncHandler(
    /** สร้างคำสั่งซื้อจาก body ของสมาชิกและตอบข้อมูลด้วย HTTP 201 */
    async (request, response) => {
    const order = await createOrder(pool, request.member.id, request.body || {});
    response.status(201).json({ data: { order } });
    }
  ));

  return router;
}

module.exports = { createOrdersRouter };
