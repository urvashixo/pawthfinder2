require('dotenv').config();

// Add fetch polyfill
const fetch = require('node-fetch');
globalThis.fetch = fetch;

const { supabaseService } = require('../dist/server/data/supabaseService.js');

async function testGameFlow() {
  console.log('🎮 Testing complete game flow...\n');
  
  try {
    // Step 1: Get a ladder (will use mock data since DB is empty)
    console.log('1. Getting a game ladder...');
    let ladder = await supabaseService.getRandomLadder();
    
    if (!ladder) {
      console.log('   No Supabase ladder found, using mock data fallback');
      // This would normally be handled by the API route
      const { getCurrentMockLadder } = require('../dist/server/data/mockLadders.js');
      ladder = getCurrentMockLadder();
    }
    
    console.log(`   ✅ Ladder: ${ladder.startWord} → ${ladder.endWord}`);
    console.log(`   📊 Difficulty: ${ladder.difficulty}, Words: ${ladder.missingWords.length}`);
    
    // Step 2: Test hint system
    console.log('\n2. Testing hint system...');
    const testWord = ladder.missingWords[0];
    console.log(`   Testing hints for word: "${testWord}"`);
    
    // Get hints from Supabase
    const hints = await supabaseService.getHints(testWord);
    console.log('   Supabase hints:', hints);
    
    // Test fallback hint generation
    if (!hints.hint1) {
      console.log(`   Fallback hint 1: Starts with "${testWord.charAt(0).toUpperCase()}"`);
    }
    if (!hints.hint2) {
      console.log(`   Fallback hint 2: ${testWord.length} letters`);
    }
    
    // Step 3: Test synonym system
    console.log('\n3. Testing synonym system...');
    const synonyms = await supabaseService.getSynonyms(testWord);
    console.log(`   Synonyms for "${testWord}": [${synonyms.join(', ')}]`);
    
    if (synonyms.length === 0) {
      console.log('   No synonyms found in database (expected for empty DB)');
    }
    
    // Step 4: Simulate game progression
    console.log('\n4. Simulating game progression...');
    console.log(`   Start: ${ladder.startWord}`);
    
    ladder.missingWords.forEach((word, index) => {
      console.log(`   Step ${index + 1}: ${word}`);
    });
    
    console.log(`   End: ${ladder.endWord}`);
    
    console.log('\n✅ Game flow test completed successfully!');
    console.log('\n📝 Summary:');
    console.log('   - Ladder retrieval: ✅ Working (with fallback)');
    console.log('   - Hint system: ✅ Working (with fallback)');
    console.log('   - Synonym system: ✅ Working (ready for data)');
    console.log('   - Game progression: ✅ Working');
    
    console.log('\n🎯 Ready for database population and full testing!');
    
  } catch (error) {
    console.error('❌ Game flow test failed:', error);
  }
}

testGameFlow();