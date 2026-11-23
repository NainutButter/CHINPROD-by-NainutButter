require('dotenv').config();

const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const mysql = require('mysql2/promise');
const { loadConfig } = require('../src/config');

/**
 * ทดสอบเส้นทางสมัครสมาชิก/เข้าสู่ระบบ/session/logout กับ backend และ MySQL local
 * ไม่รับพารามิเตอร์; คืน Promise เมื่อ assertions ผ่าน
 * ส่ง HTTP requests สร้างข้อมูลทดสอบ และลบสมาชิกที่สร้างพร้อมปิด pool ใน finally
 */
async function smokeTest() {
  const config = loadConfig(process.env);
  if (config.environment !== 'development' || config.database.database !== 'chinprod_dev') {
    throw new Error('Refusing to run the smoke test outside the isolated chinprod_dev database.');
  }

  const baseUrl = `http://127.0.0.1:${config.port}`;
  const suffix = crypto.randomBytes(6).toString('hex');
  const registration = {
    username: `smoke${suffix}`,
    firstname: 'Local',
    lastname: 'SmokeTest',
    email: `smoke${suffix}@example.com`,
    phone: '0812345678',
    password: 'LocalSmokeTest2026!'
  };
  const pool = mysql.createPool({
    ...config.database,
    timezone: 'Z',
    connectionLimit: 2
  });
  let created = false;
  let cookiePair;

  try {
    const homeResponse = await fetch(`${baseUrl}/chinprod_page/home.html`);
    assert.equal(homeResponse.status, 200, 'Home page should be served by Express.');

    const healthResponse = await fetch(`${baseUrl}/api/health`);
    assert.equal(healthResponse.status, 200, 'MySQL health endpoint should be available.');
    assert.equal((await healthResponse.json()).data.database, 'connected');

    const registrationResponse = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(registration)
    });
    assert.equal(registrationResponse.status, 201, 'Member registration should succeed.');
    created = true;
    const registrationBody = await registrationResponse.json();
    assert.equal(registrationBody.data.member.email, registration.email);
    assert.equal(Object.hasOwn(registrationBody.data.member, 'password'), false);

    const duplicateResponse = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(registration)
    });
    assert.equal(duplicateResponse.status, 409, 'Duplicate registration should be rejected.');

    const invalidLoginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: registration.email, password: 'IncorrectPassword1' })
    });
    assert.equal(invalidLoginResponse.status, 401, 'Incorrect credentials should be rejected.');

    const loginResponse = await fetch(`${baseUrl}/api/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: registration.email, password: registration.password })
    });
    assert.equal(loginResponse.status, 200, 'Valid credentials should create a session.');
    const setCookie = loginResponse.headers.get('set-cookie');
    assert.match(setCookie || '', /HttpOnly/i, 'Session cookie should be HTTP-only.');
    cookiePair = setCookie.split(';', 1)[0];

    const memberResponse = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: cookiePair }
    });
    assert.equal(memberResponse.status, 200, 'Session should identify the registered member.');
    assert.equal((await memberResponse.json()).data.member.email, registration.email);

    const [rows] = await pool.execute(
      `SELECT Password, Admin_Account_ID
         FROM Member_Account
        WHERE Email = ?
        LIMIT 1`,
      [registration.email]
    );
    assert.equal(rows.length, 1, 'Registered member should be persisted in MySQL.');
    const hash = Buffer.isBuffer(rows[0].Password)
      ? rows[0].Password.toString('utf8')
      : rows[0].Password;
    assert.match(hash, /^\$2[aby]\$\d\d\$/, 'Password should be stored as a bcrypt hash.');
    assert.equal(rows[0].Admin_Account_ID, config.auth.defaultAdminAccountId);

    const logoutResponse = await fetch(`${baseUrl}/api/auth/logout`, {
      method: 'POST',
      headers: { Cookie: cookiePair }
    });
    assert.equal(logoutResponse.status, 204, 'Logout should destroy the session.');

    const afterLogoutResponse = await fetch(`${baseUrl}/api/auth/me`, {
      headers: { Cookie: cookiePair }
    });
    assert.equal(afterLogoutResponse.status, 401, 'Destroyed sessions should not authenticate.');

    console.log('PASS: Express serves frontend; MySQL registration persists; duplicates and bad login are rejected; bcrypt and Admin FK verified; login/session/logout round trip passed.');
  } finally {
    if (created) {
      await pool.execute('DELETE FROM Member_Account WHERE Email = ?', [registration.email]);
    }
    await pool.end();
  }
}

smokeTest().catch(
  /**
   * แสดงผลเมื่อ smoke test ไม่ผ่านและกำหนดสถานะ process เป็นล้มเหลว
   * รับ error จาก smokeTest; พิมพ์รายละเอียดและตั้ง exitCode เป็น 1
   */
  (error) => {
  console.error('Local Auth smoke test failed:', error);
  process.exitCode = 1;
  }
);
