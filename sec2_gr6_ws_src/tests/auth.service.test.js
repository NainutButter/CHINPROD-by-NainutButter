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

test('registration validation accepts the existing signup form contract', () => {
  assert.deepEqual(validateRegistrationInput(validRegistration), validRegistration);
});

test('registration validation rejects invalid username and non-ASCII email', () => {
  assert.throws(
    () => validateRegistrationInput({ ...validRegistration, username: 'abc' }),
    (error) => error instanceof AppError && error.status === 400
  );
  assert.throws(
    () => validateRegistrationInput({ ...validRegistration, email: 'ada@exämple.com' }),
    (error) => error instanceof AppError && error.status === 400
  );
});

test('registration validation rejects invalid Thai mobile and bcrypt-overlong passwords', () => {
  assert.throws(
    () => validateRegistrationInput({ ...validRegistration, phone: '12345' }),
    (error) => error instanceof AppError && error.status === 400
  );
  assert.throws(
    () => validateRegistrationInput({ ...validRegistration, password: `Aa1${'x'.repeat(70)}` }),
    (error) => error instanceof AppError && error.status === 400
  );
});

test('registration inserts prepared values and returns only public member fields', async () => {
  const calls = [];
  const pool = {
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
  const insertCall = calls.find((call) => call.sql.includes('INSERT INTO Member_Account'));
  assert.equal((insertCall.sql.match(/\?/g) || []).length, insertCall.values.length);
  assert.equal(insertCall.values[0], validRegistration.email);
  assert.equal(insertCall.values[6], 9);
  assert.equal(await bcrypt.compare(validRegistration.password, insertCall.values[4]), true);
});

test('login reads a bcrypt hash and returns no credential data', async () => {
  const passwordHash = await bcrypt.hash(validRegistration.password, 4);
  let queryValues;
  const pool = {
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
