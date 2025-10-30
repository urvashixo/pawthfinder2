# Pawthfinder API Examples and Testing Guide

This document provides comprehensive examples and testing scenarios for the Pawthfinder word ladder game API.

## Quick Start

1. **Start the server:**
   ```bash
   npm run build
   npm start
   ```

2. **Test basic connectivity:**
   ```bash
   curl http://localhost:3000/health
   ```

## API Overview

The Pawthfinder API provides endpoints for managing word ladder games, player sessions, and leaderboards. In development mode, it uses rich mock data for testing.

### Base URL
```
http://localhost:3000/api
```

### Available Endpoints
- `GET /api` - API information and endpoint list
- `GET /api/examples` - Example data and demo scenarios
- `GET /api/ladder` - Get current word ladder
- `GET /api/session/:userId` - Get player session
- `POST /api/session` - Create/update player session
- `POST /api/guess` - Submit word guess
- `POST /api/hint` - Request hint
- `GET /api/leaderboard` - Get leaderboard
- `POST /api/leaderboard` - Add score to leaderboard

## Example Data Overview

### Mock Ladders
The system includes 6 pre-configured word ladders:

```bash
curl http://localhost:3000/api/examples/ladders
```

**Available Ladders:**
- `daily-001`: CAT → DOG (medium difficulty)
- `easy-001`: RUN → SIT (easy difficulty)  
- `medium-001`: LOVE → HATE (medium difficulty)
- `hard-001`: COLD → WARM (hard difficulty)
- `animals-001`: FISH → BIRD (medium difficulty)
- `colors-001`: BLUE → PINK (medium difficulty)

### Mock Sessions
Pre-configured game sessions for testing:

```bash
curl http://localhost:3000/api/examples/sessions
```

**Available Sessions:**
- `demo-user-1`: Playing daily-001 (3/3 words, score: 285)
- `demo-user-2`: Completed easy-001 (10/10 words, score: 820)
- `demo-user-3`: Playing medium-001 (3/3 words, score: 190)

### Mock Leaderboard
10 players with varying scores and performance:

```bash
curl http://localhost:3000/api/examples/leaderboard
```

**Top Players:**
- `champion-player`: 950 points (perfect game, 0 hints)
- `speed-runner`: 890 points (perfect game, 2 hints)
- `word-master`: 850 points (15 attempts, 1 hint)

## Complete Testing Scenarios

### 1. Basic Game Flow Test

**Step 1: Get a word ladder**
```bash
curl http://localhost:3000/api/ladder
```

**Expected Response:**
```json
{
  "ladder": {
    "id": "daily-001",
    "startWord": "CAT",
    "endWord": "DOG",
    "words": ["BAT", "BAD", "BED", "BID", "BIG", "BOG", "COG", "COD", "ROD", "LOG"],
    "hints": [...],
    "difficulty": "medium"
  }
}
```

**Step 2: Get player session**
```bash
curl http://localhost:3000/api/session/demo-user-1
```

**Expected Response:**
```json
{
  "session": {
    "userId": "demo-user-1",
    "ladderId": "daily-001",
    "guesses": [
      {"index": 0, "word": "BAT", "correct": true, "attempts": 1, "hintsUsed": 0},
      {"index": 1, "word": "BAD", "correct": true, "attempts": 2, "hintsUsed": 1},
      {"index": 2, "word": "BED", "correct": true, "attempts": 1, "hintsUsed": 0}
    ],
    "totalScore": 285,
    "startedAt": 1730047551088
  }
}
```

**Step 3: Submit a guess**
```bash
curl -X POST http://localhost:3000/api/guess \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user",
    "ladderId": "daily-001",
    "wordIndex": 0,
    "guess": "BAT"
  }'
```

**Step 4: Request a hint**
```bash
curl -X POST http://localhost:3000/api/hint \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user",
    "ladderId": "daily-001",
    "wordIndex": 1
  }'
```

### 2. Leaderboard Testing

**Get current leaderboard:**
```bash
curl http://localhost:3000/api/leaderboard
```

**Get leaderboard with limit:**
```bash
curl "http://localhost:3000/api/leaderboard?limit=5"
```

**Get player rank:**
```bash
curl http://localhost:3000/api/leaderboard/rank/demo-user-2
```

**Add score to leaderboard:**
```bash
curl -X POST http://localhost:3000/api/leaderboard \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "new-player",
    "score": 750,
    "completedAt": 1730047551088,
    "perfectGame": false,
    "hintsUsed": 3,
    "totalAttempts": 18
  }'
```

### 3. Session Management Testing

**Create new session:**
```bash
curl -X POST http://localhost:3000/api/session \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "new-user",
    "ladderId": "easy-001"
  }'
```

**Update existing session:**
```bash
curl -X POST http://localhost:3000/api/session \
  -H "Content-Type: application/json" \
  -d '{
    "session": {
      "userId": "demo-user-1",
      "ladderId": "daily-001",
      "guesses": [
        {"index": 0, "word": "BAT", "correct": true, "attempts": 1, "hintsUsed": 0}
      ],
      "totalScore": 100,
      "startedAt": 1730047551088
    }
  }'
```

### 4. Demo Game Scenario

**Get complete demo game:**
```bash
curl http://localhost:3000/api/examples/demo-game
```

This returns a complete game scenario showing:
- Full ladder configuration (RUN → SIT)
- Complete session with all guesses
- Game flow steps
- Final scoring

### 5. Error Handling Tests

**Invalid user ID:**
```bash
curl http://localhost:3000/api/session/invalid-user
# Expected: 404 NOT_FOUND
```

**Invalid guess:**
```bash
curl -X POST http://localhost:3000/api/guess \
  -H "Content-Type: application/json" \
  -d '{
    "userId": "test-user",
    "ladderId": "daily-001",
    "wordIndex": 0,
    "guess": "INVALID"
  }'
# Expected: 400 INVALID_GUESS
```

**Missing required fields:**
```bash
curl -X POST http://localhost:3000/api/session \
  -H "Content-Type: application/json" \
  -d '{}'
# Expected: 400 INVALID_REQUEST
```

## Performance Testing

### Load Testing Example
```bash
# Test multiple concurrent requests
for i in {1..10}; do
  curl http://localhost:3000/api/ladder &
done
wait
```

### Response Time Testing
```bash
# Measure response time
time curl http://localhost:3000/api/leaderboard
```

## Development Features

### Mock Data Reset
```bash
curl -X POST http://localhost:3000/api/examples/reset
```

### Health Check
```bash
curl http://localhost:3000/health
```

### API Information
```bash
curl http://localhost:3000/api
```

## Testing with Different User IDs

The system supports various user ID formats:
- `demo-user-1` (with hyphens)
- `test_user_123` (with underscores)
- `player001` (alphanumeric)

**Examples:**
```bash
curl http://localhost:3000/api/session/demo-user-1
curl http://localhost:3000/api/session/demo-user-2
curl http://localhost:3000/api/session/demo-user-3
```

## Scoring System Examples

The scoring system rewards:
- **Speed**: Fewer attempts = higher score
- **Efficiency**: Fewer hints = bonus points
- **Completion**: Perfect games get multipliers

**Score Calculation:**
- Base score: 100 points per correct word
- Attempt penalty: -10 points per extra attempt
- Hint penalty: -5 points per hint used
- Perfect game bonus: +50 points
- Speed bonus: Up to +20 points for fast completion

## Integration Testing

### Full Game Simulation
```bash
# 1. Start new game
curl -X POST http://localhost:3000/api/session \
  -H "Content-Type: application/json" \
  -d '{"userId": "integration-test", "ladderId": "easy-001"}'

# 2. Get ladder
curl http://localhost:3000/api/ladder

# 3. Make guesses
curl -X POST http://localhost:3000/api/guess \
  -H "Content-Type: application/json" \
  -d '{"userId": "integration-test", "ladderId": "easy-001", "wordIndex": 0, "guess": "SUN"}'

# 4. Get hint if needed
curl -X POST http://localhost:3000/api/hint \
  -H "Content-Type: application/json" \
  -d '{"userId": "integration-test", "ladderId": "easy-001", "wordIndex": 1}'

# 5. Check session progress
curl http://localhost:3000/api/session/integration-test

# 6. Submit final score
curl -X POST http://localhost:3000/api/leaderboard \
  -H "Content-Type: application/json" \
  -d '{"userId": "integration-test", "score": 800, "completedAt": 1730047551088, "perfectGame": true, "hintsUsed": 1, "totalAttempts": 10}'
```

## Troubleshooting

### Common Issues

1. **Server not starting:**
   ```bash
   # Check if port 3000 is in use
   netstat -an | grep 3000
   
   # Kill existing processes
   pkill -f "node.*server.js"
   ```

2. **TypeScript compilation errors:**
   ```bash
   # Clean and rebuild
   rm -rf dist/
   npx tsc
   ```

3. **Mock data not loading:**
   - Ensure all mock data files exist in `src/server/data/`
   - Check console logs for import errors
   - Verify function exports in mock data files

### Debug Mode

Enable detailed logging by setting environment variable:
```bash
DEBUG=pawthfinder:* npm start
```

## Next Steps

1. **Add more test scenarios** for edge cases
2. **Implement automated testing** with Jest
3. **Add performance benchmarks** 
4. **Create client-side examples** with React components
5. **Add WebSocket support** for real-time updates

---

*This document is automatically updated as new features are added to the Pawthfinder API.*