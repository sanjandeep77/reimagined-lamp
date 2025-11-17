const db = require('../db/connection');

function deactivateExpiredCampaigns() {
  const nowIso = new Date().toISOString();
  const stmt = db.prepare(
    `UPDATE campaigns
     SET is_active = 0
     WHERE end_date < ? AND is_active = 1`
  );
  const info = stmt.run(nowIso);
  console.log(`Deactivated ${info.changes} expired campaigns.`);
}

function createExpiryNotifications() {
  const now = new Date();
  const inTwoDays = new Date(now.getTime() + 2 * 24 * 60 * 60 * 1000);
  const targetIso = inTwoDays.toISOString().slice(0, 10); // date only

  // Find coupons expiring in exactly 2 days
  const rows = db
    .prepare(
      `SELECT c.id AS coupon_id, c.expiry_date, ca.name AS campaign_name,
              m.user_id AS merchant_user_id
       FROM coupons c
       JOIN campaigns ca ON c.campaign_id = ca.id
       JOIN merchants m ON ca.merchant_id = m.id
       WHERE date(c.expiry_date) = date(?)`
    )
    .all(inTwoDays.toISOString());

  const insertNotif = db.prepare(
    `INSERT INTO notifications (user_id, type, message, target_date)
     VALUES (?, ?, ?, ?)`
  );

  let created = 0;
  for (const row of rows) {
    const message = `Coupon from campaign "${row.campaign_name}" expires on ${row.expiry_date}`;
    insertNotif.run(
      row.merchant_user_id,
      'coupon_expiry',
      message,
      targetIso
    );
    created++;
  }
  console.log(`Created ${created} expiry notifications.`);
}

function main() {
  console.log('Running expiry + notification job...');
  deactivateExpiredCampaigns();
  createExpiryNotifications();
  console.log('Job completed.');
}

if (require.main === module) {
  main();
}

module.exports = { deactivateExpiredCampaigns, createExpiryNotifications };
