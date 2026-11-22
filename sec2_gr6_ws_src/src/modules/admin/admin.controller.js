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

function createAdminRouter({ pool, config }) {
  const express = require('express');
  const router = express.Router();

  router.post('/login', asyncHandler(async (request, response) => {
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
  }));

  router.post('/logout', asyncHandler(async (request, response) => {
    if (request.session) await destroySession(request);
    response.clearCookie(config.session.cookieName, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.environment === 'production',
      path: '/'
    });
    response.status(204).end();
  }));

  router.get('/me', requireAdmin(pool), (request, response) => {
    response.status(200).json({ data: { admin: request.admin } });
  });

  router.use(requireAdmin(pool));

  router.get('/products', asyncHandler(async (request, response) => {
    response.status(200).json({ data: await listAdminProducts(pool, request.query) });
  }));
  router.post('/products', asyncHandler(async (request, response) => {
    const id = await createProduct(pool, request.admin, request.body || {});
    response.status(201).json({ data: { id } });
  }));
  router.patch('/products/:id', asyncHandler(async (request, response) => {
    await updateProduct(pool, request.admin, request.params.id, request.body || {});
    response.status(200).json({ data: { updated: true } });
  }));
  router.delete('/products/:id', asyncHandler(async (request, response) => {
    await deleteProduct(pool, request.admin, request.params.id);
    response.status(204).end();
  }));

  router.get('/members', asyncHandler(async (request, response) => {
    const members = await listMembers(pool, request.query);
    response.status(200).json({ data: { members } });
  }));
  router.patch('/members/:id', asyncHandler(async (request, response) => {
    await updateMember(pool, request.admin, request.params.id, request.body || {});
    response.status(200).json({ data: { updated: true } });
  }));
  router.delete('/members/:id', asyncHandler(async (request, response) => {
    await deactivateMember(pool, request.admin, request.params.id);
    response.status(204).end();
  }));

  router.get('/admins', asyncHandler(async (request, response) => {
    const admins = await listAdmins(pool, request.query);
    response.status(200).json({ data: { admins } });
  }));
  router.post('/admins', asyncHandler(async (request, response) => {
    const id = await createAdmin(pool, request.admin, request.body || {});
    response.status(201).json({ data: { id } });
  }));
  router.patch('/admins/:id', asyncHandler(async (request, response) => {
    await updateAdmin(pool, request.admin, request.params.id, request.body || {});
    response.status(200).json({ data: { updated: true } });
  }));
  router.delete('/admins/:id', asyncHandler(async (request, response) => {
    await deactivateAdmin(pool, request.admin, request.params.id);
    response.status(204).end();
  }));

  return router;
}

function regenerateSession(request) {
  return new Promise((resolve, reject) => {
    request.session.regenerate((error) => error ? reject(error) : resolve());
  });
}

function saveSession(request) {
  return new Promise((resolve, reject) => {
    request.session.save((error) => error ? reject(error) : resolve());
  });
}

function destroySession(request) {
  return new Promise((resolve, reject) => {
    request.session.destroy((error) => error ? reject(error) : resolve());
  });
}

module.exports = { createAdminRouter };
