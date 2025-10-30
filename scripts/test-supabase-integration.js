require('dotenv').config();

// Add fetch polyfill
const fetch = require('node-fetch');
globalThis.fetch = fetch;

const { supabaseService } = require('../dist/server/data/supabaseService.js');

async function testIntegration() {
  console.log('🧪 Testing Supabase integration...\n');
  
  try {
    // Test 1: Get all ladders (should be empty initially)
    console.log('1. Testing getAllLadders...');
    const allLadders = await supabaseService.getAllLadders();
    console.log(`   Found ${allLadders.length} ladders`);
    
    // Test 2: Try to get a random ladder
    console.log('\n2. Testing getRandomLadder...');
    const randomLadder = await supabaseService.getRandomLadder();
    if (randomLadder) {
      console.log('   ✅ Random ladder found:', {
        id: randomLadder.id,
        startWord: randomLadder.startWord,
        endWord: randomLadder.endWord,
        difficulty: randomLadder.difficulty
      });
    } else {
      console.log('   ⚠️  No random ladder found (database might be empty)');
    }
    
    // Test 3: Test synonyms
    console.log('\n3. Testing getSynonyms...');
    const testWords = ['cat', 'dog', 'run'];
    for (const word of testWords) {
      const synonyms = await supabaseService.getSynonyms(word);
      console.log(`   ${word}: [${synonyms.join(', ')}]`);
    }
    
    // Test 4: Test hints
    console.log('\n4. Testing getHints...');
    for (const word of testWords) {
      const hints = await supabaseService.getHints(word);
      console.log(`   ${word}:`, hints);
    }
    
    console.log('\n✅ Supabase integration test completed!');
    
    if (allLadders.length === 0) {
      console.log('\n💡 To populate the database, run the SQL script in scripts/populate-supabase.sql in your Supabase dashboard.');
    }
    
  } catch (error) {
    console.error('❌ Integration test failed:', error);
  }
}

testIntegration();