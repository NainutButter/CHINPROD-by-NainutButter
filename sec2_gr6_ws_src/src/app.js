const express = require('express');
const session = require('express-session');
const path = require('path');
const { createAuthRouter } = require('./modules/auth/auth.routes');
const { createCatalogRouter } = require('./modules/catalog/catalog.routes');
const { createAdminRouter } = require('./modules/admin/admin.controller');
const { createOrdersRouter } = require('./modules/orders/orders.routes');
const { AppError } = require('./errors/app-error');

/**
 * สร้างและกำหนดค่า Express app พร้อม middleware, API routers และ static frontend
 * รับ pool, sessionStore และ config; คืน Express application ที่พร้อมนำไป listen
 * ลงทะเบียน route สำหรับ health check, หน้าเว็บ, API และ error handling
 */
function createApp({ pool, sessionStore, config }) {
  const app = express();
  const publicDirectory = path.resolve(__dirname, '..', '..', 'sec2_gr6_fe_src');

  app.disable('x-powered-by');
  app.use(express.json({ limit: '12mb' }));
  app.use(session({
    name: config.session.cookieName,
    secret: config.session.secret,
    store: sessionStore,
    resave: false,
    saveUninitialized: false,
    rolling: true,
    cookie: {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.session.secureCookie === undefined
        ? config.environment === 'production'
        : config.session.secureCookie,
      maxAge: config.session.maxAgeMs,
      path: '/'
    }
  }));

  app.get('/api/health',
    /**
     * ตรวจการเชื่อมต่อฐานข้อมูลและตอบสถานะ health ของ API
     * รับ request, response, next; ตอบสถานะ connected หรือส่ง error ให้ Express
     * query ฐานข้อมูลด้วย SELECT 1
     */
    async (request, response, next) => {
    try {
      await pool.query('SELECT 1');
      response.status(200).json({ data: { status: 'ok', database: 'connected' } });
    } catch (error) {
      next(error);
    }
    }
  );

  app.use('/api/auth', createAuthRouter({ pool, config }));
  app.use('/api', createCatalogRouter({ pool }));
  app.use('/api/admin', createAdminRouter({ pool, config }));
  app.use('/api/orders', createOrdersRouter({ pool }));
  app.use(express.static(publicDirectory));
  app.get('/',
    /** รับ request/response แล้ว redirect root ไปยังหน้าแรกของ frontend ด้วย HTTP 302 */
    (request, response) => {
      response.redirect(302, '/chinprod_page/home.html');
    }
  );
  app.get('/admin',
    /** รับ request/response แล้ว redirect ไปหน้าเข้าสู่ระบบผู้ดูแลด้วย HTTP 302 */
    (request, response) => {
      response.redirect(302, '/ChinProd-Admin/login-admin.html');
    }
  );

  app.use('/api',
    /** ส่ง AppError 404 ให้ Express เมื่อ API path ไม่ตรงกับ route ที่ลงทะเบียน */
    (request, response, next) => {
      next(new AppError(404, 'NOT_FOUND', 'API endpoint not found.'));
    }
  );
  app.use(
    /** ส่ง AppError 404 ให้ Express เมื่อไม่พบหน้าเว็บหรือไฟล์ static */
    (request, response, next) => {
      next(new AppError(404, 'NOT_FOUND', 'Page not found.'));
    }
  );
  /**
   * แปลงข้อผิดพลาดของ Express เป็น JSON response ตามสัญญา API
   * รับ error, request, response และ next; ส่งสถานะ/รหัสข้อผิดพลาดกลับ client
   * บันทึกข้อผิดพลาด 5xx และส่งต่อหาก response เริ่มส่ง header แล้ว
   */
  app.use((error, request, response, next) => {
    const status = Number.isInteger(error.status) ? error.status : 500;
    if (status >= 500) {
      console.error('Request failed:', error);
    }
    if (response.headersSent) {
      next(error);
      return;
    }
    response.status(status).json({
      error: {
        code: error.code || 'INTERNAL_ERROR',
        message: status >= 500 ? 'An unexpected server error occurred.' : error.message
      }
    });
  });

  return app;
}

module.exports = { createApp };
