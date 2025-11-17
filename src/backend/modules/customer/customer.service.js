const db = require('../../db/connection');
const { getCouponWithCampaign, validateCoupon } = require('../coupons/coupon.service');
const { getMerchantIdForUser } = require('../merchant/merchant.service');

// helper to get customer id
function getCustomerIdForUser(userId) {
  const row = db.prepare('SELECT id FROM customers WHERE user_id = ?').get(userId);
  return row ? row.id : null;
}

// S2-03 – Browse active coupons
function listActiveCoupons({ merchantId = null } = {}) {
  const nowIso = new Date().toISOString();
  let query = `
    SELECT c.code, c.expiry_date, ca.name AS campaign_name,
           ca.description, ca.discount_type, ca.discount_value
    FROM coupons c
    JOIN campaigns ca ON c.campaign_id = ca.id
    WHERE ca.is_active = 1
      AND ca.start_date <= ?
      AND ca.end_date >= ?
      AND c.expiry_date >= ?
  `;
  const params = [nowIso, nowIso, nowIso];

  if (merchantId) {
    query += ' AND ca.merchant_id = ?';
    params.push(merchantId);
  }

  return db.prepare(query).all(...params);
}

// S2-04 – Coupon wallet
function claimCouponForCustomer(userId, code) {
  const customerId = getCustomerIdForUser(userId);
  if (!customerId) throw new Error('CUSTOMER_NOT_FOUND');

  const coupon = getCouponWithCampaign(code);
  if (!coupon) throw new Error('COUPON_NOT_FOUND');

  const validation = validateCoupon(code);
  if (!validation.valid) {
    const err = new Error('COUPON_INVALID');
    err.reason = validation.reason;
    throw err;
  }

  try {
    db.prepare(
      'INSERT INTO customer_coupons (customer_id, coupon_id) VALUES (?, ?)'
    ).run(customerId, coupon.id);
  } catch (e) {
    if (String(e.message).includes('UNIQUE')) {
      throw new Error('ALREADY_CLAIMED');
    }
    throw e;
  }

  return { claimed: true };
}

function listWallet(userId) {
  const customerId = getCustomerIdForUser(userId);
  if (!customerId) throw new Error('CUSTOMER_NOT_FOUND');

  const rows = db
    .prepare(
      `SELECT cc.id, c.code, c.expiry_date, cc.claimed_at,
              ca.name AS campaign_name, ca.description
       FROM customer_coupons cc
       JOIN coupons c ON cc.coupon_id = c.id
       JOIN campaigns ca ON c.campaign_id = ca.id
       WHERE cc.customer_id = ?
       ORDER BY cc.claimed_at DESC`
    )
    .all(customerId);

  return rows;
}

// S2-05 – Full redemption flow
const redeemTx = db.transaction((coupon, customerId, method) => {
  // check duplicate redemption
  const existing = db
    .prepare(
      'SELECT * FROM redemptions WHERE coupon_id = ? AND customer_id = ? AND status = \'success\''
    )
    .get(coupon.id, customerId);
  if (existing) {
    const reason = 'duplicate_redemption';
    db.prepare(
      `INSERT INTO redemptions (coupon_id, customer_id, merchant_id, method, status, reason)
       VALUES (?, ?, ?, ?, 'failed', ?)`
    ).run(coupon.id, customerId, coupon.merchant_id, method, reason);
    return { success: false, reason };
  }

  // attempt to increment redeemed_count safely
  const update = db.prepare(
    `UPDATE coupons
     SET redeemed_count = redeemed_count + 1
     WHERE id = ? AND redeemed_count < max_redemptions`
  );
  const info = update.run(coupon.id);
  if (info.changes === 0) {
    const reason = 'fully_redeemed';
    db.prepare(
      `INSERT INTO redemptions (coupon_id, customer_id, merchant_id, method, status, reason)
       VALUES (?, ?, ?, ?, 'failed', ?)`
    ).run(coupon.id, customerId, coupon.merchant_id, method, reason);
    return { success: false, reason };
  }

  db.prepare(
    `INSERT INTO redemptions (coupon_id, customer_id, merchant_id, method, status)
     VALUES (?, ?, ?, ?, 'success')`
  ).run(coupon.id, customerId, coupon.merchant_id, method);

  return { success: true };
});

function redeemCoupon(userId, code, method = 'code') {
  const customerId = getCustomerIdForUser(userId);
  if (!customerId) throw new Error('CUSTOMER_NOT_FOUND');

  const coupon = getCouponWithCampaign(code);
  if (!coupon) {
    return { success: false, reason: 'not_found' };
  }

  const validation = validateCoupon(code);
  if (!validation.valid) {
    return { success: false, reason: validation.reason };
  }

  const result = redeemTx(coupon, customerId, method);
  return result;
}

module.exports = {
  getCustomerIdForUser,
  listActiveCoupons,
  claimCouponForCustomer,
  listWallet,
  redeemCoupon
};
