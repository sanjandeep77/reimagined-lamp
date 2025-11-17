const Database = require('better-sqlite3');
const path = require('path');

const dbPath = process.env.DB_PATH || path.join(__dirname, '../../couponify.db');
const db = new Database(dbPath);

console.log('Starting migration: Removing UNIQUE constraint from redemptions table...');

try {
  // Start transaction
  db.prepare('BEGIN TRANSACTION').run();

  // Create new table without UNIQUE constraint
  db.prepare(`
    CREATE TABLE IF NOT EXISTS redemptions_new (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      coupon_id INTEGER NOT NULL,
      customer_id INTEGER NOT NULL,
      merchant_id INTEGER NOT NULL,
      method TEXT NOT NULL CHECK (method IN ('code', 'qr', 'otp')),
      status TEXT NOT NULL CHECK (status IN ('success', 'failed')),
      reason TEXT,
      redeemed_at DATETIME DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (coupon_id) REFERENCES coupons(id),
      FOREIGN KEY (customer_id) REFERENCES customers(id),
      FOREIGN KEY (merchant_id) REFERENCES merchants(id)
    )
  `).run();

  // Copy data from old table to new table
  db.prepare(`
    INSERT INTO redemptions_new (id, coupon_id, customer_id, merchant_id, method, status, reason, redeemed_at)
    SELECT id, coupon_id, customer_id, merchant_id, method, status, reason, redeemed_at
    FROM redemptions
  `).run();

  // Drop old table
  db.prepare('DROP TABLE redemptions').run();

  // Rename new table
  db.prepare('ALTER TABLE redemptions_new RENAME TO redemptions').run();

  // Commit transaction
  db.prepare('COMMIT').run();

  console.log('Migration completed successfully!');
  console.log('The UNIQUE constraint on (coupon_id, customer_id) has been removed.');
  console.log('Redemption attempts (including failures) can now be properly logged.');
} catch (error) {
  // Rollback on error
  db.prepare('ROLLBACK').run();
  console.error('Migration failed:', error.message);
  process.exit(1);
} finally {
  db.close();
}
