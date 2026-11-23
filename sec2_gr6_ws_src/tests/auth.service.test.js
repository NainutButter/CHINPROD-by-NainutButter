const assert = require('node:assert/strict');
const test = require('node:test');
const bcrypt = require('bcryptjs');
const { AppError } = require('../src/errors/app-error');
const {
  authenticateMember,
  registerMember,
  validateRegistrationInput
} = require('../src/modules/auth/auth.service');

const validRegistration = {
  username: 'chinprod.member',
  firstname: 'Ada',
  lastname: 'Lovelace',
  email: 'ada@example.com',
  phone: '081-234-5678',
  password: 'StrongPass1'
};

test('registration validation accepts the existing signup form contract',
  /** ยืนยันว่าข้อมูลจากฟอร์มสมัครสมาชิกที่ถูกต้องผ่าน validation โดยไม่เปลี่ยนค่า */
  () => {
  assert.deepEqual(validateRegistrationInput(validRegistration), validRegistration);
});

test('registration validation rejects invalid username and non-ASCII email',
  /** ยืนยันว่า username สั้นเกินไปและอีเมลที่ไม่ใช่ ASCII ถูกปฏิเสธด้วย HTTP 400 */
  () => {
  assert.throws(
    /** เรียก validation ด้วย username ที่สั้นกว่าข้อกำหนด */
    () => validateRegistrationInput({ ...validRegistration, username: 'abc' }),
    /** ตรวจว่า exception เป็น AppError สถานะ 400 */
    (error) => error instanceof AppError && error.status === 400
  );
  assert.throws(
    /** เรียก validation ด้วยอีเมลที่มีอักขระนอก ASCII */
    () => validateRegistrationInput({ ...validRegistration, email: 'ada@exämple.com' }),
    /** ตรวจชนิดและสถานะของข้อผิดพลาดที่คาดว่าจะเกิด */
    (error) => error instanceof AppError && error.status === 400
  );
});

test('registration validation rejects invalid Thai mobile and bcrypt-overlong passwords',
  /** ตรวจการปฏิเสธเบอร์โทรไม่ถูกแบบและรหัสผ่านที่เกินขีดจำกัด byte ของ bcrypt */
  () => {
  assert.throws(
    /** ส่งเบอร์โทรที่ไม่ตรงรูปแบบมือถือไทยให้ validation ตรวจ */
    () => validateRegistrationInput({ ...validRegistration, phone: '12345' }),
    /** ตรวจผลว่าถูกปฏิเสธด้วย AppError สถานะ 400 */
    (error) => error instanceof AppError && error.status === 400
  );
  assert.throws(
    /** ทดสอบรหัสผ่านที่ยาวเกิน 72 UTF-8 bytes แม้มีตัวอักษรตามเงื่อนไข */
    () => validateRegistrationInput({ ...validRegistration, password: `Aa1${'x'.repeat(70)}` }),
    /** ตรวจผล validation สำหรับรหัสผ่านยาวเกินขีดจำกัด */
    (error) => error instanceof AppError && error.status === 400
  );
});

test('registration inserts prepared values and returns only public member fields',
  /**
   * จำลองฐานข้อมูลแล้วตรวจการ insert แบบ prepared statement และข้อมูลที่ส่งกลับหลังสมัคร
   * ไม่มีพารามิเตอร์; สร้าง fake pool, เรียก registerMember และตรวจ hash/ค่าที่ผูกกับ query
   */
  async () => {
  const calls = [];
  const pool = {
    /** เก็บ SQL/values และจำลองผล query ที่ใช้ตรวจซ้ำ, ตรวจ owner และเพิ่มสมาชิก */
    async execute(sql, values) {
      calls.push({ sql, values });
      if (sql.includes('FROM Member_Account')) {
        return [[], []];
      }
      if (sql.includes('FROM Admin_Account')) {
        return [[{ Admin_Account_ID: 9 }], []];
      }
      if (sql.includes('INSERT INTO Member_Account')) {
        return [{ insertId: 23 }, []];
      }
      throw new Error('Unexpected query');
    }
  };

  const member = await registerMember(pool, validRegistration, 9);
  assert.deepEqual(member, {
    id: 23,
    username: validRegistration.username,
    firstname: validRegistration.firstname,
    lastname: validRegistration.lastname,
    email: validRegistration.email,
    phone: validRegistration.phone
  });
  const insertCall = calls.find(
    /** หา call ที่เป็น INSERT สมาชิกเพื่อตรวจจำนวน placeholders และค่าที่ bind */
    (call) => call.sql.includes('INSERT INTO Member_Account')
  );
  assert.equal((insertCall.sql.match(/\?/g) || []).length, insertCall.values.length);
  assert.equal(insertCall.values[0], validRegistration.email);
  assert.equal(insertCall.values[6], 9);
  assert.equal(await bcrypt.compare(validRegistration.password, insertCall.values[4]), true);
});

test('login reads a bcrypt hash and returns no credential data',
  /**
   * ตรวจว่าการเข้าสู่ระบบอ่าน bcrypt hash จาก buffer และคืนเฉพาะข้อมูลสาธารณะ
   * ไม่มีพารามิเตอร์; ใช้ fake pool บันทึกค่าค้นหาและตรวจ response ของ authenticateMember
   */
  async () => {
  const passwordHash = await bcrypt.hash(validRegistration.password, 4);
  let queryValues;
  const pool = {
    /** ตรวจ SQL ที่ส่งมา เก็บค่าค้นหา และคืนแถวสมาชิกพร้อม hash ที่ทดสอบ */
    async execute(sql, values) {
      assert.match(sql, /WHERE Email = \?/);
      queryValues = values;
      return [[{
        Member_Account_ID: 23,
        Username: validRegistration.username,
        Firstname: validRegistration.firstname,
        LastName: validRegistration.lastname,
        Email: validRegistration.email,
        Phone: validRegistration.phone,
        Password: Buffer.from(passwordHash)
      }], []];
    }
  };

  const member = await authenticateMember(pool, validRegistration.email, validRegistration.password);
  assert.deepEqual(queryValues, [validRegistration.email]);
  assert.deepEqual(member, {
    id: 23,
    username: validRegistration.username,
    firstname: validRegistration.firstname,
    lastname: validRegistration.lastname,
    email: validRegistration.email,
    phone: validRegistration.phone
  });
  assert.equal(Object.hasOwn(member, 'Password'), false);
});
