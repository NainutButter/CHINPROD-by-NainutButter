const express = require('express');
const session = require('express-session');
const path = require('path');
const { createAuthRouter } = require('./modules/auth/auth.routes');
const { createCatalogRouter } = require('./modules/catalog/catalog.routes');
const { createAdminRouter } = require('./modules/admin/admin.controller');
const { createOrdersRouter } = require('./modules/orders/orders.routes');
const { AppError } = require('./errors/app-error');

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

  app.get('/api/health', async (request, response, next) => {
    try {
      await pool.query('SELECT 1');
      response.status(200).json({ data: { status: 'ok', database: 'connected' } });
    } catch (error) {
      next(error);
    }
  });

  app.use('/api/auth', createAuthRouter({ pool, config }));
  app.use('/api', createCatalogRouter({ pool }));
  app.use('/api/admin', createAdminRouter({ pool, config }));
  app.use('/api/orders', createOrdersRouter({ pool }));
  app.use(express.static(publicDirectory));
  app.get('/', (request, response) => {
    response.redirect(302, '/chinprod_page/home.html');
  });
  app.get('/admin', (request, response) => {
    response.redirect(302, '/ChinProd-Admin/login-admin.html');
  });

  app.use('/api', (request, response, next) => {
    next(new AppError(404, 'NOT_FOUND', 'API endpoint not found.'));
  });
  app.use((request, response, next) => {
    next(new AppError(404, 'NOT_FOUND', 'Page not found.'));
  });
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
