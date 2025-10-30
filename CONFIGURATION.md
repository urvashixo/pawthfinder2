# Pawthfinder Configuration Guide

## Overview

This guide covers all configuration aspects of the Pawthfinder application for different deployment environments.

## Environment Configuration

### Development Environment
```bash
# Install dependencies
npm install

# Start development server
npm run dev

# Run tests
npm run test:watch
```

### Production Environment
```bash
# Install production dependencies
npm ci --production

# Build application
npm run build

# Start production server
npm start
```

## Devvit Configuration

### devvit.json Settings
```json
{
  "name": "pawthfinder-devvit-game",
  "version": "1.0.0",
  "description": "A word ladder game for Reddit using Devvit",
  "main": "src/server/index.js",
  "permissions": [
    "redis",
    "network"
  ],
  "capabilities": [
    "webview"
  ],
  "webview": {
    "height": "tall"
  }
}
```

### Required Permissions
- **redis**: For session storage and leaderboards
- **network**: For external API calls (future Supabase integration)

### Capabilities
- **webview**: Enables React-based UI with tall height setting

## Environment Variables

### Required Variables
```bash
# Optional - for future Supabase integration
SUPABASE_URL=your_supabase_project_url
SUPABASE_ANON_KEY=your_supabase_anon_key
```

### Development Variables
```bash
# Development mode
NODE_ENV=development

# Debug logging
DEBUG=pawthfinder:*

# Test database
TEST_REDIS_URL=redis://localhost:6379/1
```

### Production Variables
```bash
# Production mode
NODE_ENV=production

# Error reporting
SENTRY_DSN=your_sentry_dsn

# Performance monitoring
NEW_RELIC_LICENSE_KEY=your_newrelic_key
```

## Redis Configuration

### Connection Settings
```javascript
// Default Redis configuration
const redisConfig = {
  host: 'localhost',
  port: 6379,
  db: 0,
  retryDelayOnFailover: 100,
  maxRetriesPerRequest: 3,
  lazyConnect: true
};
```

### Key Patterns
```bash
# Session data
session:{userId}

# Leaderboard
leaderboard

# Cached ladders
cache:ladder:{ladderId}

# Rate limiting
rate_limit:{userId}:{endpoint}
```

## API Configuration

### Rate Limiting
```javascript
const rateLimitConfig = {
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP'
};
```

### CORS Settings
```javascript
const corsConfig = {
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://reddit.com', 'https://*.reddit.com']
    : true,
  credentials: true,
  optionsSuccessStatus: 200
};
```

## Client Configuration

### Build Settings
```javascript
// webpack.config.js
module.exports = {
  mode: process.env.NODE_ENV || 'development',
  optimization: {
    splitChunks: {
      chunks: 'all',
      cacheGroups: {
        vendor: {
          test: /[\\/]node_modules[\\/]/,
          name: 'vendors',
          chunks: 'all',
        },
      },
    },
  },
};
```

### Performance Settings
```javascript
// Performance configuration
const performanceConfig = {
  // Component memoization
  enableMemoization: true,
  
  // API caching
  cacheTimeout: 5 * 60 * 1000, // 5 minutes
  
  // Bundle optimization
  enableCodeSplitting: true,
  
  // Metrics collection
  enableMetrics: process.env.NODE_ENV === 'production'
};
```

## Testing Configuration

### Jest Configuration
```javascript
// jest.config.js
module.exports = {
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/tests/setup.ts'],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
  },
  coverageThreshold: {
    global: {
      branches: 80,
      functions: 85,
      lines: 85,
      statements: 85
    }
  }
};
```

### Test Environment Variables
```bash
# Test configuration
NODE_ENV=test
JEST_TIMEOUT=10000
TEST_REDIS_URL=redis://localhost:6379/15
```

## Monitoring Configuration

### Logging Configuration
```javascript
const loggingConfig = {
  level: process.env.LOG_LEVEL || 'info',
  format: process.env.NODE_ENV === 'production' ? 'json' : 'simple',
  transports: [
    'console',
    ...(process.env.NODE_ENV === 'production' ? ['file'] : [])
  ]
};
```

### Health Check Configuration
```javascript
const healthCheckConfig = {
  endpoints: [
    '/health',
    '/api/health',
    '/metrics'
  ],
  checks: [
    'redis-connection',
    'api-endpoints',
    'memory-usage'
  ]
};
```

## Security Configuration

### Content Security Policy
```javascript
const cspConfig = {
  directives: {
    defaultSrc: ["'self'"],
    scriptSrc: ["'self'", "'unsafe-inline'"],
    styleSrc: ["'self'", "'unsafe-inline'"],
    imgSrc: ["'self'", "data:", "https:"],
    connectSrc: ["'self'", "https://api.reddit.com"]
  }
};
```

### Session Security
```javascript
const sessionConfig = {
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
};
```

## Deployment Checklist

### Pre-deployment
- [ ] Environment variables configured
- [ ] Redis connection tested
- [ ] All tests passing
- [ ] Build process successful
- [ ] Security review completed

### Post-deployment
- [ ] Health checks passing
- [ ] Error monitoring active
- [ ] Performance metrics collected
- [ ] User feedback monitored
- [ ] Backup procedures verified

## Troubleshooting

### Common Configuration Issues
1. **Redis Connection**: Verify Redis permissions in devvit.json
2. **Environment Variables**: Check variable names and values
3. **Build Failures**: Ensure all dependencies installed
4. **CORS Errors**: Verify origin configuration
5. **Rate Limiting**: Check rate limit thresholds

### Debug Commands
```bash
# Check configuration
devvit config list

# View logs
devvit logs --tail

# Test connection
devvit test

# Validate configuration
npm run validate:config
```