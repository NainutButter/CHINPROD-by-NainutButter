const express = require('express');
const { asyncHandler } = require('../../middleware/async-handler');
const { requireMember } = require('../../middleware/require-member');
const { createOrder, listMemberOrders } = require('./orders.service');

function createOrdersRouter({ pool }) {
  const router = express.Router();
  router.use(requireMember(pool));

  router.get('/address', asyncHandler(async (request, response) => {
    const [rows] = await pool.execute(
      `SELECT House_Num, Street, Postcode, Province, District, Subdistrict
         FROM Address
        WHERE Member_Account_ID = ?
        LIMIT 1`,
      [request.member.id]
    );
    response.status(200).json({ data: { address: rows[0] || null } });
  }));

  router.get('/', asyncHandler(async (request, response) => {
    const orders = await listMemberOrders(pool, request.member.id);
    response.status(200).json({ data: { orders } });
  }));

  router.post('/', asyncHandler(async (request, response) => {
    const order = await createOrder(pool, request.member.id, request.body || {});
    response.status(201).json({ data: { order } });
  }));

  return router;
}

module.exports = { createOrdersRouter };
