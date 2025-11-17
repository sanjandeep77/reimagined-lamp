process.env.JWT_SECRET = 'test-secret-key';

const request = require('../../../src/backend/node_modules/supertest');
const app = require('../../../src/backend/app');
const db = require('../../../src/backend/db/connection');

describe('Auth Controller Tests', () => {
  beforeAll(() => {
    db.prepare('DELETE FROM notifications').run();
    db.prepare('DELETE FROM redemptions').run();
    db.prepare('DELETE FROM customer_coupons').run();
    db.prepare('DELETE FROM coupons').run();
    db.prepare('DELETE FROM campaigns').run();
    db.prepare('DELETE FROM merchants').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM users').run();
    db.prepare('DELETE FROM otps').run();
  });

  describe('POST /api/auth/register-merchant', () => {
    test('should reject invalid email format', async () => {
      const res = await request(app)
        .post('/api/auth/register-merchant')
        .send({
          name: 'Test Merchant',
          email: 'invalid-email',
          password: 'password123'
        });
      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBeDefined();
    });

    test('should reject duplicate email', async () => {
      await request(app)
        .post('/api/auth/register-merchant')
        .send({
          name: 'First Merchant',
          email: 'duplicate@test.com',
          password: 'password123'
        });

      const res = await request(app)
        .post('/api/auth/register-merchant')
        .send({
          name: 'Second Merchant',
          email: 'duplicate@test.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Email already registered');
    });

    test('should successfully register merchant', async () => {
      const res = await request(app)
        .post('/api/auth/register-merchant')
        .send({
          name: 'Valid Merchant',
          email: 'valid@test.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.role).toBe('merchant');
    });
  });

  describe('POST /api/auth/login', () => {
    test('should reject invalid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'valid@test.com',
          password: 'wrongpassword'
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Invalid credentials');
    });

    test('should reject missing fields', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'valid@test.com'
        });

      expect(res.statusCode).toBe(400);
    });

    test('should successfully login with valid credentials', async () => {
      const res = await request(app)
        .post('/api/auth/login')
        .send({
          email: 'valid@test.com',
          password: 'password123'
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.role).toBe('merchant');
    });
  });

  describe('Customer OTP Flow', () => {
    test('should generate OTP for customer', async () => {
      const res = await request(app)
        .post('/api/auth/customer-otp/request')
        .send({ phone: '9999999999' });

      expect(res.statusCode).toBe(200);
      expect(res.body.otp).toBeDefined();
      expect(res.body.message).toBe('OTP generated');
    });

    test('should reject invalid OTP', async () => {
      const res = await request(app)
        .post('/api/auth/customer-otp/verify')
        .send({ phone: '9999999999', code: '000000' });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Invalid OTP');
    });

    test('should verify valid OTP and create customer', async () => {
      const otpRes = await request(app)
        .post('/api/auth/customer-otp/request')
        .send({ phone: '7777777777' });

      const otp = otpRes.body.otp;

      const res = await request(app)
        .post('/api/auth/customer-otp/verify')
        .send({ phone: '7777777777', code: otp });

      expect(res.statusCode).toBe(200);
      expect(res.body.token).toBeDefined();
      expect(res.body.role).toBe('customer');
    });

    test('should reject expired OTP', async () => {
      const phone = '6666666666';
      const code = '123456';
      const expiredTime = new Date(Date.now() - 10 * 60 * 1000).toISOString();

      db.prepare(
        'INSERT INTO otps (phone, code, purpose, expires_at) VALUES (?, ?, ?, ?)'
      ).run(phone, code, 'login', expiredTime);

      const res = await request(app)
        .post('/api/auth/customer-otp/verify')
        .send({ phone, code });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('OTP expired');
    });

    test('should reject missing phone in OTP request', async () => {
      const res = await request(app)
        .post('/api/auth/customer-otp/request')
        .send({});

      expect(res.statusCode).toBe(400);
    });

    test('should reject missing code in OTP verify', async () => {
      const res = await request(app)
        .post('/api/auth/customer-otp/verify')
        .send({ phone: '1234567890' });

      expect(res.statusCode).toBe(400);
    });
  });
});
