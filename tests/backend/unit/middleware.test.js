process.env.JWT_SECRET = 'test-secret-key';

const request = require('../../../src/backend/node_modules/supertest');
const express = require('../../../src/backend/node_modules/express');
const jwt = require('../../../src/backend/node_modules/jsonwebtoken');
const { auth, requireRole } = require('../../../src/backend/middleware/auth');

describe('Middleware Tests', () => {
  let app;

  beforeEach(() => {
    app = express();
    app.use(express.json());
  });

  describe('auth middleware', () => {
    test('should reject request without token when required', async () => {
      app.get('/test', auth(), (req, res) => {
        res.json({ user: req.user });
      });

      const res = await request(app).get('/test');
      expect(res.statusCode).toBe(401);
      expect(res.body.message).toBe('No token provided');
    });

    test('should allow request without token when not required', async () => {
      app.get('/test', auth(false), (req, res) => {
        res.json({ success: true });
      });

      const res = await request(app).get('/test');
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test('should reject invalid token', async () => {
      app.get('/test', auth(), (req, res) => {
        res.json({ user: req.user });
      });

      const res = await request(app)
        .get('/test')
        .set('Authorization', 'Bearer invalid-token');

      expect(res.statusCode).toBe(401);
      expect(res.body.message).toBe('Invalid token');
    });

    test('should accept valid token', async () => {
      const token = jwt.sign(
        { id: 1, email: 'test@test.com', role: 'merchant' },
        process.env.JWT_SECRET
      );

      app.get('/test', auth(), (req, res) => {
        res.json({ user: req.user });
      });

      const res = await request(app)
        .get('/test')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.user.email).toBe('test@test.com');
    });
  });

  describe('requireRole middleware', () => {
    test('should reject request without user', async () => {
      app.get('/test', requireRole('merchant'), (req, res) => {
        res.json({ success: true });
      });

      const res = await request(app).get('/test');
      expect(res.statusCode).toBe(403);
      expect(res.body.message).toBe('Forbidden');
    });

    test('should reject user with wrong role', async () => {
      const token = jwt.sign(
        { id: 1, email: 'test@test.com', role: 'customer' },
        process.env.JWT_SECRET
      );

      app.get('/test', auth(), requireRole('merchant'), (req, res) => {
        res.json({ success: true });
      });

      const res = await request(app)
        .get('/test')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(403);
      expect(res.body.message).toBe('Forbidden');
    });

    test('should accept user with correct role', async () => {
      const token = jwt.sign(
        { id: 1, email: 'test@test.com', role: 'merchant' },
        process.env.JWT_SECRET
      );

      app.get('/test', auth(), requireRole('merchant'), (req, res) => {
        res.json({ success: true });
      });

      const res = await request(app)
        .get('/test')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });

    test('should accept user with any of multiple roles', async () => {
      const token = jwt.sign(
        { id: 1, email: 'test@test.com', role: 'customer' },
        process.env.JWT_SECRET
      );

      app.get('/test', auth(), requireRole('merchant', 'customer'), (req, res) => {
        res.json({ success: true });
      });

      const res = await request(app)
        .get('/test')
        .set('Authorization', `Bearer ${token}`);

      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
    });
  });
});
