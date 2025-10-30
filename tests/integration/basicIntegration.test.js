/**
 * Basic Integration Test
 * Tests fundamental application setup and component integration
 */

const request = require('supertest');
const { createApp } = require('../../src/server/app');

describe('Basic Integration Tests', () => {
  let app;

  beforeAll(() => {
    app = createApp();
  });

  describe('Server Setup', () => {
    test('should start server successfully', () => {
      expect(app).toBeDefined();
    });

    test('should respond to health check', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('timestamp');
    });

    test('should respond to API info endpoint', async () => {
      const response = await request(app)
        .get('/api')
        .expect(200);

      expect(response.body).toHaveProperty('name', 'Pawthfinder API');
      expect(response.body).toHaveProperty('version', '1.0.0');
      expect(response.body).toHaveProperty('endpoints');
      expect(Array.isArray(response.body.endpoints)).toBe(true);
    });
  });

  describe('API Endpoints Availability', () => {
    test('should have ladder endpoint available', async () => {
      // Just check that the endpoint exists, not that it works perfectly
      const response = await request(app)
        .get('/api/ladder');
      
      // Should not be 404
      expect(response.status).not.toBe(404);
    });

    test('should have session endpoints available', async () => {
      const getResponse = await request(app)
        .get('/api/session/test-user');
      expect(getResponse.status).not.toBe(404);

      const postResponse = await request(app)
        .post('/api/session')
        .send({ userId: 'test-user' });
      expect(postResponse.status).not.toBe(404);
    });

    test('should have guess endpoint available', async () => {
      const response = await request(app)
        .post('/api/guess')
        .send({ userId: 'test-user', word: 'test' });
      expect(response.status).not.toBe(404);
    });

    test('should have hint endpoint available', async () => {
      const response = await request(app)
        .post('/api/hint')
        .send({ userId: 'test-user', index: 0 });
      expect(response.status).not.toBe(404);
    });

    test('should have leaderboard endpoint available', async () => {
      const response = await request(app)
        .get('/api/leaderboard');
      expect(response.status).not.toBe(404);
    });
  });

  describe('Error Handling', () => {
    test('should handle 404 for non-existent routes', async () => {
      await request(app)
        .get('/nonexistent')
        .expect(404);
    });

    test('should handle malformed JSON', async () => {
      const response = await request(app)
        .post('/api/session')
        .set('Content-Type', 'application/json')
        .send('invalid json');
      
      expect(response.status).toBe(400);
    });
  });
});