import request from 'supertest';
import express from 'express';
import { 
  errorHandler, 
  rateLimiter, 
  validateRequest, 
  requestIdMiddleware,
  requestLogger 
} from '../../src/server/middleware';

describe('Server Error Handling', () => {
  let app: express.Application;

  beforeEach(() => {
    app = express();
    app.use(express.json());
    app.use(requestIdMiddleware);
  });

  describe('Error Handler Middleware', () => {
    it('handles API errors with proper status codes', async () => {
      app.get('/test-api-error', (req, res, next) => {
        const error = {
          code: 'VALIDATION_ERROR',
          message: 'Invalid input provided',
          details: { field: 'email' }
        };
        next(error);
      });

      app.use(errorHandler);

      const response = await request(app)
        .get('/test-api-error')
        .expect(400);

      expect(response.body.error).toMatchObject({
        code: 'VALIDATION_ERROR',
        message: 'Invalid input provided',
        details: expect.objectContaining({
          field: 'email'
        })
      });

      expect(response.body.error.timestamp).toBeDefined();
      expect(response.body.error.requestId).toBeDefined();
    });

    it('handles validation errors', async () => {
      app.get('/test-validation-error', (req, res, next) => {
        const error = new Error('Validation failed') as any;
        error.name = 'ValidationError';
        error.errors = { email: 'Invalid email format' };
        next(error);
      });

      app.use(errorHandler);

      const response = await request(app)
        .get('/test-validation-error')
        .expect(400);

      expect(response.body.error).toMatchObject({
        code: 'VALIDATION_ERROR',
        message: 'Validation failed',
        details: expect.objectContaining({
          fields: { email: 'Invalid email format' }
        })
      });
    });

    it('handles Redis connection errors', async () => {
      app.get('/test-redis-error', (req, res, next) => {
        const error = new Error('Connection refused') as any;
        error.code = 'ECONNREFUSED';
        next(error);
      });

      app.use(errorHandler);

      const response = await request(app)
        .get('/test-redis-error')
        .expect(503);

      expect(response.body.error).toMatchObject({
        code: 'SERVICE_UNAVAILABLE',
        message: 'Database service temporarily unavailable',
        details: expect.objectContaining({
          service: 'redis'
        })
      });
    });

    it('handles timeout errors', async () => {
      app.get('/test-timeout-error', (req, res, next) => {
        const error = new Error('Request timeout') as any;
        error.code = 'ETIMEDOUT';
        error.timeout = 5000;
        next(error);
      });

      app.use(errorHandler);

      const response = await request(app)
        .get('/test-timeout-error')
        .expect(408);

      expect(response.body.error).toMatchObject({
        code: 'REQUEST_TIMEOUT',
        message: 'Request timed out',
        details: expect.objectContaining({
          timeout: 5000
        })
      });
    });

    it('handles HTTP errors', async () => {
      app.get('/test-http-error', (req, res, next) => {
        const error = new Error('Not found') as any;
        error.status = 404;
        next(error);
      });

      app.use(errorHandler);

      const response = await request(app)
        .get('/test-http-error')
        .expect(404);

      expect(response.body.error).toMatchObject({
        code: 'HTTP_ERROR',
        message: 'Not found'
      });
    });

    it('handles unexpected errors', async () => {
      app.get('/test-unexpected-error', (req, res, next) => {
        const error = new Error('Something went wrong');
        next(error);
      });

      app.use(errorHandler);

      const response = await request(app)
        .get('/test-unexpected-error')
        .expect(500);

      expect(response.body.error).toMatchObject({
        code: 'INTERNAL_SERVER_ERROR',
        message: 'An unexpected error occurred'
      });
    });

    it('includes stack trace in development mode', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'development';

      app.get('/test-dev-error', (req, res, next) => {
        const error = new Error('Development error');
        next(error);
      });

      app.use(errorHandler);

      const response = await request(app)
        .get('/test-dev-error')
        .expect(500);

      expect(response.body.error.details.stack).toBeDefined();
      expect(response.body.error.details.originalError).toBe('Development error');

      process.env.NODE_ENV = originalEnv;
    });

    it('excludes stack trace in production mode', async () => {
      const originalEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';

      app.get('/test-prod-error', (req, res, next) => {
        const error = new Error('Production error');
        next(error);
      });

      app.use(errorHandler);

      const response = await request(app)
        .get('/test-prod-error')
        .expect(500);

      expect(response.body.error.details.stack).toBeUndefined();
      expect(response.body.error.details.originalError).toBeUndefined();

      process.env.NODE_ENV = originalEnv;
    });
  });

  describe('Rate Limiter Middleware', () => {
    beforeEach(() => {
      app.use(rateLimiter);
      app.get('/test-rate-limit', (req, res) => {
        res.json({ success: true });
      });
      app.use(errorHandler);
    });

    it('allows requests within rate limit', async () => {
      await request(app)
        .get('/test-rate-limit')
        .expect(200);
    });

    it('blocks requests exceeding rate limit', async () => {
      // Make many requests quickly to exceed rate limit
      const requests = Array(101).fill(null).map(() => 
        request(app).get('/test-rate-limit')
      );

      const responses = await Promise.allSettled(requests);
      
      // Some requests should be rate limited
      const rateLimitedResponses = responses.filter(
        result => result.status === 'fulfilled' && result.value.status === 429
      );

      expect(rateLimitedResponses.length).toBeGreaterThan(0);
    }, 10000);
  });

  describe('Request Validation Middleware', () => {
    it('validates required body parameters', async () => {
      const validator = validateRequest({ body: true });
      
      app.post('/test-validation', validator, (req, res) => {
        res.json({ success: true });
      });
      app.use(errorHandler);

      await request(app)
        .post('/test-validation')
        .expect(400);

      const response = await request(app)
        .post('/test-validation')
        .send({})
        .expect(400);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('validates required path parameters', async () => {
      const validator = validateRequest({ params: ['id'] });
      
      app.get('/test-validation/:id?', validator, (req, res) => {
        res.json({ success: true });
      });
      app.use(errorHandler);

      const response = await request(app)
        .get('/test-validation/')
        .expect(400);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain("Parameter 'id' is required");
    });

    it('validates required query parameters', async () => {
      const validator = validateRequest({ query: ['search'] });
      
      app.get('/test-validation', validator, (req, res) => {
        res.json({ success: true });
      });
      app.use(errorHandler);

      const response = await request(app)
        .get('/test-validation')
        .expect(400);

      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.message).toContain("Query parameter 'search' is required");
    });

    it('passes validation with valid parameters', async () => {
      const validator = validateRequest({ 
        body: true, 
        params: ['id'], 
        query: ['search'] 
      });
      
      app.post('/test-validation/:id', validator, (req, res) => {
        res.json({ success: true });
      });

      await request(app)
        .post('/test-validation/123')
        .query({ search: 'test' })
        .send({ data: 'test' })
        .expect(200);
    });
  });

  describe('Request ID Middleware', () => {
    it('adds request ID to headers', async () => {
      app.get('/test-request-id', (req, res) => {
        res.json({ 
          requestId: req.headers['x-request-id'],
          responseHeader: res.getHeader('X-Request-ID')
        });
      });

      const response = await request(app)
        .get('/test-request-id')
        .expect(200);

      expect(response.body.requestId).toBeDefined();
      expect(response.body.responseHeader).toBeDefined();
      expect(response.headers['x-request-id']).toBeDefined();
    });

    it('uses provided request ID', async () => {
      const customRequestId = 'custom-request-id-123';
      
      app.get('/test-custom-request-id', (req, res) => {
        res.json({ requestId: req.headers['x-request-id'] });
      });

      const response = await request(app)
        .get('/test-custom-request-id')
        .set('X-Request-ID', customRequestId)
        .expect(200);

      expect(response.body.requestId).toBe(customRequestId);
    });
  });

  describe('Request Logger Middleware', () => {
    let consoleSpy: jest.SpyInstance;

    beforeEach(() => {
      consoleSpy = jest.spyOn(console, 'log').mockImplementation();
      app.use(requestLogger);
    });

    afterEach(() => {
      consoleSpy.mockRestore();
    });

    it('logs requests and responses', async () => {
      app.get('/test-logging', (req, res) => {
        res.json({ success: true });
      });

      await request(app)
        .get('/test-logging')
        .expect(200);

      expect(consoleSpy).toHaveBeenCalledWith(
        expect.stringMatching(/GET \/test-logging/)
      );
    });
  });
});