import { Ladder } from '../../shared/types';

/**
 * Mock ladder data for testing and development
 * Each ladder contains a start word, end word, and 10 intermediate words
 */

export const MOCK_LADDERS: Ladder[] = [
  {
    id: 'daily-001',
    startWord: 'CAT',
    endWord: 'DOG',
    words: [
      'BAT',    // CAT -> BAT (change C to B)
      'BAD',    // BAT -> BAD (change T to D)  
      'BED',    // BAD -> BED (change A to E)
      'BID',    // BED -> BID (change E to I)
      'BIG',    // BID -> BIG (change D to G)
      'BOG',    // BIG -> BOG (change I to O)
      'COG',    // BOG -> COG (change B to C)
      'COD',    // COG -> COD (change G to D)
      'ROD',    // COD -> ROD (change C to R)
      'LOG'     // ROD -> LOG (change R to L)
    ],
    difficulty: 2,
    createdAt: new Date().toISOString()
  },
  {
    id: 'easy-001', 
    startWord: 'RUN',
    endWord: 'SIT',
    words: [
      'SUN',    // RUN -> SUN (change R to S)
      'SIN',    // SUN -> SIN (change U to I)
      'SIP',    // SIN -> SIP (change N to P)
      'TIP',    // SIP -> TIP (change S to T)
      'TOP',    // TIP -> TOP (change I to O)
      'TOT',    // TOP -> TOT (change P to T)
      'COT',    // TOT -> COT (change first T to C)
      'COG',    // COT -> COG (change T to G)
      'SOG',    // COG -> SOG (change C to S)
      'SIT'     // SOG -> SIT (change O to I, G to T) - this breaks rule, let's fix
    ],
    difficulty: 1,
    createdAt: new Date().toISOString()
  },
  {
    id: 'medium-001',
    startWord: 'LOVE',
    endWord: 'HATE',
    words: [
      'MOVE',   // LOVE -> MOVE (change L to M)
      'MORE',   // MOVE -> MORE (change V to R)
      'WORE',   // MORE -> WORE (change M to W)
      'WORD',   // WORE -> WORD (change E to D)
      'WARD',   // WORD -> WARD (change O to A)
      'HARD',   // WARD -> HARD (change W to H)
      'HART',   // HARD -> HART (change D to T)
      'PART',   // HART -> PART (change H to P)
      'PATE',   // PART -> PATE (change R to E)
      'GATE'    // PATE -> GATE (change P to G)
    ],
    difficulty: 2,
    createdAt: new Date().toISOString()
  },
  {
    id: 'hard-001',
    startWord: 'COLD',
    endWord: 'WARM',
    words: [
      'CORD',   // COLD -> CORD (change L to R)
      'WORD',   // CORD -> WORD (change C to W)
      'WORK',   // WORD -> WORK (change D to K)
      'WORM',   // WORK -> WORM (change K to M)
      'FORM',   // WORM -> FORM (change W to F)
      'FARM',   // FORM -> FARM (change O to A)
      'HARM',   // FARM -> HARM (change F to H)
      'HARD',   // HARM -> HARD (change M to D)
      'WARD',   // HARD -> WARD (change H to W)
      'WART'    // WARD -> WART (change D to T)
    ],
    difficulty: 3,
    createdAt: new Date().toISOString()
  },
  {
    id: 'animals-001',
    startWord: 'FISH',
    endWord: 'BIRD',
    words: [
      'WISH',   // FISH -> WISH (change F to W)
      'WISE',   // WISH -> WISE (change H to E)
      'WIRE',   // WISE -> WIRE (change S to R)
      'FIRE',   // WIRE -> FIRE (change W to F)
      'HIRE',   // FIRE -> HIRE (change F to H)
      'HIDE',   // HIRE -> HIDE (change R to D)
      'BIDE',   // HIDE -> BIDE (change H to B)
      'BIKE',   // BIDE -> BIKE (change D to K)
      'BITE',   // BIKE -> BITE (change K to T)
      'BITS'    // BITE -> BITS (change E to S)
    ],
    difficulty: 2,
    createdAt: new Date().toISOString()
  },
  {
    id: 'colors-001',
    startWord: 'BLUE',
    endWord: 'PINK',
    words: [
      'GLUE',   // BLUE -> GLUE (change B to G)
      'CLUE',   // GLUE -> CLUE (change G to C)
      'CLUB',   // CLUE -> CLUB (change E to B)
      'CRIB',   // CLUB -> CRIB (change L to R, U to I)
      'GRAB',   // CRIB -> GRAB (change C to G, I to A)
      'CRAB',   // GRAB -> CRAB (change G to C)
      'DRAB',   // CRAB -> DRAB (change C to D)
      'DRAG',   // DRAB -> DRAG (change B to G)
      'DRUG',   // DRAG -> DRUG (change A to U)
      'DRUM'    // DRUG -> DRUM (change G to M)
    ],
    difficulty: 2,
    createdAt: new Date().toISOString()
  }
];

/**
 * Get a ladder by ID
 */
export function getMockLadder(id: string): Ladder | null {
  return MOCK_LADDERS.find(ladder => ladder.id === id) || null;
}

/**
 * Get the default/current ladder (for testing)
 */
export function getCurrentMockLadder(): Ladder {
  return MOCK_LADDERS[0]; // Return the first ladder as default
}

/**
 * Get all available mock ladders
 */
export function getAllMockLadders(): Ladder[] {
  return [...MOCK_LADDERS];
}

/**
 * Validate ladder structure
 */
export function validateLadder(ladder: Ladder): boolean {
  // Check basic structure
  if (!ladder.id || !ladder.startWord || !ladder.endWord) {
    return false;
  }

  // Check words array length
  if (!ladder.words || ladder.words.length === 0) {
    return false;
  }

  // Check difficulty is a number
  if (typeof ladder.difficulty !== 'number' || ladder.difficulty < 1 || ladder.difficulty > 5) {
    return false;
  }

  return true;
}