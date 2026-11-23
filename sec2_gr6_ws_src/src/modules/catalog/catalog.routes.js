const express = require('express');
const { asyncHandler } = require('../../middleware/async-handler');
const { getProduct, listCategories, listProducts } = require('./catalog.service');

/**
 * สร้าง router สำหรับเส้นทางอ่านหมวดหมู่และสินค้า
 * รับ pool; คืน Express Router ที่ส่งคำขอไปยัง catalog service
 */
function createCatalogRouter({ pool }) {
  const router = express.Router();

  router.get('/categories', asyncHandler(
    /** อ่านหมวดหมู่และจำนวนสินค้า แล้วตอบผลเป็น JSON ด้วย HTTP 200 */
    async (request, response) => {
    const categories = await listCategories(pool);
    response.status(200).json({ data: { categories } });
    }
  ));

  router.get('/products', asyncHandler(
    /** อ่านสินค้าตาม query string และตอบข้อมูลรวม pagination */
    async (request, response) => {
    const result = await listProducts(pool, request.query);
    response.status(200).json({ data: result });
    }
  ));

  router.get('/products/:productId', asyncHandler(
    /** โหลดสินค้าเดี่ยวตาม productId และตอบข้อมูลสินค้า */
    async (request, response) => {
    const product = await getProduct(pool, request.params.productId);
    response.status(200).json({ data: { product } });
    }
  ));

  return router;
}

module.exports = { createCatalogRouter };
