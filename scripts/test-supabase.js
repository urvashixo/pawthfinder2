// Load environment variables
require('dotenv').config();

const { supabaseService } = require('../dist/server/data/supabaseService.js');

async function testSupabaseConnection() {
  console.log('Testing Supabase connection...');
  
  try {
    // Test getting a random ladder
    console.log('\n1. Testing random ladder fetch...');
    const randomLadder = await supabaseService.getRandomLadder();
    if (randomLadder) {
      console.log('✅ Random ladder found:', {
        id: randomLadder.id,
        startWord: randomLadder.startWord,
        endWord: randomLadder.endWord,
        difficulty: randomLadder.difficulty,
        missingWords: randomLadder.missingWords.slice(0, 3) + '...'
      });
    } else {
      console.log('⚠️  No ladders found in database');
    }
    
    // Test getting all ladders
    console.log('\n2. Testing all ladders fetch...');
    const allLadders = await supabaseService.getAllLadders();
    console.log(`✅ Found ${allLadders.length} ladders total`);
    
    // Test getting synonyms
    console.log('\n3. Testing synonyms fetch...');
    const testWords = ['cat', 'dog', 'run', 'happy'];
    for (const word of testWords) {
      const synonyms = await supabaseService.getSynonyms(word);
      console.log(`   ${word}: [${synonyms.join(', ')}]`);
    }
    
    // Test getting hints
    console.log('\n4. Testing hints fetch...');
    for (const word of testWords) {
      const hints = await supabaseService.getHints(word);
      console.log(`   ${word}:`, hints);
    }
    
    console.log('\n✅ Supabase integration test completed successfully!');
    
  } catch (error) {
    console.error('❌ Supabase test failed:', error);
    process.exit(1);
  }
}

// Run the test
testSupabaseConnection();