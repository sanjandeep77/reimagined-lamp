process.env.JWT_SECRET = 'test-secret-key';

const db = require('../../../src/backend/db/connection');
const {
  getCustomerIdForUser,
  listActiveCoupons,
  claimCouponForCustomer,
  listWallet,
  redeemCoupon
} = require('../../../src/backend/modules/customer/customer.service');
const {
  registerMerchant
} = require('../../../src/backend/modules/auth/auth.service');
const { createCampaign, createCoupon } = require('../../../src/backend/modules/merchant/merchant.service');

describe('Customer Service Unit Tests', () => {
  let merchantUserId;
  let campaignId;
  let couponCode;
  let customerUserId;
  let customerId;

  beforeAll(async () => {
    db.prepare('DELETE FROM notifications').run();
    db.prepare('DELETE FROM redemptions').run();
    db.prepare('DELETE FROM customer_coupons').run();
    db.prepare('DELETE FROM coupons').run();
    db.prepare('DELETE FROM campaigns').run();
    db.prepare('DELETE FROM merchants').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM users').run();

    // Create merchant
    const merchantRes = await registerMerchant({
      email: 'merchant_customer_test@test.com',
      password: 'password123',
      name: 'Test Merchant'
    });
    const merchantUser = db.prepare('SELECT id FROM users WHERE email = ?').get('merchant_customer_test@test.com');
    merchantUserId = merchantUser.id;

    // Create campaign
    const now = new Date();
    const campaign = createCampaign(merchantUserId, {
      name: 'Test Campaign',
      description: 'Test',
      discount_type: 'flat',
      discount_value: 100,
      start_date: new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(),
      end_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString()
    });
    campaignId = campaign.id;

    // Create coupon
    const coupon = createCoupon(merchantUserId, {
      campaignId,
      expiry_date: new Date(now.getTime() + 24 * 60 * 60 * 1000).toISOString(),
      max_redemptions: 3
    });
    couponCode = coupon.code;

    // Create customer
    const customerUserRes = db.prepare('INSERT INTO users (phone, role) VALUES (?, ?)').run('5555555555', 'customer');
    customerUserId = customerUserRes.lastInsertRowid;
    const customerRes = db.prepare('INSERT INTO customers (user_id, phone) VALUES (?, ?)').run(customerUserId, '5555555555');
    customerId = customerRes.lastInsertRowid;
  });

  test('getCustomerIdForUser returns customer id', () => {
    const id = getCustomerIdForUser(customerUserId);
    expect(id).toBe(customerId);
  });

  test('getCustomerIdForUser returns null for non-customer', () => {
    const id = getCustomerIdForUser(merchantUserId);
    expect(id).toBeNull();
  });

  test('listActiveCoupons returns active coupons', () => {
    const coupons = listActiveCoupons();
    expect(coupons.length).toBeGreaterThan(0);
    expect(coupons[0].code).toBe(couponCode);
  });

  test('listActiveCoupons filters by merchant', () => {
    const merchantId = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(merchantUserId).id;
    const coupons = listActiveCoupons({ merchantId });
    expect(coupons.length).toBeGreaterThan(0);
  });

  test('claimCouponForCustomer successfully claims coupon', () => {
    const result = claimCouponForCustomer(customerUserId, couponCode);
    expect(result.claimed).toBe(true);
  });

  test('claimCouponForCustomer throws error for duplicate claim', () => {
    expect(() => {
      claimCouponForCustomer(customerUserId, couponCode);
    }).toThrow('ALREADY_CLAIMED');
  });

  test('claimCouponForCustomer throws error for invalid coupon', () => {
    expect(() => {
      claimCouponForCustomer(customerUserId, 'INVALID_CODE');
    }).toThrow('COUPON_NOT_FOUND');
  });

  test('claimCouponForCustomer throws error for non-customer', () => {
    expect(() => {
      claimCouponForCustomer(merchantUserId, couponCode);
    }).toThrow('CUSTOMER_NOT_FOUND');
  });

  test('listWallet returns claimed coupons', () => {
    const wallet = listWallet(customerUserId);
    expect(wallet.length).toBeGreaterThan(0);
    expect(wallet[0].code).toBe(couponCode);
  });

  test('redeemCoupon successfully redeems coupon', () => {
    const result = redeemCoupon(customerUserId, couponCode, 'code');
    expect(result.success).toBe(true);
  });

  test('redeemCoupon prevents duplicate redemption', () => {
    const result = redeemCoupon(customerUserId, couponCode, 'code');
    expect(result.success).toBe(false);
    expect(result.reason).toBe('duplicate_redemption');
  });

  test('redeemCoupon fails for invalid coupon', () => {
    const result = redeemCoupon(customerUserId, 'INVALID', 'code');
    expect(result.success).toBe(false);
    expect(result.reason).toBe('not_found');
  });

  test('redeemCoupon fails for expired coupon', () => {
    // Create expired coupon
    const now = new Date();
    const expiredCoupon = db.prepare(
      'INSERT INTO coupons (campaign_id, code, expiry_date, max_redemptions) VALUES (?, ?, ?, ?)'
    ).run(campaignId, 'EXPIRED123', new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString(), 1);

    const result = redeemCoupon(customerUserId, 'EXPIRED123', 'code');
    expect(result.success).toBe(false);
    expect(result.reason).toBe('expired');
  });
});
