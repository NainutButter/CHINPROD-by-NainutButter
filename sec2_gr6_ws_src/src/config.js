/**
 * อ่าน environment variable ที่จำเป็นและตัดช่องว่างรอบค่า
 * รับ env และชื่อ name; คืน string ที่ผ่านการตรวจหรือโยน Error เมื่อไม่มีค่า
 */
function requiredString(env, name) {
  const value = env[name];
  if (typeof value !== 'string' || value.trim() === '') {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value.trim();
}

/**
 * แปลงค่าเป็นจำนวนเต็มบวกที่ปลอดภัย
 * รับ value และชื่อ name; คืน integer หรือโยน Error เมื่อค่าไม่ใช่จำนวนเต็มบวก
 */
function positiveInteger(value, name) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${name} must be a positive integer.`);
  }
  return parsed;
}

/**
 * ตรวจและแปลงหมายเลขพอร์ตให้อยู่ในช่วง TCP ที่ถูกต้อง
 * รับ value และชื่อ name; คืนพอร์ตจำนวนเต็ม 1–65535 หรือโยน Error
 */
function portNumber(value, name) {
  const parsed = positiveInteger(value, name);
  if (parsed > 65535) {
    throw new Error(`${name} must not exceed 65535.`);
  }
  return parsed;
}

/**
 * โหลดและตรวจการตั้งค่าแอปจาก environment variables
 * รับ env; คืน object ของ environment, database, session และ auth หลังตรวจค่า/ช่วง
 * ไม่มีการเปลี่ยน environment และโยน Error เมื่อค่าตั้งต้นไม่ถูกต้องหรือขาดหาย
 */
function loadConfig(env) {
  const environment = env.NODE_ENV || 'development';
  const sessionSecret = requiredString(env, 'SESSION_SECRET');
  if (sessionSecret.length < 32 || sessionSecret.startsWith('replace-this-')) {
    throw new Error('SESSION_SECRET must be replaced with a random value of at least 32 characters.');
  }

  const cookieSecureValue = env.SESSION_COOKIE_SECURE;
  if (cookieSecureValue !== undefined
      && !['true', 'false'].includes(cookieSecureValue.toLowerCase())) {
    throw new Error('SESSION_COOKIE_SECURE must be true or false.');
  }
  const sessionCookieSecure = cookieSecureValue === undefined
    ? environment === 'production'
    : cookieSecureValue.toLowerCase() === 'true';

  const databasePort = env.DB_PORT === undefined ? 3306 : portNumber(env.DB_PORT, 'DB_PORT');
  const port = env.PORT === undefined ? 3030 : portNumber(env.PORT, 'PORT');
  const defaultAdminAccountId = positiveInteger(
    requiredString(env, 'DEFAULT_ADMIN_ACCOUNT_ID'),
    'DEFAULT_ADMIN_ACCOUNT_ID'
  );
  if (defaultAdminAccountId > 65535) {
    throw new Error('DEFAULT_ADMIN_ACCOUNT_ID must fit in SMALLINT UNSIGNED.');
  }

  return {
    environment,
    port,
    database: {
      host: requiredString(env, 'DB_HOST'),
      port: databasePort,
      user: requiredString(env, 'DB_USER'),
      password: requiredString(env, 'DB_PASSWORD'),
      database: requiredString(env, 'DB_NAME')
    },
    session: {
      secret: sessionSecret,
      secureCookie: sessionCookieSecure,
      cookieName: 'chinprod.sid',
      maxAgeMs: 1000 * 60 * 60 * 24 * 7
    },
    auth: {
      defaultAdminAccountId
    }
  };
}

module.exports = { loadConfig };
