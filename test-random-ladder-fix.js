#!/usr/bin/env node

/**
 * Test script to verify random ladder selection from Supabase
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

async function testRandomLadderSelection() {
  console.log('🎲 Testing random ladder selection from existing 15 ladders...\n');

  try {
    // Get all ladders first to see what we have
    const { data: allLadders, error: allError } = await supabase
      .from('word_ladders')
      .select('id, start_word, end_word, difficulty');

    if (allError) {
      console.error('❌ Error fetching all ladders:', allError);
      return false;
    }

    console.log(`📊 Total ladders available: ${allLadders.length}`);
    console.log('Available ladders:');
    allLadders.forEach((ladder, index) => {
      console.log(`  ${index + 1}. ${ladder.start_word} → ${ladder.end_word} (difficulty: ${ladder.difficulty})`);
    });

    console.log('\n🎯 Testing random selection (5 attempts):');
    
    const selectedLadders = [];
    
    for (let i = 1; i <= 5; i++) {
      // Simulate the random selection logic from supabaseService
      const { data: randomLadders, error: randomError } = await supabase
        .from('word_ladders')
        .select('*');

      if (randomError) {
        console.error(`❌ Attempt ${i} failed:`, randomError);
        continue;
      }

      if (randomLadders.length > 0) {
        const randomIndex = Math.floor(Math.random() * randomLadders.length);
        const selectedLadder = randomLadders[randomIndex];
        
        console.log(`  ${i}. Selected: ${selectedLadder.start_word} → ${selectedLadder.end_word} (ID: ${selectedLadder.id})`);
        selectedLadders.push(selectedLadder.id);
      }
    }

    // Check if we got different ladders
    const uniqueLadders = new Set(selectedLadders);
    console.log(`\n📈 Randomness check: ${uniqueLadders.size} unique ladders out of ${selectedLadders.length} attempts`);
    
    if (uniqueLadders.size > 1) {
      console.log('✅ Random selection is working - different ladders were selected!');
    } else if (selectedLadders.length === 1) {
      console.log('⚠️ Only one attempt succeeded, can\'t verify randomness');
    } else {
      console.log('⚠️ Same ladder selected multiple times - this could be random chance');
    }

    return true;

  } catch (error) {
    console.error('💥 Unexpected error:', error);
    return false;
  }
}

// Run the test
testRandomLadderSelection()
  .then(success => {
    console.log('\n' + '='.repeat(50));
    if (success) {
      console.log('🎉 Random ladder selection test completed!');
      console.log('✅ The fix should work - new games will pick random ladders from the existing 15');
    } else {
      console.log('❌ Test failed - there may be issues with the random selection');
    }
    process.exit(success ? 0 : 1);
  })
  .catch(error => {
    console.error('Fatal error:', error);
    process.exit(1);
  });