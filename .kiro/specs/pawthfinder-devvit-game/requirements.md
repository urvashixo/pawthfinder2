# Requirements Document

## Introduction

Pawthfinder is a Devvit Web game embedded inside Reddit posts where players complete word ladders by connecting two words through 10 intermediate steps. Players guess missing words with the help of hints and receive synonym-based closeness feedback. The game features a comprehensive scoring system that rewards accuracy and penalizes hint usage, with scores stored in a Redis leaderboard.

## Requirements

### Requirement 1

**User Story:** As a Reddit user, I want to play a word ladder game embedded in a Reddit post, so that I can enjoy an interactive gaming experience without leaving Reddit.

#### Acceptance Criteria

1. WHEN a user opens a Reddit post containing Pawthfinder THEN the system SHALL display a React-based web game interface
2. WHEN the game loads THEN the system SHALL show the starting word, ending word, and 10 empty slots for intermediate words
3. WHEN the game initializes THEN the system SHALL fetch the daily word ladder from the server API

### Requirement 2

**User Story:** As a player, I want to guess intermediate words in the ladder, so that I can progress toward connecting the start and end words.

#### Acceptance Criteria

1. WHEN a player enters a guess for any position THEN the system SHALL validate if the word is correct for that position
2. WHEN a guess is correct THEN the system SHALL fill the position and award points based on attempt count
3. WHEN a guess is incorrect THEN the system SHALL provide synonym-based closeness feedback and deduct 10 points
4. WHEN a player makes multiple attempts THEN the system SHALL track attempt count and adjust scoring accordingly
5. WHEN all 10 words are correctly guessed THEN the system SHALL award a 500-point completion bonus

### Requirement 3

**User Story:** As a player, I want to use hints when I'm stuck on a word, so that I can progress through difficult parts of the ladder.

#### Acceptance Criteria

1. WHEN a player requests a hint for a word THEN the system SHALL provide the first available hint type (first letter, length, or definition)
2. WHEN a first letter hint is used THEN the system SHALL display the starting letter and deduct 20 points
3. WHEN a word length hint is used THEN the system SHALL display the number of letters and deduct 20 points
4. WHEN a definition hint is used THEN the system SHALL display a synonym or definition and deduct 20 points
5. WHEN a hint is used THEN the system SHALL track hint usage in the player's session data

### Requirement 4

**User Story:** As a player, I want to see my score calculated based on my performance, so that I can understand how well I played.

#### Acceptance Criteria

1. WHEN a word is guessed correctly on the first try THEN the system SHALL award 100 points
2. WHEN a word is guessed correctly in 2-3 tries THEN the system SHALL award 80 points
3. WHEN a word is guessed correctly after more than 3 tries THEN the system SHALL award 60 points
4. WHEN a hint is used THEN the system SHALL deduct 20 points from the total score
5. WHEN an incorrect guess is made THEN the system SHALL deduct 10 points from the total score
6. WHEN all words are guessed without hints or mistakes THEN the system SHALL award a 1000-point perfect bonus
7. WHEN the final score is calculated THEN the system SHALL ensure the minimum score is 0

### Requirement 5

**User Story:** As a player, I want to see how I rank against other players, so that I can compete and track my performance.

#### Acceptance Criteria

1. WHEN a game is completed THEN the system SHALL store the player's score in the Redis leaderboard
2. WHEN a player views the leaderboard THEN the system SHALL display top scores in descending order
3. WHEN leaderboard data is requested THEN the system SHALL retrieve scores from Redis sorted set
4. WHEN a player's session ends THEN the system SHALL persist their progress and score data in Redis

### Requirement 6

**User Story:** As a player, I want my game progress to be saved, so that I can continue playing if I refresh or return later.

#### Acceptance Criteria

1. WHEN a player makes a guess THEN the system SHALL store the guess and attempt count in Redis session data
2. WHEN a player uses a hint THEN the system SHALL store hint usage in Redis session data
3. WHEN a player returns to the game THEN the system SHALL restore their progress from Redis session data
4. WHEN session data is stored THEN the system SHALL use the format `session:<userId>` as the Redis key

### Requirement 7

**User Story:** As a developer, I want the game to be built using Devvit-native technologies, so that it integrates seamlessly with Reddit's platform.

#### Acceptance Criteria

1. WHEN the application is deployed THEN the system SHALL use Devvit's React client framework for the frontend
2. WHEN server-side logic is needed THEN the system SHALL use Node.js with @devvit/server SDK
3. WHEN data persistence is required THEN the system SHALL use Devvit's Redis capability
4. WHEN the application is configured THEN the system SHALL use devvit.json with proper permissions for Redis and network access
5. WHEN environment variables are needed THEN the system SHALL support SUPABASE_URL and SUPABASE_ANON_KEY placeholders for future integration