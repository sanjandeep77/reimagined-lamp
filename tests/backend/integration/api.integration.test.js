process.env.JWT_SECRET = 'test-secret-key';

const request = require('../../../src/backend/node_modules/supertest');
const app = require('../../../src/backend/app');
const db = require('../../../src/backend/db/connection');

describe('API Integration Tests', () => {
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

    // register merchant
    const reg = await request(app)
      .post('/api/auth/register-merchant')
      .send({
        name: 'Integration Merchant',
        email: 'integration@example.com',
        password: 'password123'
      });
    merchantToken = reg.body.token;

    // create campaign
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
        name: 'Integration Campaign',
        description: 'test',
        discount_type: 'flat',
        discount_value: 50,
        start_date: start,
        end_date: end
      });

    const campaignId = campaignRes.body.id;

    const couponRes = await request(app)
      .post(`/api/merchant/campaigns/${campaignId}/coupons`)
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({
        expiry_date: end,
        max_redemptions: 1
      });

    couponCode = couponRes.body.code;

    // create customer via OTP login
    const phone = '9999999999';
    const otpReq = await request(app)
      .post('/api/auth/customer-otp/request')
      .send({ phone });
    const otp = otpReq.body.otp;

    const otpVerify = await request(app)
      .post('/api/auth/customer-otp/verify')
      .send({ phone, code: otp });

    customerToken = otpVerify.body.token;
  });

  test('coupon validation endpoint works', async () => {
    const res = await request(app)
      .post('/api/coupons/validate')
      .send({ code: couponCode });

    expect(res.statusCode).toBe(200);
    expect(res.body.valid).toBe(true);
  });

  test('customer can browse active coupons', async () => {
    const res = await request(app)
      .get('/api/customer/coupons/active')
      .set('Authorization', `Bearer ${customerToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  test('merchant analytics endpoint returns stats', async () => {
    const res = await request(app)
      .get('/api/merchant/analytics')
      .set('Authorization', `Bearer ${merchantToken}`);

    expect(res.statusCode).toBe(200);
    expect(res.body).toHaveProperty('totalCampaigns');
    expect(res.body).toHaveProperty('totalCoupons');
  });
});
