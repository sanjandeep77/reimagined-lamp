process.env.JWT_SECRET = 'test-secret-key';

const db = require('../../../src/backend/db/connection');
const {
  getMerchantIdForUser,
  createCampaign,
  listCampaigns,
  createCoupon,
  getMerchantAnalytics
} = require('../../../src/backend/modules/merchant/merchant.service');
const { registerMerchant } = require('../../../src/backend/modules/auth/auth.service');

describe('Merchant Service Unit Tests', () => {
  let merchantUserId;
  let merchantId;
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

    const res = await registerMerchant({
      email: 'merchant_service_test@test.com',
      password: 'password123',
      name: 'Service Test Merchant'
    });

    const user = db.prepare('SELECT id FROM users WHERE email = ?').get('merchant_service_test@test.com');
    merchantUserId = user.id;
    const merchant = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(merchantUserId);
    merchantId = merchant.id;
  });

  test('getMerchantIdForUser returns merchant id', () => {
    const id = getMerchantIdForUser(merchantUserId);
    expect(id).toBe(merchantId);
  });

  test('getMerchantIdForUser returns null for non-merchant', () => {
    const id = getMerchantIdForUser(999999);
    expect(id).toBeNull();
  });

  test('createCampaign successfully creates campaign', () => {
    const now = new Date();
    const result = createCampaign(merchantUserId, {
      name: 'Test Campaign',
      description: 'Test Description',
      discount_type: 'percentage',
      discount_value: 20,
      start_date: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
      end_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()
    });

    expect(result.id).toBeDefined();
    campaignId = result.id;

    const campaign = db.prepare('SELECT * FROM campaigns WHERE id = ?').get(campaignId);
    expect(campaign.name).toBe('Test Campaign');
    expect(campaign.discount_value).toBe(20);
  });

  test('createCampaign throws error for non-merchant', () => {
    expect(() => {
      createCampaign(999999, {
        name: 'Invalid',
        discount_value: 10,
        start_date: new Date().toISOString(),
        end_date: new Date().toISOString()
      });
    }).toThrow('MERCHANT_NOT_FOUND');
  });

  test('listCampaigns returns merchant campaigns', () => {
    const campaigns = listCampaigns(merchantUserId);
    expect(campaigns.length).toBeGreaterThan(0);
    expect(campaigns[0].id).toBe(campaignId);
  });

  test('createCoupon successfully creates coupon with notification', () => {
    const now = new Date();
    const result = createCoupon(merchantUserId, {
      campaignId,
      expiry_date: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      max_redemptions: 5
    });

    expect(result.id).toBeDefined();
    expect(result.code).toBeDefined();
    expect(result.code.length).toBe(10);

    const coupon = db.prepare('SELECT * FROM coupons WHERE id = ?').get(result.id);
    expect(coupon.max_redemptions).toBe(5);

    const notification = db.prepare('SELECT * FROM notifications WHERE user_id = ?').get(merchantUserId);
    expect(notification).toBeTruthy();
    expect(notification.type).toBe('new_coupon');
  });

  test('createCoupon throws error for non-existent campaign', () => {
    const now = new Date();
    expect(() => {
      createCoupon(merchantUserId, {
        campaignId: 999999,
        expiry_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()
      });
    }).toThrow('CAMPAIGN_NOT_FOUND');
  });

  test('createCoupon throws error when not campaign owner', () => {
    // Create another merchant
    const otherUserRes = db.prepare('INSERT INTO users (email, password_hash, role) VALUES (?, ?, ?)').run('other@test.com', 'hash', 'merchant');
    const otherUserId = otherUserRes.lastInsertRowid;
    db.prepare('INSERT INTO merchants (user_id, name) VALUES (?, ?)').run(otherUserId, 'Other');

    const now = new Date();
    expect(() => {
      createCoupon(otherUserId, {
        campaignId,
        expiry_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()
      });
    }).toThrow('NOT_OWNER');
  });

  test('getMerchantAnalytics returns correct stats', () => {
    const stats = getMerchantAnalytics(merchantUserId);

    expect(stats.totalCampaigns).toBeGreaterThan(0);
    expect(stats.activeCampaigns).toBeGreaterThan(0);
    expect(stats.totalCoupons).toBeGreaterThan(0);
    expect(stats.totalRedemptions).toBeDefined();
    expect(stats.redemptionsByDay).toBeDefined();
    expect(Array.isArray(stats.redemptionsByDay)).toBe(true);
  });

  test('getMerchantAnalytics throws error for non-merchant', () => {
    expect(() => {
      getMerchantAnalytics(999999);
    }).toThrow('MERCHANT_NOT_FOUND');
  });
});
