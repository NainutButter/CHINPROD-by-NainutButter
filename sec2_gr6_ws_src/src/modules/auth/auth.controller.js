const { asyncHandler } = require('../../middleware/async-handler');
const { requireMember } = require('../../middleware/require-member');
const { authenticateMember, registerMember } = require('./auth.service');

function createAuthController({ pool, config }) {
  return {
    register: asyncHandler(async (request, response) => {
      const member = await registerMember(
        pool,
        request.body || {},
        config.auth.defaultAdminAccountId
      );
      response.status(201).json({ data: { member } });
    }),

    login: asyncHandler(async (request, response) => {
      const member = await authenticateMember(
        pool,
        request.body && request.body.email,
        request.body && request.body.password
      );
      await regenerateSession(request);
      request.session.memberId = member.id;
      request.session.role = 'member';
      await saveSession(request);
      response.status(200).json({ data: { member } });
    }),

    logout: asyncHandler(async (request, response) => {
      if (request.session) {
        await destroySession(request);
      }
      response.clearCookie(config.session.cookieName, {
        httpOnly: true,
        sameSite: 'lax',
        secure: config.environment === 'production',
        path: '/'
      });
      response.status(204).end();
    }),

    me: [
      requireMember(pool),
      (request, response) => {
        response.status(200).json({ data: { member: request.member } });
      }
    ]
  };
}

function regenerateSession(request) {
  return new Promise((resolve, reject) => {
    request.session.regenerate((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

function saveSession(request) {
  return new Promise((resolve, reject) => {
    request.session.save((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

function destroySession(request) {
  return new Promise((resolve, reject) => {
    request.session.destroy((error) => {
      if (error) {
        reject(error);
        return;
      }
      resolve();
    });
  });
}

module.exports = { createAuthController };
