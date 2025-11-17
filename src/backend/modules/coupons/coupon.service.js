const db = require('../../db/connection');

function getCouponWithCampaign(code) {
  return db
    .prepare(
      `SELECT c.*, ca.merchant_id, ca.is_active,
              ca.start_date, ca.end_date
       FROM coupons c
       JOIN campaigns ca ON c.campaign_id = ca.id
       WHERE c.code = ?`
    )
    .get(code);
}

function validateCoupon(code) {
  const coupon = getCouponWithCampaign(code);

  if (!coupon) {
    return { valid: false, reason: 'not_found' };
  }

  const now = new Date();

  if (!coupon.is_active) return { valid: false, reason: 'campaign_inactive' };

  if (now < new Date(coupon.start_date) || now > new Date(coupon.end_date)) {
    return { valid: false, reason: 'campaign_window' };
  }

  if (new Date(coupon.expiry_date) < now) {
    return { valid: false, reason: 'expired' };
  }

  if (coupon.redeemed_count >= coupon.max_redemptions) {
    return { valid: false, reason: 'fully_redeemed' };
  }

  return {
    valid: true,
    campaign_id: coupon.campaign_id,
    merchant_id: coupon.merchant_id,
    expiry_date: coupon.expiry_date
  };
}

module.exports = { validateCoupon, getCouponWithCampaign };
