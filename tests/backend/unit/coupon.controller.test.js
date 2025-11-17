process.env.JWT_SECRET = 'test-secret-key';

const request = require('../../../src/backend/node_modules/supertest');
const app = require('../../../src/backend/app');
const db = require('../../../src/backend/db/connection');

describe('Coupon Controller Tests', () => {
  let couponCode;

  beforeAll(() => {
    db.prepare('DELETE FROM redemptions').run();
    db.prepare('DELETE FROM customer_coupons').run();
    db.prepare('DELETE FROM coupons').run();
    db.prepare('DELETE FROM campaigns').run();
    db.prepare('DELETE FROM merchants').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM users').run();

    const u = db
      .prepare('INSERT INTO users (email, role) VALUES (?, ?)')
      .run('coupon_controller@test.com', 'merchant');
    const merchantId = db
      .prepare('INSERT INTO merchants (user_id, name) VALUES (?, ?)')
      .run(u.lastInsertRowid, 'Coupon Controller Test')
      .lastInsertRowid;

    const now = new Date();
    const start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const end = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const c = db
      .prepare(
        `INSERT INTO campaigns (merchant_id, name, description, discount_type, discount_value, start_date, end_date)
         VALUES (?, 'Test Campaign', '', 'flat', 10, ?, ?)`
      )
      .run(merchantId, start.toISOString(), end.toISOString());

    couponCode = 'VALIDCODE1';
    db.prepare(
      `INSERT INTO coupons (campaign_id, code, expiry_date, max_redemptions)
       VALUES (?, ?, ?, 1)`
    ).run(c.lastInsertRowid, couponCode, end.toISOString());

    // Create an expired coupon
    const expiredDate = new Date(now.getTime() - 48 * 60 * 60 * 1000);
    db.prepare(
      `INSERT INTO coupons (campaign_id, code, expiry_date, max_redemptions)
       VALUES (?, ?, ?, 1)`
    ).run(c.lastInsertRowid, 'EXPIREDCODE', expiredDate.toISOString());
  });

  describe('POST /api/coupons/validate', () => {
    test('should reject missing code', async () => {
      const res = await request(app)
        .post('/api/coupons/validate')
        .send({});

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBeDefined();
    });

    test('should validate active coupon', async () => {
      const res = await request(app)
        .post('/api/coupons/validate')
        .send({ code: couponCode });

      expect(res.statusCode).toBe(200);
      expect(res.body.valid).toBe(true);
    });

    test('should return not found for non-existent coupon', async () => {
      const res = await request(app)
        .post('/api/coupons/validate')
        .send({ code: 'NOTFOUNDCODE' });

      expect(res.statusCode).toBe(404);
      expect(res.body.valid).toBe(false);
      expect(res.body.reason).toBe('not_found');
    });

    test('should return expired for expired coupon', async () => {
      const res = await request(app)
        .post('/api/coupons/validate')
        .send({ code: 'EXPIREDCODE' });

      expect(res.statusCode).toBe(200);
      expect(res.body.valid).toBe(false);
      expect(res.body.reason).toBe('expired');
    });
  });
});
