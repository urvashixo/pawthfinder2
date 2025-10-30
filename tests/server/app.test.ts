import request from 'supertest';
import { createApp } from '../../src/server/app';

describe('Server API Foundation', () => {
  const app = createApp();

  describe('Health Check', () => {
    it('should return health status', async () => {
      const response = await request(app)
        .get('/health')
        .expect(200);

      expect(response.body).toHaveProperty('status', 'ok');
      expect(response.body).toHaveProperty('timestamp');
    });
  });

  describe('API Info', () => {
    it('should return API information', async () => {
      const response = await request(app)
        .get('/api')
        .expect(200);

      expect(response.body).toHaveProperty('name', 'Pawthfinder API');
      expect(response.body).toHaveProperty('version', '1.0.0');
      expect(response.body).toHaveProperty('endpoints');
      expect(Array.isArray(response.body.endpoints)).toBe(true);
    });
  });

  describe('Rate Limiting', () => {
    it('should allow requests within rate limit', async () => {
      // Make a few requests that should be allowed
      for (let i = 0; i < 5; i++) {
        await request(app)
          .get('/health')
          .expect(200);
      }
    });

    it('should handle validation errors', async () => {
      const response = await request(app)
        .post('/api/session') // Missing required body
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('code', 'VALIDATION_ERROR');
    });
  });

  describe('Error Handling', () => {
    it('should handle 404 errors', async () => {
      await request(app)
        .get('/nonexistent')
        .expect(404);
    });

    it('should return proper error format', async () => {
      const response = await request(app)
        .post('/api/hint') // Missing body
        .expect(400);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('code');
      expect(response.body.error).toHaveProperty('message');
    });
  });

  describe('Placeholder Endpoints', () => {
    it('should respond to ladder endpoint with context missing error', async () => {
      const response = await request(app)
        .get('/api/ladder')
        .expect(500);

      expect(response.body).toHaveProperty('error');
      expect(response.body.error).toHaveProperty('code', 'CONTEXT_MISSING');
    });

    it('should respond to session GET endpoint', async () => {
      const response = await request(app)
        .get('/api/session/test-user')
        .expect(200);

      expect(response.body).toHaveProperty('message');
      expect(response.body).toHaveProperty('userId', 'test-user');
    });

    it('should respond to session POST endpoint', async () => {
      const response = await request(app)
        .post('/api/session')
        .send({ userId: 'test-user' })
        .expect(200);

      expect(response.body).toHaveProperty('message');
    });

    it('should respond to guess endpoint', async () => {
      const response = await request(app)
        .post('/api/guess')
        .send({ userId: 'test-user', word: 'test' })
        .expect(200);

      expect(response.body).toHaveProperty('message');
    });

    it('should respond to hint endpoint', async () => {
      const response = await request(app)
        .post('/api/hint')
        .send({ userId: 'test-user', index: 0 })
        .expect(200);

      expect(response.body).toHaveProperty('message');
    });

    it('should respond to leaderboard endpoint', async () => {
      const response = await request(app)
        .get('/api/leaderboard')
        .expect(200);

      expect(response.body).toHaveProperty('message');
    });
  });
});