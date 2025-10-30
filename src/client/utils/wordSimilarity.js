/**
 * Word similarity utilities for detecting synonyms and related words
 */

/**
 * Calculate Levenshtein distance between two words
 * @param {string} word1 
 * @param {string} word2 
 * @returns {number} Distance between words
 */
export function levenshteinDistance(word1, word2) {
  const a = word1.toLowerCase();
  const b = word2.toLowerCase();
  
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  const matrix = [];

  // Initialize first row and column
  for (let i = 0; i <= b.length; i++) {
    matrix[i] = [i];
  }
  for (let j = 0; j <= a.length; j++) {
    matrix[0][j] = j;
  }

  // Fill the matrix
  for (let i = 1; i <= b.length; i++) {
    for (let j = 1; j <= a.length; j++) {
      if (b.charAt(i - 1) === a.charAt(j - 1)) {
        matrix[i][j] = matrix[i - 1][j - 1];
      } else {
        matrix[i][j] = Math.min(
          matrix[i - 1][j - 1] + 1, // substitution
          matrix[i][j - 1] + 1,     // insertion
          matrix[i - 1][j] + 1      // deletion
        );
      }
    }
  }

  return matrix[b.length][a.length];
}

/**
 * Check if two words are similar enough to be considered synonyms
 * @param {string} word1 
 * @param {string} word2 
 * @returns {boolean} True if words are similar
 */
export function areSimilarWords(word1, word2) {
  if (!word1 || !word2) return false;
  
  const a = word1.toLowerCase().trim();
  const b = word2.toLowerCase().trim();
  
  // Exact match
  if (a === b) return true;
  
  // Same length words with small differences
  if (a.length === b.length) {
    const distance = levenshteinDistance(a, b);
    // Allow 1-2 character differences for same length words
    return distance <= Math.min(2, Math.floor(a.length * 0.3));
  }
  
  // Different length words - check for common patterns
  if (Math.abs(a.length - b.length) <= 2) {
    const distance = levenshteinDistance(a, b);
    const maxLength = Math.max(a.length, b.length);
    // Allow up to 40% difference for different length words
    return distance <= Math.floor(maxLength * 0.4);
  }
  
  return false;
}

/**
 * Check if a word shares common letters with the target (potential synonym)
 * @param {string} guessedWord 
 * @param {string} targetWord 
 * @returns {boolean} True if words share significant letters
 */
export function shareCommonLetters(guessedWord, targetWord) {
  if (!guessedWord || !targetWord) return false;
  
  const guess = guessedWord.toLowerCase().trim();
  const target = targetWord.toLowerCase().trim();
  
  // Count common letters
  const guessLetters = guess.split('');
  const targetLetters = target.split('');
  
  let commonCount = 0;
  const usedIndices = new Set();
  
  for (const letter of guessLetters) {
    const targetIndex = targetLetters.findIndex((tLetter, index) => 
      tLetter === letter && !usedIndices.has(index)
    );
    
    if (targetIndex !== -1) {
      commonCount++;
      usedIndices.add(targetIndex);
    }
  }
  
  // Consider it similar if they share at least 60% of letters
  const minLength = Math.min(guess.length, target.length);
  return commonCount >= Math.ceil(minLength * 0.6);
}

/**
 * Comprehensive check for word similarity (synonym detection)
 * @param {string} guessedWord 
 * @param {string} targetWord 
 * @returns {boolean} True if words could be considered synonyms
 */
export function isPotentialSynonym(guessedWord, targetWord) {
  if (!guessedWord || !targetWord) return false;
  
  // Don't consider exact matches as synonyms
  if (guessedWord.toLowerCase().trim() === targetWord.toLowerCase().trim()) {
    return false;
  }
  
  // Check various similarity criteria
  return areSimilarWords(guessedWord, targetWord) || 
         shareCommonLetters(guessedWord, targetWord);
}

/**
 * Get similarity score between two words (0-1, where 1 is identical)
 * @param {string} word1 
 * @param {string} word2 
 * @returns {number} Similarity score
 */
export function getSimilarityScore(word1, word2) {
  if (!word1 || !word2) return 0;
  
  const a = word1.toLowerCase().trim();
  const b = word2.toLowerCase().trim();
  
  if (a === b) return 1;
  
  const maxLength = Math.max(a.length, b.length);
  const distance = levenshteinDistance(a, b);
  
  return Math.max(0, 1 - (distance / maxLength));
}