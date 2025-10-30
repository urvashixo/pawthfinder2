// Core Data Models

export interface GameSession {
  userId: string;
  ladderId: string;
  guesses: GuessEntry[];
  totalScore: number;
  startedAt: number;
  completedAt?: number;
}

export interface GuessEntry {
  index: number;
  word: string;
  correct: boolean;
  attempts: number;
  hintsUsed: number;
}

export interface Ladder {
  id: string;
  startWord: string;
  endWord: string;
  words: string[]; // Words to be guessed
  difficulty: number;
  createdAt: string;
}



export interface LeaderboardEntry {
  userId: string;
  score: number;
  completedAt: number;
  perfectGame: boolean;
  hintsUsed: number;
  totalAttempts: number;
}

// API Request/Response Types

export interface GuessRequest {
  userId: string;
  ladderId: string;
  index: number;
  word: string;
}

export interface GuessResponse {
  correct: boolean;
  similarity: number;
  score: number;
  attempts: number;
}

export interface HintRequest {
  userId: string;
  ladderId: string;
  index: number;
  hintLevel: number;
}

export interface HintResponse {
  level: number;
  type: HintType;
  text: string;
  pointsDeducted: number;
}

export interface SessionRequest {
  userId: string;
  ladderId?: string;
  session?: GameSession; // For session updates
}

export interface SessionResponse {
  session: GameSession;
}

export interface LeaderboardResponse {
  entries: LeaderboardEntry[];
  currentPlayerRank?: number;
}

export interface LadderResponse {
  ladder: Ladder;
}

// Error Response Types
export interface ApiError {
  code: string;
  message: string;
  details?: any;
}

export interface ErrorResponse {
  error: ApiError;
}

// Enums and Constants
export enum HintType {
  FIRST_LETTER = 'first_letter',
  LENGTH = 'length',
  DEFINITION = 'definition'
}

export enum ScoreType {
  FIRST_TRY = 'first_try',
  SECOND_THIRD_TRY = 'second_third_try',
  MULTIPLE_TRIES = 'multiple_tries'
}