const { AppError } = require('../errors/app-error');
const { asyncHandler } = require('./async-handler');

function requireAdmin(pool) {
  return asyncHandler(async (request, response, next) => {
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
      request.session.destroy((error) => {
        if (error) {
          next(error);
          return;
        }
        next(new AppError(401, 'AUTH_REQUIRED', 'Please sign in as an administrator.'));
      });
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
  });
}

module.exports = { requireAdmin };
