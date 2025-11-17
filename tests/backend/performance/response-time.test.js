process.env.JWT_SECRET = 'test-secret-key';

const request = require('../../../src/backend/node_modules/supertest');
const app = require('../../../src/backend/app');
const db = require('../../../src/backend/db/connection');

describe('Performance Tests - Response Time Compliance (≤2s)', () => {
  let merchantToken;
  let customerToken;
  let campaignId;
  let couponCode;

  beforeAll(async () => {
    // Clean database
    db.prepare('DELETE FROM notifications').run();
    db.prepare('DELETE FROM redemptions').run();
    db.prepare('DELETE FROM customer_coupons').run();
    db.prepare('DELETE FROM coupons').run();
    db.prepare('DELETE FROM campaigns').run();
    db.prepare('DELETE FROM merchants').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM users').run();
    db.prepare('DELETE FROM otps').run();

    // Setup test data
    const merchantRes = await request(app)
      .post('/api/auth/register-merchant')
      .send({
        name: 'Performance Test Merchant',
        email: 'perf@test.com',
        password: 'password123'
      });
    merchantToken = merchantRes.body.token;

    const now = new Date();
    const campaignRes = await request(app)
      .post('/api/merchant/campaigns')
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({
        name: 'Perf Campaign',
        discount_type: 'flat',
        discount_value: 100,
        start_date: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        end_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
      });
    campaignId = campaignRes.body.id;

    const couponRes = await request(app)
      .post(`/api/merchant/campaigns/${campaignId}/coupons`)
      .set('Authorization', `Bearer ${merchantToken}`)
      .send({
        expiry_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
        max_redemptions: 10
      });
    couponCode = couponRes.body.code;

    const otpReq = await request(app)
      .post('/api/auth/customer-otp/request')
      .send({ phone: '1111111111' });

    const otpVerify = await request(app)
      .post('/api/auth/customer-otp/verify')
      .send({ phone: '1111111111', code: otpReq.body.otp });
    customerToken = otpVerify.body.token;
  });

  const measureResponseTime = async (requestFunc) => {
    const start = Date.now();
    await requestFunc();
    const end = Date.now();
    return end - start;
  };

  test('Merchant registration should respond within 2 seconds', async () => {
    const responseTime = await measureResponseTime(() =>
      request(app)
        .post('/api/auth/register-merchant')
        .send({
          name: 'Speed Test Merchant',
          email: `speed${Date.now()}@test.com`,
          password: 'password123'
        })
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('Merchant login should respond within 2 seconds', async () => {
    const responseTime = await measureResponseTime(() =>
      request(app)
        .post('/api/auth/login')
        .send({
          email: 'perf@test.com',
          password: 'password123'
        })
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('Customer OTP request should respond within 2 seconds', async () => {
    const responseTime = await measureResponseTime(() =>
      request(app)
        .post('/api/auth/customer-otp/request')
        .send({ phone: '2222222222' })
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('Campaign creation should respond within 2 seconds', async () => {
    const now = new Date();
    const responseTime = await measureResponseTime(() =>
      request(app)
        .post('/api/merchant/campaigns')
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({
          name: 'Speed Campaign',
          discount_type: 'percent',
          discount_value: 20,
          start_date: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          end_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10)
        })
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('List campaigns should respond within 2 seconds', async () => {
    const responseTime = await measureResponseTime(() =>
      request(app)
        .get('/api/merchant/campaigns')
        .set('Authorization', `Bearer ${merchantToken}`)
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('Coupon creation should respond within 2 seconds', async () => {
    const now = new Date();
    const responseTime = await measureResponseTime(() =>
      request(app)
        .post(`/api/merchant/campaigns/${campaignId}/coupons`)
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({
          expiry_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
          max_redemptions: 1
        })
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('Coupon validation should respond within 2 seconds', async () => {
    const responseTime = await measureResponseTime(() =>
      request(app)
        .post('/api/coupons/validate')
        .send({ code: couponCode })
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('Browse active coupons should respond within 2 seconds', async () => {
    const responseTime = await measureResponseTime(() =>
      request(app)
        .get('/api/customer/coupons/active')
        .set('Authorization', `Bearer ${customerToken}`)
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('Claim coupon should respond within 2 seconds', async () => {
    const responseTime = await measureResponseTime(() =>
      request(app)
        .post('/api/customer/wallet/claim')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: couponCode })
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('View wallet should respond within 2 seconds', async () => {
    const responseTime = await measureResponseTime(() =>
      request(app)
        .get('/api/customer/wallet')
        .set('Authorization', `Bearer ${customerToken}`)
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('Redeem coupon should respond within 2 seconds', async () => {
    const responseTime = await measureResponseTime(() =>
      request(app)
        .post('/api/customer/redeem')
        .set('Authorization', `Bearer ${customerToken}`)
        .send({ code: couponCode, method: 'code' })
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('Merchant analytics should respond within 2 seconds', async () => {
    const responseTime = await measureResponseTime(() =>
      request(app)
        .get('/api/merchant/analytics')
        .set('Authorization', `Bearer ${merchantToken}`)
    );
    expect(responseTime).toBeLessThan(2000);
  });

  test('Multiple concurrent requests should all respond within 2 seconds', async () => {
    const requests = [
      request(app).get('/api/merchant/campaigns').set('Authorization', `Bearer ${merchantToken}`),
      request(app).get('/api/customer/coupons/active').set('Authorization', `Bearer ${customerToken}`),
      request(app).post('/api/coupons/validate').send({ code: couponCode }),
      request(app).get('/api/merchant/analytics').set('Authorization', `Bearer ${merchantToken}`),
      request(app).get('/api/customer/wallet').set('Authorization', `Bearer ${customerToken}`)
    ];

    const start = Date.now();
    await Promise.all(requests);
    const end = Date.now();
    const responseTime = end - start;

    // Concurrent requests should still complete within 2 seconds
    expect(responseTime).toBeLessThan(2000);
  });
});
