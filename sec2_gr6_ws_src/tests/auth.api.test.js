const assert = require('node:assert/strict');
const test = require('node:test');
const session = require('express-session');
const { createApp } = require('../src/app');

function createFakePool() {
  const members = [];
  let nextId = 1;

  return {
    async query() {
      return [[{ 1: 1 }], []];
    },
    async execute(sql, values) {
      if (sql.includes('FROM Admin_Account')) {
        return [[{ Admin_Account_ID: values[0] }], []];
      }
      if (sql.includes('WHERE Email = ? OR Username = ?')) {
        return [members.filter((member) => (
          member.Email === values[0] || member.Username === values[1]
        )), []];
      }
      if (sql.includes('INSERT INTO Member_Account')) {
        const member = {
          Member_Account_ID: nextId++,
          Email: values[0],
          Status: 1,
          Username: values[1],
          Firstname: values[2],
          LastName: values[3],
          Password: Buffer.from(values[4]),
          Phone: values[5],
          Admin_Account_ID: values[6]
        };
        members.push(member);
        return [{ insertId: member.Member_Account_ID }, []];
      }
      if (sql.includes('AND Status = 1') && sql.includes('Password')) {
        return [members.filter((member) => (
          member.Email === values[0] && member.Status === 1
        )), []];
      }
      if (sql.includes('AND Status = 1')) {
        return [members.filter((member) => (
          member.Member_Account_ID === values[0] && member.Status === 1
        )), []];
      }
      throw new Error(`Unexpected SQL in test: ${sql}`);
    }
  };
}

test('register, login, session lookup, and logout use the shared API contract', async (t) => {
  const app = createApp({
    pool: createFakePool(),
    sessionStore: new session.MemoryStore(),
    config: {
      environment: 'test',
      session: {
        cookieName: 'chinprod.test.sid',
        secret: 'test-session-secret-with-at-least-32-characters',
        maxAgeMs: 60_000
      },
      auth: { defaultAdminAccountId: 7 }
    }
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
  t.after(() => new Promise((resolve, reject) => {
    server.close((error) => error ? reject(error) : resolve());
  }));
  const baseUrl = `http://127.0.0.1:${server.address().port}`;
  const registration = {
    username: 'test.member',
    firstname: 'Test',
    lastname: 'Member',
    email: 'test.member@example.com',
    phone: '081-234-5678',
    password: 'StrongPass1'
  };

  const rootResponse = await fetch(baseUrl, { redirect: 'manual' });
  assert.equal(rootResponse.status, 302);
  assert.equal(rootResponse.headers.get('location'), '/chinprod_page/home.html');
  const homeResponse = await fetch(`${baseUrl}/chinprod_page/home.html`);
  assert.equal(homeResponse.status, 200);
  const healthResponse = await fetch(`${baseUrl}/api/health`);
  assert.equal(healthResponse.status, 200);

  const registrationResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(registration)
  });
  assert.equal(registrationResponse.status, 201);
  const registrationBody = await registrationResponse.json();
  assert.equal(registrationBody.data.member.id, 1);
  assert.equal(Object.hasOwn(registrationBody.data.member, 'password'), false);

  const duplicateResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(registration)
  });
  assert.equal(duplicateResponse.status, 409);

  const invalidLoginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: registration.email,
      password: 'WrongPassword1'
    })
  });
  assert.equal(invalidLoginResponse.status, 401);

  const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      email: registration.email,
      password: registration.password
    })
  });
  assert.equal(loginResponse.status, 200);
  const cookie = loginResponse.headers.get('set-cookie');
  assert.match(cookie, /HttpOnly/i);
  assert.match(cookie, /SameSite=Lax/i);
  const cookiePair = cookie.split(';', 1)[0];

  const memberResponse = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookiePair }
  });
  assert.equal(memberResponse.status, 200);
  assert.equal((await memberResponse.json()).data.member.email, registration.email);

  const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Cookie: cookiePair }
  });
  assert.equal(logoutResponse.status, 204);

  const afterLogoutResponse = await fetch(`${baseUrl}/api/auth/me`, {
    headers: { Cookie: cookiePair }
  });
  assert.equal(afterLogoutResponse.status, 401);
});
