const { AppError } = require('../errors/app-error');
const { asyncHandler } = require('./async-handler');
const { toPublicMember } = require('../modules/auth/auth.mapper');

function requireMember(pool) {
  return asyncHandler(async (request, response, next) => {
    const memberId = request.session && request.session.memberId;
    if (!memberId || request.session.role !== 'member') {
      throw new AppError(401, 'AUTH_REQUIRED', 'Please sign in to continue.');
    }

    const [rows] = await pool.execute(
      `SELECT Member_Account_ID, Username, Firstname, LastName, Email, Phone
         FROM Member_Account
        WHERE Member_Account_ID = ?
          AND Status = 1
        LIMIT 1`,
      [memberId]
    );
    if (rows.length !== 1) {
      request.session.destroy((error) => {
        if (error) {
          next(error);
          return;
        }
        next(new AppError(401, 'AUTH_REQUIRED', 'Please sign in to continue.'));
      });
      return;
    }

    request.member = toPublicMember(rows[0]);
    next();
  });
}

module.exports = { requireMember, toPublicMember };
