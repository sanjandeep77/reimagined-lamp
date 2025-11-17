process.env.JWT_SECRET = 'test-secret-key';

const db = require('../../../src/backend/db/connection');
const {
  registerMerchant,
  login
} = require('../../../src/backend/modules/auth/auth.service');

describe('Auth Service Unit Tests', () => {
  const email = 'unit_merchant@example.com';

  beforeAll(() => {
    // Delete in correct order to avoid FK constraint violations
    db.prepare('DELETE FROM notifications').run();
    db.prepare('DELETE FROM redemptions').run();
    db.prepare('DELETE FROM customer_coupons').run();
    db.prepare('DELETE FROM coupons').run();
    db.prepare('DELETE FROM campaigns').run();
    db.prepare('DELETE FROM merchants').run();
    db.prepare('DELETE FROM customers').run();
    db.prepare('DELETE FROM users').run();
  });

  test('registerMerchant creates user and merchant', async () => {
    const res = await registerMerchant({
      email,
      password: 'password123',
      name: 'Unit Merchant'
    });
    expect(res).toHaveProperty('token');
    expect(res.role).toBe('merchant');

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email);
    expect(user).toBeTruthy();
    const merchant = db
      .prepare('SELECT * FROM merchants WHERE user_id = ?')
      .get(user.id);
    expect(merchant).toBeTruthy();
  });

  test('login returns token for valid credentials', async () => {
    const res = await login({ email, password: 'password123' });
    expect(res).toHaveProperty('token');
    expect(res.role).toBe('merchant');
  });
});
