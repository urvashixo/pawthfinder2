#!/usr/bin/env node

/**
 * Complete Supabase integration test for Pawthfinder game
 * Tests word_ladders, synonyms, and hints functionality
 */

const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function testSupabaseIntegration() {
  console.log('🧪 Testing Supabase integration for Pawthfinder...\n');

  let allTestsPassed = true;

  try {
    // Test 1: Word Ladders
    console.log('1️⃣ Testing word_ladders table...');
    
    const { data: ladders, error: laddersError } = await supabase
      .from('word_ladders')
      .select('*')
      .limit(5);

    if (laddersError) {
      console.error('❌ Error fetching ladders:', laddersError);
      allTestsPassed = false;
    } else {
      console.log(`✅ Found ${ladders.length} ladders`);
      if (ladders.length > 0) {
        console.log('   Sample ladder:', {
          id: ladders[0].id,
          start_word: ladders[0].start_word,
          end_word: ladders[0].end_word,
          difficulty: ladders[0].difficulty,
          missing_words_count: ladders[0].missing_words.length
        });
      }
    }

    // Test 2: Get random ladder
    console.log('\n2️⃣ Testing random ladder selection...');
    
    const { data: randomLadders, error: randomError } = await supabase
      .from('word_ladders')
      .select('*');

    if (randomError) {
      console.error('❌ Error fetching random ladder:', randomError);
      allTestsPassed = false;
    } else if (randomLadders.length > 0) {
      const randomIndex = Math.floor(Math.random() * randomLadders.length);
      const randomLadder = randomLadders[randomIndex];
      console.log('✅ Random ladder selection works');
      console.log('   Selected ladder:', {
        start_word: randomLadder.start_word,
        end_word: randomLadder.end_word,
        difficulty: randomLadder.difficulty
      });
    } else {
      console.log('⚠️ No ladders found for random selection');
    }

    // Test 3: Synonyms
    console.log('\n3️⃣ Testing synonyms table...');
    
    const testWords = ['cat', 'dog', 'run', 'fire'];
    
    for (const word of testWords) {
      const { data: synonymData, error: synonymError } = await supabase
        .from('synonyms')
        .select('synonyms')
        .eq('word', word)
        .single();

      if (synonymError) {
        console.log(`⚠️ No synonyms found for "${word}"`);
      } else {
        console.log(`✅ Synonyms for "${word}":`, synonymData.synonyms);
      }
    }

    // Test 4: Hints
    console.log('\n4️⃣ Testing hints table...');
    
    const testHintWords = ['bat', 'move', 'fire', 'club'];
    
    for (const word of testHintWords) {
      const { data: hintData, error: hintError } = await supabase
        .from('hints')
        .select('hint1, hint2, hint3')
        .eq('word', word)
        .single();

      if (hintError) {
        console.log(`⚠️ No hints found for "${word}"`);
      } else {
        console.log(`✅ Hints for "${word}":`, {
          hint1: hintData.hint1,
          hint2: hintData.hint2,
          hint3: hintData.hint3
        });
      }
    }

    // Test 5: Ladder by difficulty
    console.log('\n5️⃣ Testing ladder filtering by difficulty...');
    
    for (let difficulty = 1; difficulty <= 3; difficulty++) {
      const { data: difficultyLadders, error: difficultyError } = await supabase
        .from('word_ladders')
        .select('*')
        .eq('difficulty', difficulty);

      if (difficultyError) {
        console.error(`❌ Error fetching difficulty ${difficulty} ladders:`, difficultyError);
        allTestsPassed = false;
      } else {
        console.log(`✅ Difficulty ${difficulty}: ${difficultyLadders.length} ladders`);
      }
    }

    // Test 6: Specific ladder by ID
    console.log('\n6️⃣ Testing specific ladder retrieval...');
    
    if (ladders && ladders.length > 0) {
      const testId = ladders[0].id;
      const { data: specificLadder, error: specificError } = await supabase
        .from('word_ladders')
        .select('*')
        .eq('id', testId)
        .single();

      if (specificError) {
        console.error('❌ Error fetching specific ladder:', specificError);
        allTestsPassed = false;
      } else {
        console.log('✅ Specific ladder retrieval works');
        console.log('   Retrieved ladder:', {
          id: specificLadder.id,
          start_word: specificLadder.start_word,
          end_word: specificLadder.end_word
        });
      }
    }

    // Test 7: Database statistics
    console.log('\n7️⃣ Database statistics...');
    
    const { count: ladderCount } = await supabase
      .from('word_ladders')
      .select('*', { count: 'exact', head: true });

    const { count: synonymCount } = await supabase
      .from('synonyms')
      .select('*', { count: 'exact', head: true });

    const { count: hintCount } = await supabase
      .from('hints')
      .select('*', { count: 'exact', head: true });

    console.log(`📊 Total ladders: ${ladderCount}`);
    console.log(`📊 Total synonym entries: ${synonymCount}`);
    console.log(`📊 Total hint entries: ${hintCount}`);

    // Final result
    console.log('\n' + '='.repeat(50));
    if (allTestsPassed) {
      console.log('🎉 All Supabase integration tests passed!');
      console.log('✅ Your Pawthfinder game is ready to use Supabase');
    } else {
      console.log('❌ Some tests failed. Please check the errors above.');
    }

  } catch (error) {
    console.error('💥 Unexpected error during testing:', error);
    allTestsPassed = false;
  }

  return allTestsPassed;
}

// Run the tests
testSupabaseIntegration()
  .then(success => {
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });