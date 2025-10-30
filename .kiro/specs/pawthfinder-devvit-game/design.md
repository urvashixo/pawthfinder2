# Design Document

## Overview

Pawthfinder is a Devvit Web application that provides an interactive word ladder game experience embedded within Reddit posts. The system follows a client-server architecture where the React frontend handles user interactions and game display, while the Node.js backend manages game logic, scoring, and data persistence using Redis.

The application leverages Devvit's native capabilities for seamless Reddit integration, with Redis serving as both the session store and leaderboard system. The design prioritizes real-time feedback, progressive scoring, and persistent game state.

## Architecture

### High-Level Architecture

```mermaid
graph TB
    A[Reddit Post] --> B[Devvit React Client]
    B --> C[Express Server API]
    C --> D[Redis Cache/Storage]
    C --> E[Supabase Integration Point]
    
    subgraph "Client Layer"
        B --> F[GameBoard Component]
        B --> G[GuessInput Component]
        B --> H[HintButton Component]
        B --> I[Leaderboard Component]
    end
    
    subgraph "Server Layer"
        C --> J[Ladder API]
        C --> K[Guess API]
        C --> L[Hint API]
        C --> M[Leaderboard API]
        C --> N[Session API]
    end
    
    subgraph "Data Layer"
        D --> O[Session Data]
        D --> P[Leaderboard Scores]
        D --> Q[Cached Ladders]
    end
```

### Component Architecture

The system is organized into three main layers:

1. **Client Layer**: React components handling UI and user interactions
2. **Server Layer**: Express.js API endpoints managing game logic
3. **Data Layer**: Redis-based persistence and caching

## Components and Interfaces

### Client Components

#### GameBoard Component
- **Purpose**: Main game interface displaying the word ladder
- **Props**: `ladder` (current game data), `guesses` (player progress), `onGuess` (guess handler)
- **State**: Current game state, visual feedback for correct/incorrect guesses
- **Responsibilities**: 
  - Render start/end words and intermediate slots
  - Display guess feedback and scoring information
  - Coordinate between child components

#### GuessInput Component
- **Purpose**: Input interface for word guesses
- **Props**: `index` (word position), `onGuess` (guess callback), `onHint` (hint callback)
- **State**: Current input value, validation state
- **Responsibilities**:
  - Handle user input and validation
  - Trigger guess submissions
  - Provide hint request interface

#### HintButton Component
- **Purpose**: Hint request interface with progressive disclosure
- **Props**: `index` (word position), `hintsUsed` (current hint count), `onHint` (hint callback)
- **State**: Available hint types, hint display state
- **Responsibilities**:
  - Display available hint options
  - Track hint usage per word
  - Show hint content when requested

#### Leaderboard Component
- **Purpose**: Display top scores and player rankings
- **Props**: `scores` (leaderboard data), `currentPlayer` (user context)
- **State**: Leaderboard display mode, pagination
- **Responsibilities**:
  - Fetch and display leaderboard data
  - Highlight current player position
  - Handle leaderboard refresh

### Server API Endpoints

#### /api/ladder
- **Method**: GET
- **Purpose**: Retrieve current word ladder data
- **Response**: Ladder object with start/end words and metadata
- **Caching**: Redis cache with daily expiration

#### /api/guess
- **Method**: POST
- **Purpose**: Process word guesses and provide feedback
- **Request**: `{ userId, ladderId, index, word }`
- **Response**: `{ correct, similarity, score, attempts }`
- **Side Effects**: Update session data, calculate running score

#### /api/hint
- **Method**: POST
- **Purpose**: Provide progressive hints for specific word positions
- **Request**: `{ userId, ladderId, index, hintLevel }`
- **Response**: `{ level, type, text, pointsDeducted }`
- **Logic**: Return first letter (level 1), length (level 2), or definition (level 3)

#### /api/leaderboard
- **Method**: GET
- **Purpose**: Retrieve top scores and rankings
- **Response**: Array of `{ userId, score, rank, completedAt }`
- **Data Source**: Redis sorted set with score-based ranking

#### /api/session
- **Method**: GET/POST
- **Purpose**: Manage player session data and game state
- **Functionality**: Save/restore progress, track attempts and hints

## Data Models

### Game Session Model
```javascript
{
  userId: string,
  ladderId: string,
  guesses: [
    {
      index: number,
      word: string,
      correct: boolean,
      attempts: number,
      hintsUsed: number
    }
  ],
  totalScore: number,
  startedAt: timestamp,
  completedAt: timestamp
}
```

### Ladder Model
```javascript
{
  id: string,
  startWord: string,
  endWord: string,
  words: [string], // 10 intermediate words
  hints: [
    {
      firstLetter: string,
      length: number,
      definition: string
    }
  ],
  difficulty: string,
  createdAt: timestamp
}
```

### Leaderboard Entry Model
```javascript
{
  userId: string,
  score: number,
  completedAt: timestamp,
  perfectGame: boolean,
  hintsUsed: number,
  totalAttempts: number
}
```

### Redis Data Structure

#### Session Storage
- **Key Pattern**: `session:<userId>`
- **Type**: Hash
- **Fields**: `guesses`, `hints_used_<index>`, `attempts_<index>`, `total_score`, `started_at`

#### Leaderboard Storage
- **Key**: `leaderboard`
- **Type**: Sorted Set
- **Score**: Player's game score
- **Member**: `userId:timestamp` for uniqueness

#### Cache Storage
- **Key Pattern**: `cache:ladder:<id>`
- **Type**: String (JSON)
- **TTL**: 24 hours for daily ladders

## Error Handling

### Client-Side Error Handling
- **Network Errors**: Retry mechanism with exponential backoff
- **Validation Errors**: Real-time input validation with user feedback
- **State Errors**: Graceful degradation with local state recovery

### Server-Side Error Handling
- **Redis Connection Errors**: Fallback to in-memory session storage
- **Invalid Requests**: Structured error responses with appropriate HTTP codes
- **Rate Limiting**: Implement per-user request throttling

### Error Response Format
```javascript
{
  error: {
    code: string,
    message: string,
    details: object
  }
}
```

## Testing Strategy

### Unit Testing
- **Client Components**: Jest + React Testing Library
  - Component rendering and prop handling
  - User interaction simulation
  - State management validation
- **Server Logic**: Jest + Supertest
  - API endpoint functionality
  - Scoring algorithm accuracy
  - Redis integration testing

### Integration Testing
- **API Integration**: End-to-end API workflow testing
- **Redis Integration**: Data persistence and retrieval validation
- **Game Flow**: Complete game session testing

### Performance Testing
- **Load Testing**: Concurrent user simulation
- **Redis Performance**: Cache hit rates and response times
- **Client Performance**: React component rendering optimization

### Test Data Management
- **Mock Ladders**: Predefined test word ladders
- **User Sessions**: Simulated player progress states
- **Scoring Scenarios**: Edge cases for scoring algorithm

## Scoring Algorithm Design

### Base Scoring Logic
```javascript
function calculateWordScore(attempts, hintsUsed) {
  let baseScore = 0;
  
  if (attempts === 1) baseScore = 100;
  else if (attempts <= 3) baseScore = 80;
  else baseScore = 60;
  
  const hintPenalty = hintsUsed * 20;
  return Math.max(baseScore - hintPenalty, 0);
}

function calculateGameScore(words, allCorrect, perfectGame) {
  let totalScore = words.reduce((sum, word) => 
    sum + calculateWordScore(word.attempts, word.hintsUsed), 0);
  
  if (allCorrect) totalScore += 500;
  if (perfectGame) totalScore += 1000;
  
  return Math.max(totalScore, 0);
}
```

### Hint System Design
- **Progressive Disclosure**: Hints become more revealing with each level
- **Cost Structure**: Each hint costs 20 points regardless of level
- **Tracking**: Per-word hint usage stored in session data
- **Limits**: Maximum 3 hints per word (first letter, length, definition)

## Security Considerations

### Input Validation
- **Word Validation**: Sanitize and validate all word inputs
- **Session Security**: Validate user sessions and prevent tampering
- **Rate Limiting**: Prevent abuse through request throttling

### Data Protection
- **Redis Security**: Secure Redis connection and access patterns
- **User Privacy**: Minimal data collection, no PII storage
- **Session Management**: Secure session token handling

## Performance Optimization

### Client Optimization
- **Component Memoization**: React.memo for expensive components
- **State Management**: Efficient state updates and re-renders
- **Bundle Optimization**: Code splitting and lazy loading

### Server Optimization
- **Redis Caching**: Aggressive caching of ladder data
- **Connection Pooling**: Efficient Redis connection management
- **Response Compression**: Gzip compression for API responses

### Monitoring and Metrics
- **Performance Metrics**: Response times, error rates, user engagement
- **Redis Metrics**: Cache hit rates, memory usage, connection health
- **User Analytics**: Game completion rates, hint usage patterns