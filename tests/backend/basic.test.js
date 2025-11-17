process.env.JWT_SECRET = 'test-secret-key';

const request = require('../../src/backend/node_modules/supertest');
const app = require('../../src/backend/app');

describe('Healthcheck', () => {
  it('should return ok', async () => {
    const res = await request(app).get('/');
    expect(res.statusCode).toBe(200);
    expect(res.body.status).toBe('ok');
  });
});
