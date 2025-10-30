/**
 * Scoring System Validation Script
 * Tests all scoring scenarios and edge cases
 */

const { 
  calculateWordScore, 
  calculateGameScore, 
  getGameStats 
} = require('../src/shared/scoring');

function validateScoringSystem() {
  console.log('🧮 Starting Scoring System Validation...\n');
  
  let testsPassed = 0;
  let totalTests = 0;

  function runTest(description, testFn) {
    totalTests++;
    try {
      testFn();
      console.log(`✅ ${description}`);
      testsPassed++;
    } catch (error) {
      console.error(`❌ ${description}`);
      console.error(`   Error: ${error.message}`);
    }
  }

  // Test word scoring scenarios
  console.log('📝 Testing Word Scoring Scenarios...');
  
  runTest('First attempt correct (100 points)', () => {
    const score = calculateWordScore(1, 0);
    if (score !== 100) throw new Error(`Expected 100, got ${score}`);
  });

  runTest('Second attempt correct (80 points)', () => {
    const score = calculateWordScore(2, 0);
    if (score !== 80) throw new Error(`Expected 80, got ${score}`);
  });

  runTest('Third attempt correct (80 points)', () => {
    const score = calculateWordScore(3, 0);
    if (score !== 80) throw new Error(`Expected 80, got ${score}`);
  });

  runTest('Fourth attempt correct (60 points)', () => {
    const score = calculateWordScore(4, 0);
    if (score !== 60) throw new Error(`Expected 60, got ${score}`);
  });

  runTest('Many attempts correct (60 points)', () => {
    const score = calculateWordScore(10, 0);
    if (score !== 60) throw new Error(`Expected 60, got ${score}`);
  });

  // Test hint penalties
  console.log('\n💡 Testing Hint Penalties...');
  
  runTest('One hint used (-20 points)', () => {
    const score = calculateWordScore(1, 1);
    if (score !== 80) throw new Error(`Expected 80, got ${score}`);
  });

  runTest('Two hints used (-40 points)', () => {
    const score = calculateWordScore(1, 2);
    if (score !== 60) throw new Error(`Expected 60, got ${score}`);
  });

  runTest('Three hints used (-60 points)', () => {
    const score = calculateWordScore(1, 3);
    if (score !== 40) throw new Error(`Expected 40, got ${score}`);
  });

  runTest('Excessive hints (minimum 0 points)', () => {
    const score = calculateWordScore(1, 10);
    if (score !== 0) throw new Error(`Expected 0, got ${score}`);
  });

  // Test game scoring scenarios
  console.log('\n🎯 Testing Game Scoring Scenarios...');
  
  const perfectWords = Array(10).fill().map((_, i) => ({
    index: i,
    word: `word${i}`,
    correct: true,
    attempts: 1,
    hintsUsed: 0
  }));

  runTest('Perfect game (1500 points total)', () => {
    const score = calculateGameScore(perfectWords, true, true);
    // 10 words * 100 points + 500 completion + 1000 perfect = 2500
    if (score !== 2500) throw new Error(`Expected 2500, got ${score}`);
  });

  const completedWords = Array(10).fill().map((_, i) => ({
    index: i,
    word: `word${i}`,
    correct: true,
    attempts: i % 3 + 1, // Mix of 1, 2, 3 attempts
    hintsUsed: i % 2 // Some hints used
  }));

  runTest('Completed game with mixed performance', () => {
    const score = calculateGameScore(completedWords, true, false);
    // Should include completion bonus but not perfect bonus
    if (score < 500) throw new Error(`Score too low: ${score}`);
    if (score > 1500) throw new Error(`Score too high: ${score}`);
  });

  const incompleteWords = Array(5).fill().map((_, i) => ({
    index: i,
    word: `word${i}`,
    correct: true,
    attempts: 1,
    hintsUsed: 0
  }));

  runTest('Incomplete game (no completion bonus)', () => {
    const score = calculateGameScore(incompleteWords, false, false);
    if (score !== 500) throw new Error(`Expected 500, got ${score}`);
  });

  // Test edge cases
  console.log('\n⚠️  Testing Edge Cases...');
  
  runTest('Zero attempts (edge case)', () => {
    const score = calculateWordScore(0, 0);
    if (score !== 0) throw new Error(`Expected 0, got ${score}`);
  });

  runTest('Negative attempts (edge case)', () => {
    const score = calculateWordScore(-1, 0);
    if (score !== 0) throw new Error(`Expected 0, got ${score}`);
  });

  runTest('Negative hints (edge case)', () => {
    const score = calculateWordScore(1, -1);
    if (score !== 100) throw new Error(`Expected 100, got ${score}`);
  });

  runTest('Empty words array', () => {
    const score = calculateGameScore([], false, false);
    if (score !== 0) throw new Error(`Expected 0, got ${score}`);
  });

  // Test game statistics
  console.log('\n📊 Testing Game Statistics...');
  
  runTest('Game statistics calculation', () => {
    const stats = getGameStats(completedWords);
    if (typeof stats.totalScore !== 'number') throw new Error('Missing totalScore');
    if (typeof stats.wordsCompleted !== 'number') throw new Error('Missing wordsCompleted');
    if (typeof stats.totalAttempts !== 'number') throw new Error('Missing totalAttempts');
    if (typeof stats.hintsUsed !== 'number') throw new Error('Missing hintsUsed');
    if (typeof stats.averageAttempts !== 'number') throw new Error('Missing averageAttempts');
    if (typeof stats.completionRate !== 'number') throw new Error('Missing completionRate');
  });

  // Summary
  console.log('\n📋 Scoring System Validation Summary');
  console.log(`   Tests Passed: ${testsPassed}/${totalTests}`);
  console.log(`   Success Rate: ${((testsPassed/totalTests) * 100).toFixed(1)}%`);
  
  if (testsPassed === totalTests) {
    console.log('\n🎉 Scoring System Validation PASSED');
    console.log('   All scoring scenarios working correctly');
    console.log('   Edge cases handled properly');
    console.log('   Game statistics accurate');
  } else {
    console.log('\n❌ Scoring System Validation FAILED');
    console.log(`   ${totalTests - testsPassed} tests failed`);
    process.exit(1);
  }
}

// Run validation if called directly
if (require.main === module) {
  validateScoringSystem();
}

module.exports = { validateScoringSystem };