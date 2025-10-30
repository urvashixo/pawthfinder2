import { Request, Response, NextFunction } from 'express';
import { ApiError, ErrorResponse } from '../shared/types';

// Rate limiting store (in-memory for simplicity)
const rateLimitStore = new Map<string, { count: number; resetTime: number }>();

// Request logging middleware
export function requestLogger(req: Request, res: Response, next: NextFunction) {
  const start = Date.now();
  const { method, url, ip } = req;
  
  console.log(`[${new Date().toISOString()}] ${method} ${url} - ${ip}`);
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    console.log(`[${new Date().toISOString()}] ${method} ${url} - ${res.statusCode} (${duration}ms)`);
  });
  
  next();
}

// Rate limiting middleware
export function rateLimiter(req: Request, res: Response, next: NextFunction) {
  const clientId = req.ip || 'unknown';
  const now = Date.now();
  const windowMs = 60 * 1000; // 1 minute window
  const maxRequests = 100; // Max requests per window
  
  const clientData = rateLimitStore.get(clientId);
  
  if (!clientData || now > clientData.resetTime) {
    // Reset or initialize rate limit data
    rateLimitStore.set(clientId, {
      count: 1,
      resetTime: now + windowMs
    });
    next();
    return;
  }
  
  if (clientData.count >= maxRequests) {
    const error: ApiError = {
      code: 'RATE_LIMIT_EXCEEDED',
      message: 'Too many requests. Please try again later.',
      details: {
        resetTime: clientData.resetTime,
        maxRequests,
        windowMs
      }
    };
    
    res.status(429).json({ error });
    return;
  }
  
  // Increment request count
  clientData.count++;
  rateLimitStore.set(clientId, clientData);
  
  next();
}

// Request validation middleware factory
export function validateRequest(schema: any) {
  return (req: Request, res: Response, next: NextFunction) => {
    try {
      // Basic validation - in a real app you'd use a library like Joi or Zod
      if (schema.body && (!req.body || Object.keys(req.body).length === 0)) {
        throw new Error('Request body is required');
      }
      
      if (schema.params) {
        for (const param of schema.params) {
          if (!req.params[param] || req.params[param].trim() === '') {
            throw new Error(`Parameter '${param}' is required`);
          }
        }
      }
      
      if (schema.query) {
        for (const query of schema.query) {
          if (!req.query[query]) {
            throw new Error(`Query parameter '${query}' is required`);
          }
        }
      }
      
      next();
    } catch (error) {
      const apiError: ApiError = {
        code: 'VALIDATION_ERROR',
        message: error instanceof Error ? error.message : 'Validation failed',
        details: { schema }
      };
      
      res.status(400).json({ error: apiError });
    }
  };
}

// Error handling middleware
export function errorHandler(
  error: any,
  req: Request,
  res: Response,
  next: NextFunction
) {
  const timestamp = new Date().toISOString();
  const requestId = req.headers['x-request-id'] || 'unknown';
  
  console.error(`[ERROR] ${timestamp} [${requestId}] ${req.method} ${req.url}:`, {
    error: error.message,
    stack: error.stack,
    body: req.body,
    params: req.params,
    query: req.query
  });
  
  // Handle known API errors
  if (error.code && error.message) {
    const statusCode = getStatusCodeForError(error.code);
    const errorResponse: ErrorResponse = { 
      error: {
        ...error,
        timestamp,
        requestId
      }
    };
    res.status(statusCode).json(errorResponse);
    return;
  }
  
  // Handle validation errors
  if (error.name === 'ValidationError') {
    const apiError: ApiError = {
      code: 'VALIDATION_ERROR',
      message: error.message || 'Validation failed',
      details: { 
        fields: error.errors || {},
        timestamp,
        requestId
      }
    };
    res.status(400).json({ error: apiError });
    return;
  }
  
  // Handle Redis connection errors
  if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
    const apiError: ApiError = {
      code: 'SERVICE_UNAVAILABLE',
      message: 'Database service temporarily unavailable',
      details: { 
        service: 'redis',
        timestamp,
        requestId
      }
    };
    res.status(503).json({ error: apiError });
    return;
  }
  
  // Handle timeout errors
  if (error.code === 'ETIMEDOUT' || error.timeout) {
    const apiError: ApiError = {
      code: 'REQUEST_TIMEOUT',
      message: 'Request timed out',
      details: { 
        timeout: error.timeout || 'unknown',
        timestamp,
        requestId
      }
    };
    res.status(408).json({ error: apiError });
    return;
  }
  
  // Handle Express/HTTP errors
  if (error.status || error.statusCode) {
    const statusCode = error.status || error.statusCode;
    const apiError: ApiError = {
      code: 'HTTP_ERROR',
      message: error.message || 'An error occurred',
      details: { 
        originalError: error.name,
        timestamp,
        requestId
      }
    };
    res.status(statusCode).json({ error: apiError });
    return;
  }
  
  // Handle unexpected errors
  const apiError: ApiError = {
    code: 'INTERNAL_SERVER_ERROR',
    message: 'An unexpected error occurred',
    details: {
      timestamp,
      requestId,
      ...(process.env.NODE_ENV === 'development' ? { 
        stack: error.stack,
        originalError: error.message 
      } : {})
    }
  };
  
  res.status(500).json({ error: apiError });
}

// Helper function to map error codes to HTTP status codes
function getStatusCodeForError(errorCode: string): number {
  const statusMap: Record<string, number> = {
    'VALIDATION_ERROR': 400,
    'NOT_FOUND': 404,
    'UNAUTHORIZED': 401,
    'FORBIDDEN': 403,
    'REQUEST_TIMEOUT': 408,
    'RATE_LIMIT_EXCEEDED': 429,
    'INTERNAL_SERVER_ERROR': 500,
    'SERVICE_UNAVAILABLE': 503
  };
  
  return statusMap[errorCode] || 500;
}

// Request ID middleware for error tracking
export function requestIdMiddleware(req: Request, res: Response, next: NextFunction) {
  const requestId = req.headers['x-request-id'] || 
    `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  req.headers['x-request-id'] = requestId as string;
  res.setHeader('X-Request-ID', requestId);
  
  next();
}

// Graceful shutdown handler
export function createGracefulShutdown(server: any) {
  const shutdown = (signal: string) => {
    console.log(`Received ${signal}. Starting graceful shutdown...`);
    
    server.close((err: any) => {
      if (err) {
        console.error('Error during server shutdown:', err);
        process.exit(1);
      }
      
      console.log('Server closed successfully');
      process.exit(0);
    });
    
    // Force shutdown after 10 seconds
    setTimeout(() => {
      console.error('Forced shutdown after timeout');
      process.exit(1);
    }, 10000);
  };
  
  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

// Async error wrapper for route handlers
export function asyncHandler(fn: Function) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(fn(req, res, next)).catch(next);
  };
}