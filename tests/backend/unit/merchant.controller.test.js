process.env.JWT_SECRET = 'test-secret-key';

const request = require('../../../src/backend/node_modules/supertest');
const app = require('../../../src/backend/app');
const db = require('../../../src/backend/db/connection');

describe('Merchant Controller Tests', () => {
  let merchantToken;
  let campaignId;

  beforeAll(async () => {
    db.prepare('DELETE FROM notifications').run();
    db.prepare('DELETE FROM redemptions').run();
    db.prepare('DELETE FROM customer_coupons').run();
    db.prepare('DELETE FROM coupons').run();
    db.prepare('DELETE FROM campaigns').run();
    db.prepare('DELETE FROM merchants').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM users').run();

    const res = await request(app)
      .post('/api/auth/register-merchant')
      .send({
        name: 'Merchant Controller Test',
        email: 'merchant_controller@test.com',
        password: 'password123'
      });

    merchantToken = res.body.token;
  });

  describe('POST /api/merchant/campaigns', () => {
    test('should reject missing required fields', async () => {
      const res = await request(app)
        .post('/api/merchant/campaigns')
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({
          name: 'Test Campaign'
        });

      expect(res.statusCode).toBe(400);
    });

    test('should successfully create campaign', async () => {
      const now = new Date();
      const res = await request(app)
        .post('/api/merchant/campaigns')
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({
          name: 'Valid Campaign',
          description: 'Test description',
          discount_type: 'percent',
          discount_value: 15,
          start_date: new Date(now.getTime() - 24 * 60 * 60 * 1000),
          end_date: new Date(now.getTime() + 24 * 60 * 60 * 1000)
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.id).toBeDefined();
      campaignId = res.body.id;
    });

    test('should reject invalid discount type', async () => {
      const now = new Date();
      const res = await request(app)
        .post('/api/merchant/campaigns')
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({
          name: 'Invalid Campaign',
          discount_type: 'invalid',
          discount_value: 10,
          start_date: new Date(now.getTime() - 24 * 60 * 60 * 1000),
          end_date: new Date(now.getTime() + 24 * 60 * 60 * 1000)
        });

      expect(res.statusCode).toBe(400);
    });
  });

  describe('GET /api/merchant/campaigns', () => {
    test('should list merchant campaigns', async () => {
      const res = await request(app)
        .get('/api/merchant/campaigns')
        .set('Authorization', `Bearer ${merchantToken}`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body)).toBe(true);
      expect(res.body.length).toBeGreaterThan(0);
    });
  });

  describe('POST /api/merchant/campaigns/:campaignId/coupons', () => {
    test('should reject missing expiry_date', async () => {
      const res = await request(app)
        .post(`/api/merchant/campaigns/${campaignId}/coupons`)
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({});

      expect(res.statusCode).toBe(400);
    });

    test('should reject non-existent campaign', async () => {
      const now = new Date();
      const res = await request(app)
        .post('/api/merchant/campaigns/999999/coupons')
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({
          expiry_date: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          max_redemptions: 1
        });

      expect(res.statusCode).toBe(404);
      expect(res.body.message).toBe('Campaign not found');
    });

    test('should successfully create coupon', async () => {
      const now = new Date();
      const res = await request(app)
        .post(`/api/merchant/campaigns/${campaignId}/coupons`)
        .set('Authorization', `Bearer ${merchantToken}`)
        .send({
          expiry_date: new Date(now.getTime() + 24 * 60 * 60 * 1000),
          max_redemptions: 3
        });

      expect(res.statusCode).toBe(200);
      expect(res.body.code).toBeDefined();
      expect(res.body.id).toBeDefined();
    });

    test('should reject coupon for campaign not owned', async () => {
      // Create another merchant
      const otherRes = await request(app)
        .post('/api/auth/register-merchant')
        .send({
          name: 'Other Merchant',
          email: 'other_merchant@test.com',
          password: 'password123'
        });

      const otherToken = otherRes.body.token;
      const now = new Date();

      const res = await request(app)
        .post(`/api/merchant/campaigns/${campaignId}/coupons`)
        .set('Authorization', `Bearer ${otherToken}`)
        .send({
          expiry_date: new Date(now.getTime() + 24 * 60 * 60 * 1000)
        });

      expect(res.statusCode).toBe(403);
      expect(res.body.message).toBe('Not your campaign');
    });
  });

  describe('GET /api/merchant/analytics', () => {
    test('should return analytics data', async () => {
      const res = await request(app)
        .get('/api/merchant/analytics')
        .set('Authorization', `Bearer ${merchantToken}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.totalCampaigns).toBeDefined();
      expect(res.body.activeCampaigns).toBeDefined();
      expect(res.body.totalCoupons).toBeDefined();
      expect(res.body.totalRedemptions).toBeDefined();
      expect(res.body.redemptionsByDay).toBeDefined();
    });

    test('should handle merchant not found error', async () => {
      // Create a user without merchant record
      const jwt = require('../../../src/backend/node_modules/jsonwebtoken');
      const userResult = db.prepare('INSERT INTO users (email, role) VALUES (?, ?)').run('orphan@test.com', 'merchant');
      const fakeToken = jwt.sign({ id: userResult.lastInsertRowid, role: 'merchant' }, process.env.JWT_SECRET);

      const res = await request(app)
        .get('/api/merchant/analytics')
        .set('Authorization', `Bearer ${fakeToken}`);

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Merchant not found');
    });
  });

  describe('Error Handling for Missing Merchant', () => {
    let orphanToken;

    beforeAll(() => {
      const jwt = require('../../../src/backend/node_modules/jsonwebtoken');
      const userResult = db.prepare('INSERT INTO users (email, role) VALUES (?, ?)').run('orphan2@test.com', 'merchant');
      orphanToken = jwt.sign({ id: userResult.lastInsertRowid, role: 'merchant' }, process.env.JWT_SECRET);
    });

    test('should handle merchant not found when creating campaign', async () => {
      const now = new Date();
      const res = await request(app)
        .post('/api/merchant/campaigns')
        .set('Authorization', `Bearer ${orphanToken}`)
        .send({
          name: 'Test Campaign',
          discount_type: 'flat',
          discount_value: 10,
          start_date: new Date(now.getTime() - 24 * 60 * 60 * 1000),
          end_date: new Date(now.getTime() + 24 * 60 * 60 * 1000)
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Merchant not found');
    });

    test('should handle merchant not found when listing campaigns', async () => {
      const res = await request(app)
        .get('/api/merchant/campaigns')
        .set('Authorization', `Bearer ${orphanToken}`);

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Merchant not found');
    });

    test('should handle merchant not found when creating coupon', async () => {
      const now = new Date();
      const res = await request(app)
        .post('/api/merchant/campaigns/1/coupons')
        .set('Authorization', `Bearer ${orphanToken}`)
        .send({
          expiry_date: new Date(now.getTime() + 24 * 60 * 60 * 1000)
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Merchant not found');
    });
  });
});
