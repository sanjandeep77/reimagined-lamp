const db = require('../../db/connection');
const { generateCouponCode } = require('../../utils/codeGen');

function getMerchantIdForUser(userId) {
  const row = db.prepare('SELECT id FROM merchants WHERE user_id = ?').get(userId);
  return row ? row.id : null;
}

function createCampaign(userId, data) {
  const merchantId = getMerchantIdForUser(userId);
  if (!merchantId) throw new Error('MERCHANT_NOT_FOUND');

  const stmt = db.prepare(
    `INSERT INTO campaigns
     (merchant_id, name, description, discount_type, discount_value, start_date, end_date)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  );

  const result = stmt.run(
    merchantId,
    data.name,
    data.description || '',
    data.discount_type || 'flat',
    data.discount_value,
    new Date(data.start_date).toISOString(),
    new Date(data.end_date).toISOString()
  );

  return { id: result.lastInsertRowid };
}

function listCampaigns(userId) {
  const merchantId = getMerchantIdForUser(userId);
  if (!merchantId) throw new Error('MERCHANT_NOT_FOUND');

  const rows = db
    .prepare('SELECT * FROM campaigns WHERE merchant_id = ?')
    .all(merchantId);

  return rows;
}

function createCoupon(userId, data) {
  const merchantId = getMerchantIdForUser(userId);
  if (!merchantId) throw new Error('MERCHANT_NOT_FOUND');

  const campaign = db
    .prepare('SELECT * FROM campaigns WHERE id = ?')
    .get(data.campaignId);
  if (!campaign) throw new Error('CAMPAIGN_NOT_FOUND');
  if (campaign.merchant_id !== merchantId) {
    throw new Error('NOT_OWNER');
  }

  let code;
  while (true) {
    code = generateCouponCode(10);
    const exists = db.prepare('SELECT id FROM coupons WHERE code = ?').get(code);
    if (!exists) break;
  }

  const expiryIso = new Date(data.expiry_date).toISOString();
  const maxRedemptions = data.max_redemptions || 1;

  const stmt = db.prepare(
    `INSERT INTO coupons (campaign_id, code, expiry_date, max_redemptions)
     VALUES (?, ?, ?, ?)`
  );

  const result = stmt.run(
    data.campaignId,
    code,
    expiryIso,
    maxRedemptions
  );

  const merchant = db
    .prepare('SELECT user_id FROM merchants WHERE id = ?')
    .get(merchantId);
  if (merchant) {
    const msg = `New coupon ${code} created for campaign ${campaign.name}`;
    db.prepare(
      'INSERT INTO notifications (user_id, type, message) VALUES (?, ?, ?)'
    ).run(merchant.user_id, 'new_coupon', msg);
  }

  return { id: result.lastInsertRowid, code };
}

// S2-02 Analytics
function getMerchantAnalytics(userId) {
  const merchantId = getMerchantIdForUser(userId);
  if (!merchantId) throw new Error('MERCHANT_NOT_FOUND');

  const totalCampaigns = db
    .prepare('SELECT COUNT(*) AS c FROM campaigns WHERE merchant_id = ?')
    .get(merchantId).c;

  const activeCampaigns = db
    .prepare(
      'SELECT COUNT(*) AS c FROM campaigns WHERE merchant_id = ? AND is_active = 1'
    )
    .get(merchantId).c;

  const totalCoupons = db
    .prepare(
      `SELECT COUNT(*) AS c
       FROM coupons c
       JOIN campaigns ca ON c.campaign_id = ca.id
       WHERE ca.merchant_id = ?`
    )
    .get(merchantId).c;

  const totalRedemptions = db
    .prepare(
      'SELECT COUNT(*) AS c FROM redemptions WHERE merchant_id = ? AND status = ?'
    )
    .get(merchantId, 'success').c;

  const redemptionsByDay = db
    .prepare(
      `SELECT substr(redeemed_at, 1, 10) AS day, COUNT(*) AS count
       FROM redemptions
       WHERE merchant_id = ?
       GROUP BY day
       ORDER BY day DESC
       LIMIT 7`
    )
    .all(merchantId);

  return {
    totalCampaigns,
    activeCampaigns,
    totalCoupons,
    totalRedemptions,
    redemptionsByDay
  };
}

module.exports = {
  getMerchantIdForUser,
  createCampaign,
  listCampaigns,
  createCoupon,
  getMerchantAnalytics
};
