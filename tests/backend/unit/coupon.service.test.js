const db = require('../../../src/backend/db/connection');
const { validateCoupon } = require('../../../src/backend/modules/coupons/coupon.service');

describe('Coupon Service Unit Tests', () => {
  let couponCode;
  let campaignId;
  let merchantId;

  beforeAll(() => {
    db.prepare('DELETE FROM redemptions').run();
    db.prepare('DELETE FROM customer_coupons').run();
    db.prepare('DELETE FROM coupons').run();
    db.prepare('DELETE FROM campaigns').run();
    db.prepare('DELETE FROM merchants').run();
    db.prepare('DELETE FROM users').run();

    const u = db
      .prepare('INSERT INTO users (email, role) VALUES (?, ?)')
      .run('coupon_unit@example.com', 'merchant');
    merchantId = db
      .prepare('INSERT INTO merchants (user_id, name) VALUES (?, ?)')
      .run(u.lastInsertRowid, 'Coupon Unit')
      .lastInsertRowid;

    const now = new Date();
    const start = new Date(now.getTime() - 24 * 60 * 60 * 1000);
    const end = new Date(now.getTime() + 24 * 60 * 60 * 1000);

    const c = db
      .prepare(
        `INSERT INTO campaigns (merchant_id, name, description, discount_type, discount_value, start_date, end_date)
         VALUES (?, 'Test Campaign', '', 'flat', 10, ?, ?)`
      )
      .run(
        merchantId,
        start.toISOString(),
        end.toISOString()
      );
    campaignId = c.lastInsertRowid;

    couponCode = 'UNITCODE1';
    db.prepare(
      `INSERT INTO coupons (campaign_id, code, expiry_date, max_redemptions)
       VALUES (?, ?, ?, 1)`
    ).run(campaignId, couponCode, end.toISOString());
  });

  test('validateCoupon returns valid for active coupon', () => {
    const res = validateCoupon(couponCode);
    expect(res.valid).toBe(true);
  });

  test('validateCoupon returns not_found for unknown code', () => {
    const res = validateCoupon('UNKNOWN_CODE');
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('not_found');
  });

  test('validateCoupon returns campaign_inactive for inactive campaign', () => {
    const now = new Date();
    const end = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    
    // Create inactive campaign
    const inactiveCampaign = db.prepare(
      `INSERT INTO campaigns (merchant_id, name, description, discount_type, discount_value, start_date, end_date, is_active)
       VALUES (?, 'Inactive Campaign', '', 'flat', 10, ?, ?, 0)`
    ).run(merchantId, now.toISOString(), end.toISOString());

    db.prepare(
      `INSERT INTO coupons (campaign_id, code, expiry_date, max_redemptions)
       VALUES (?, ?, ?, 1)`
    ).run(inactiveCampaign.lastInsertRowid, 'INACTIVE123', end.toISOString());

    const res = validateCoupon('INACTIVE123');
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('campaign_inactive');
  });

  test('validateCoupon returns campaign_window for campaign not started', () => {
    const now = new Date();
    const futureStart = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const futureEnd = new Date(now.getTime() + 48 * 60 * 60 * 1000);
    
    const futureCampaign = db.prepare(
      `INSERT INTO campaigns (merchant_id, name, description, discount_type, discount_value, start_date, end_date)
       VALUES (?, 'Future Campaign', '', 'flat', 10, ?, ?)`
    ).run(merchantId, futureStart.toISOString(), futureEnd.toISOString());

    db.prepare(
      `INSERT INTO coupons (campaign_id, code, expiry_date, max_redemptions)
       VALUES (?, ?, ?, 1)`
    ).run(futureCampaign.lastInsertRowid, 'FUTURE123', futureEnd.toISOString());

    const res = validateCoupon('FUTURE123');
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('campaign_window');
  });

  test('validateCoupon returns fully_redeemed for max redemptions reached', () => {
    const now = new Date();
    const end = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    
    db.prepare(
      `INSERT INTO coupons (campaign_id, code, expiry_date, max_redemptions, redeemed_count)
       VALUES (?, ?, ?, 1, 1)`
    ).run(campaignId, 'MAXREDEEMED', end.toISOString());

    const res = validateCoupon('MAXREDEEMED');
    expect(res.valid).toBe(false);
    expect(res.reason).toBe('fully_redeemed');
  });
});
