# Pawthfinder Server API

This directory contains the server-side implementation of the Pawthfinder word ladder game.

## Architecture

The server is built using Express.js with Devvit integration and includes:

- **Express Application** (`app.ts`): Main application setup with middleware
- **Middleware** (`middleware.ts`): Request logging, rate limiting, validation, and error handling
- **Routes** (`routes/`): API endpoint implementations
- **Devvit Integration** (`devvit.ts`): Devvit-specific configuration and setup
- **Redis Integration** (`redis.ts`): Data persistence and caching

## API Endpoints

### Health Check
- `GET /health` - Returns server health status

### API Information
- `GET /api` - Returns API information and available endpoints

### Game Endpoints (Placeholders)
- `GET /api/ladder` - Get current word ladder
- `GET /api/session/:userId` - Get player session
- `POST /api/session` - Save player session
- `POST /api/guess` - Submit word guess
- `POST /api/hint` - Request hint
- `GET /api/leaderboard` - Get leaderboard

## Middleware Features

### Request Logging
All requests are logged with timestamp, method, URL, IP, status code, and response time.

### Rate Limiting
- 100 requests per minute per IP address
- Returns 429 status code when limit exceeded
- In-memory storage (will be replaced with Redis in production)

### Request Validation
- Validates required parameters, query strings, and request bodies
- Returns structured error responses for validation failures

### Error Handling
- Centralized error handling with structured error responses
- Maps error codes to appropriate HTTP status codes
- Development vs production error details

## Usage

```typescript
import { createApp, setupDevvitServer } from './server';

// For testing
const app = createApp();

// For Devvit integration
const devvitApp = setupDevvitServer();
```

## Testing

Run the server tests:
```bash
npm test -- tests/server/app.test.ts
```

The test suite covers:
- Health check endpoint
- API information endpoint
- Rate limiting functionality
- Request validation
- Error handling
- All placeholder endpoints