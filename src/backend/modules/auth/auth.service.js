const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../../db/connection');
const { generateOtpCode } = require('../../utils/codeGen');

async function registerMerchant({ email, password, name }) {
  const existing = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (existing) throw new Error('EMAIL_EXISTS');

  const hash = await bcrypt.hash(password, 10);

  const insertUser = db.prepare(
    'INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)'
  );
  const resultUser = insertUser.run(email, hash, 'merchant');

  const userId = resultUser.lastInsertRowid;

  db.prepare('INSERT INTO merchants (user_id, name) VALUES (?, ?)').run(
    userId,
    name
  );

  const token = jwt.sign(
    { id: userId, email, role: 'merchant' },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  return { token, role: 'merchant' };
}

async function login({ email, password }) {
  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
  if (!user || !user.password_hash) throw new Error('INVALID_CREDENTIALS');

  const ok = await bcrypt.compare(password, user.password_hash);
  if (!ok) throw new Error('INVALID_CREDENTIALS');

  const token = jwt.sign(
    { id: user.id, email: user.email, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  return { token, role: user.role };
}

// Customer OTP login helpers (CV-8)
function createLoginOtp(phone) {
  const code = generateOtpCode(6);
  const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString();

  db.prepare(
    'INSERT INTO otps (phone, code, purpose, expires_at) VALUES (?, ?, ?, ?)'
  ).run(phone, code, 'login', expiresAt);

  return code; // for demo
}

function verifyLoginOtp({ phone, code }) {
  const otp = db
    .prepare(
      `SELECT * FROM otps
       WHERE phone = ? AND code = ? AND purpose = ? AND used = 0
       ORDER BY id DESC LIMIT 1`
    )
    .get(phone, code, 'login');

  if (!otp) throw new Error('INVALID_OTP');
  if (new Date(otp.expires_at) < new Date()) throw new Error('OTP_EXPIRED');

  db.prepare('UPDATE otps SET used = 1 WHERE id = ?').run(otp.id);

  let user = db.prepare('SELECT * FROM users WHERE phone = ?').get(phone);

  if (!user) {
    const resUser = db
      .prepare('INSERT INTO users (phone, role) VALUES (?, ?)')
      .run(phone, 'customer');
    const userId = resUser.lastInsertRowid;

    db.prepare('INSERT INTO customers (user_id, phone) VALUES (?, ?)').run(
      userId,
      phone
    );

    user = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  }

  const token = jwt.sign(
    { id: user.id, phone, role: user.role },
    process.env.JWT_SECRET,
    { expiresIn: '7d' }
  );

  return { token, role: user.role };
}

module.exports = {
  registerMerchant,
  login,
  createLoginOtp,
  verifyLoginOtp
};
