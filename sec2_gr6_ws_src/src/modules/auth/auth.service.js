const bcrypt = require('bcryptjs');
const { AppError } = require('../../errors/app-error');
const { toPublicMember } = require('./auth.mapper');

const BCRYPT_MAX_BYTES = 72;

function validateRegistrationInput(input) {
  const username = requiredText(input.username, 'username', 50);
  const firstname = requiredText(input.firstname, 'first name', 50);
  const lastname = requiredText(input.lastname, 'last name', 50);
  const email = requiredText(input.email, 'email', 100).toLowerCase();
  const phone = requiredText(input.phone, 'phone', 15);
  const password = typeof input.password === 'string' ? input.password : '';

  if (!/^[A-Za-z0-9_.]{4,50}$/.test(username)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Username must be 4-50 characters using letters, numbers, _ or .');
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !/^[\x00-\x7F]+$/.test(email)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a valid email address.');
  }
  const normalizedPhone = phone.replace(/[-\s]/g, '');
  if (!/^0[689]\d{8}$/.test(normalizedPhone)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a valid Thai mobile number.');
  }
  validatePassword(password);

  return { username, firstname, lastname, email, phone, password };
}

function requiredText(value, field, maxLength) {
  if (typeof value !== 'string' || value.trim() === '') {
    throw new AppError(400, 'VALIDATION_ERROR', `Please enter your ${field}.`);
  }
  const trimmed = value.trim();
  if (trimmed.length > maxLength) {
    throw new AppError(400, 'VALIDATION_ERROR', `${field} must not exceed ${maxLength} characters.`);
  }
  return trimmed;
}

function validatePassword(password) {
  if (password.length < 8) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Password must be at least 8 characters.');
  }
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Password must include uppercase and lowercase letters and a number.');
  }
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Password must not exceed 72 UTF-8 bytes.');
  }
}

async function registerMember(pool, input, defaultAdminAccountId) {
  const registration = validateRegistrationInput(input);
  const [existingMembers] = await pool.execute(
    `SELECT Member_Account_ID
       FROM Member_Account
      WHERE Email = ? OR Username = ?
      LIMIT 1`,
    [registration.email, registration.username]
  );
  if (existingMembers.length > 0) {
    throw new AppError(409, 'ACCOUNT_EXISTS', 'An account with this email or username already exists.');
  }

  const [admins] = await pool.execute(
    `SELECT Admin_Account_ID
       FROM Admin_Account
      WHERE Admin_Account_ID = ?
        AND Status = 1
      LIMIT 1`,
    [defaultAdminAccountId]
  );
  if (admins.length !== 1) {
    throw new AppError(503, 'REGISTRATION_UNAVAILABLE', 'Member registration is currently unavailable.');
  }

  const passwordHash = await bcrypt.hash(registration.password, 12);
  try {
    const [result] = await pool.execute(
      `INSERT INTO Member_Account
        (Email, Created_Date, Status, Username, Firstname, LastName, Password, Phone, Admin_Account_ID)
       VALUES (?, CURRENT_TIMESTAMP, 1, ?, ?, ?, ?, ?, ?)`,
      [
        registration.email,
        registration.username,
        registration.firstname,
        registration.lastname,
        passwordHash,
        registration.phone,
        defaultAdminAccountId
      ]
    );
    return {
      id: result.insertId,
      username: registration.username,
      firstname: registration.firstname,
      lastname: registration.lastname,
      email: registration.email,
      phone: registration.phone
    };
  } catch (error) {
    if (error.code === 'ER_DUP_ENTRY') {
      throw new AppError(409, 'ACCOUNT_EXISTS', 'An account with this email or username already exists.');
    }
    throw error;
  }
}

async function authenticateMember(pool, email, password) {
  if (typeof email !== 'string' || email.trim() === '' || typeof password !== 'string' || password === '') {
    throw new AppError(400, 'VALIDATION_ERROR', 'Email and password are required.');
  }

  const normalizedEmail = email.trim().toLowerCase();
  if (normalizedEmail.length > 100 || !/^[\x00-\x7F]+$/.test(normalizedEmail)) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Please enter a valid email address.');
  }
  if (Buffer.byteLength(password, 'utf8') > BCRYPT_MAX_BYTES) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }

  const [rows] = await pool.execute(
    `SELECT Member_Account_ID, Username, Firstname, LastName, Email, Phone, Password
       FROM Member_Account
      WHERE Email = ?
        AND Status = 1
      LIMIT 1`,
    [normalizedEmail]
  );
  if (rows.length !== 1) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }

  const storedHash = Buffer.isBuffer(rows[0].Password)
    ? rows[0].Password.toString('utf8')
    : rows[0].Password;
  const matches = typeof storedHash === 'string'
    && await bcrypt.compare(password, storedHash);
  if (!matches) {
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Email or password is incorrect.');
  }

  return toPublicMember(rows[0]);
}

module.exports = {
  authenticateMember,
  registerMember,
  validatePassword,
  validateRegistrationInput
};
