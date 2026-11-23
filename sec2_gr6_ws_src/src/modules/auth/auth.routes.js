const express = require('express');
const { createAuthController } = require('./auth.controller');

/**
 * สร้าง router และผูกเส้นทาง Auth เข้ากับ controller
 * รับ dependencies ที่ controller ต้องใช้; คืน Express Router สำหรับ mount ใต้ /api/auth
 */
function createAuthRouter(dependencies) {
  const router = express.Router();
  const controller = createAuthController(dependencies);

  router.post('/register', controller.register);
  router.post('/login', controller.login);
  router.post('/logout', controller.logout);
  router.get('/me', controller.me);

  return router;
}

module.exports = { createAuthRouter };
