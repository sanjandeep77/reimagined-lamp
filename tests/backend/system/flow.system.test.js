process.env.JWT_SECRET = 'test-secret-key';

const request = require('../../../src/backend/node_modules/supertest');
const app = require('../../../src/backend/app');
const db = require('../../../src/backend/db/connection');

describe('End-to-End System Test: create → claim → redeem', () => {
  let merchantToken;
  let customerToken;
  let couponCode;

  beforeAll(async () => {
    db.prepare('DELETE FROM redemptions').run();
    db.prepare('DELETE FROM customer_coupons').run();
    db.prepare('DELETE FROM coupons').run();
    db.prepare('DELETE FROM campaigns').run();
    db.prepare('DELETE FROM merchants').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM users').run();
    db.prepare('DELETE FROM otps').run();

    const reg = await request(app)
      .post('/api/auth/register-merchant')
      .send({
        name: 'System Merchant',
        email: 'system@example.com',
        password: 'password123'
      });
    merchantToken = reg.body.token;

    const now = new Date();
    const start = new Date(now.getTime() - 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);
    const end = new Date(now.getTime() + 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const campaignRes = await request(app)
      .post('/api/merchant/campaigns')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({
        name: 'System Campaign',
        description: 'e2e',
        discount_type: 'flat',
        discount_value: 100,
        start_date: start,
        end_date: end
      });

    const campaignId = campaignRes.body.id;

    const couponRes = await request(app)
      .post(`/api/merchant/campaigns/${campaignId}/coupons`)
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({
        expiry_date: end,
        max_redemptions: 2
      });

    couponCode = couponRes.body.code;

    const phone = '8888888888';
    const otpReq = await request(app)
      .post('/api/auth/customer-otp/request')
      .send({ phone });
    const otp = otpReq.body.otp;

    const otpVerify = await request(app)
      .post('/api/auth/customer-otp/verify')
      .send({ phone, code: otp });

    customerToken = otpVerify.body.token;
  });

  test('customer can claim coupon into wallet', async () => {
    const res = await request(app)
      .post('/api/customer/wallet/claim')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: couponCode });

    expect(res.statusCode).toBe(200);
    expect(res.body.claimed).toBe(true);
  });

  test('wallet lists claimed coupon', async () => {
    const res = await request(app)
      .get('/api/customer/wallet')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.statusCode).toBe(200);
    const codes = res.body.map(c => c.code);
    expect(codes).toContain(couponCode);
  });

  test('customer can redeem coupon once and not twice', async () => {
    const first = await request(app)
      .post('/api/customer/redeem')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: couponCode, method: 'code' });

    expect(first.statusCode).toBe(200);
    expect(first.body.success).toBe(true);

    const second = await request(app)
      .post('/api/customer/redeem')
      .set('Authorization', `Bearer ${customerToken}`)
      .send({ code: couponCode, method: 'code' });

    expect(second.statusCode).toBe(400);
    expect(second.body.success).toBe(false);
    expect(second.body.reason).toBe('duplicate_redemption');
  });
});
