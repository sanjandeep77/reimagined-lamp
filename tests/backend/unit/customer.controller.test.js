process.env.JWT_SECRET = 'test-secret-key';

const request = require('../../../src/backend/node_modules/supertest');
const app = require('../../../src/backend/app');
const db = require('../../../src/backend/db/connection');

describe('Customer Controller Tests', () => {
  let customerToken;
  let merchantToken;
  let validCouponCode;

  beforeAll(async () => {
    db.prepare('DELETE FROM notifications').run();
    db.prepare('DELETE FROM redemptions').run();
    db.prepare('DELETE FROM customer_coupons').run();
    db.prepare('DELETE FROM coupons').run();
    db.prepare('DELETE FROM campaigns').run();
    db.prepare('DELETE FROM merchants').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM users').run();
    db.prepare('DELETE FROM otps').run();

    // Create merchant and campaign
    const merchantRes = await request(app)
      .post('/api/auth/register-merchant')
      .send({
        name: 'Controller Test Merchant',
        email: 'controller_merchant@test.com',
        password: 'password123'
      });
    merchantToken = merchantRes.body.token;

    const now = new Date();
    const campaignRes = await request(app)
      .post('/api/merchant/campaigns')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({
        name: 'Controller Campaign',
        description: 'test',
        discount_type: 'flat',
        discount_value: 50,
        start_date: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        end_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
      });

    const couponRes = await request(app)
      .post(`/api/merchant/campaigns/${campaignRes.body.id}/coupons`)
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({
        expiry_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        max_redemptions: 2
      });
    validCouponCode = couponRes.body.code;

    // Create customer
    const otpReq = await request(app)
      .post('/api/auth/customer-otp/request')
      .send({ phone: '4444444444' });

    const otpVerify = await request(app)
      .post('/api/auth/customer-otp/verify')
      .send({ phone: '4444444444', code: otpReq.body.otp });

    customerToken = otpVerify.body.token;
  });

  describe('GET /api/customer/coupons/active', () => {
    test('should browse active coupons without merchantId', async () => {
      const res = await request(app)
        .get('/api/customer/coupons/active')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
    });

    test('should reject invalid merchantId query', async () => {
      const res = await request(app)
        .get('/api/customer/coupons/active?merchantId=invalid')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.statusCode).toBe(400);
    });
  });

  describe('POST /api/customer/wallet/claim', () => {
    test('should reject missing code', async () => {
      const res = await request(app)
        .post('/api/customer/wallet/claim')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({});

      expect(res.statusCode).toBe(400);
    });

    test('should reject invalid coupon code', async () => {
      const res = await request(app)
        .post('/api/customer/wallet/claim')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: 'INVALID123' });

      expect(res.statusCode).toBe(404);
      expect(res.body.message).toBe('Coupon not found');
    });

    test('should successfully claim valid coupon', async () => {
      const res = await request(app)
        .post('/api/customer/wallet/claim')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: validCouponCode });

      expect(res.statusCode).toBe(200);
      expect(res.body.claimed).toBe(true);
    });

    test('should reject already claimed coupon', async () => {
      const res = await request(app)
        .post('/api/customer/wallet/claim')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: validCouponCode });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Coupon already claimed');
    });

    test('should reject expired coupon', async () => {
      // Create expired coupon
      const user = db.prepare('SELECT id FROM users WHERE email = ?').get('controller_merchant@test.com');
      const merchant = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(user.id);
      const campaign = db.prepare('SELECT id FROM campaigns WHERE merchant_id = ? LIMIT 1').get(merchant.id);
      
      const now = new Date();
      const expiredCoupon = db.prepare(
        'INSERT INTO coupons (campaign_id, code, expiry_date, max_redemptions) VALUES (?, ?, ?, ?)'
      ).run(campaign.id, 'EXPIRED999', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(), 1);

      const res = await request(app)
        .post('/api/customer/wallet/claim')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: 'EXPIRED999' });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toContain('Coupon invalid');
    });
  });

  describe('GET /api/customer/wallet', () => {
    test('should return customer wallet', async () => {
      const res = await request(app)
        .get('/api/customer/wallet')
        .set('Authorization', `Bearer ${customerToken}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/customer/redeem', () => {
    test('should reject missing code', async () => {
      const res = await request(app)
        .post('/api/customer/redeem')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({});

      expect(res.statusCode).toBe(400);
    });

    test('should reject invalid method', async () => {
      const res = await request(app)
        .post('/api/customer/redeem')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: validCouponCode, method: 'invalid' });

      expect(res.statusCode).toBe(400);
    });

    test('should successfully redeem coupon', async () => {
      const res = await request(app)
        .post('/api/customer/redeem')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: validCouponCode, method: 'code' });

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test('should reject duplicate redemption', async () => {
      const res = await request(app)
        .post('/api/customer/redeem')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: validCouponCode, method: 'code' });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });

    test('should reject invalid coupon for redemption', async () => {
      const res = await request(app)
        .post('/api/customer/redeem')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: 'NOTEXIST', method: 'code' });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Error Handling for Missing Customer', () => {
    let orphanToken;

    beforeAll(() => {
      const jwt = require('../../../src/backend/node_modules/jsonwebtoken');
      const userResult = db.prepare('INSERT INTO users (email, role) VALUES (?, ?)').run('customer_orphan@test.com', 'customer');
      orphanToken = jwt.sign({ id: userResult.lastInsertRowid, role: 'customer' }, process.env.JWT_SECRET);
    });

    test('should handle customer not found when claiming coupon', async () => {
      const res = await request(app)
        .post('/api/customer/wallet/claim')
        .set('Authorization', `Bearer ${orphanToken}`)
        .send({ code: validCouponCode });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Customer not found');
    });

    test('should handle customer not found when viewing wallet', async () => {
      const res = await request(app)
        .get('/api/customer/wallet')
        .set('Authorization', `Bearer ${orphanToken}`);

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Customer not found');
    });

    test('should handle customer not found when redeeming', async () => {
      const res = await request(app)
        .post('/api/customer/redeem')
        .set('Authorization', `Bearer ${orphanToken}`)
        .send({ code: validCouponCode, method: 'code' });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Customer not found');
    });
  });
});
