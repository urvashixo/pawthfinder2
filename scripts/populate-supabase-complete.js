#!/usr/bin/env node

/**
 * Complete Supabase population script for Pawthfinder game
 * This script populates word_ladders, synonyms, and hints tables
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

// Sample word ladders
const wordLadders = [
  {
    start_word: 'CAT',
    end_word: 'DOG',
    missing_words: ['BAT', 'BAD', 'BED', 'BID', 'BIG', 'BOG', 'COG', 'COD', 'ROD', 'LOG'],
    difficulty: 2
  },
  {
    start_word: 'RUN',
    end_word: 'SIT',
    missing_words: ['SUN', 'SIN', 'SIP', 'TIP', 'TOP', 'TOT', 'COT', 'COG', 'SOG'],
    difficulty: 1
  },
  {
    start_word: 'LOVE',
    end_word: 'HATE',
    missing_words: ['MOVE', 'MORE', 'WORE', 'WORD', 'WARD', 'HARD', 'HART', 'PART', 'PATE', 'GATE'],
    difficulty: 2
  },
  {
    start_word: 'COLD',
    end_word: 'WARM',
    missing_words: ['CORD', 'WORD', 'WORK', 'WORM', 'FORM', 'FARM', 'HARM', 'HARD', 'WARD', 'WART'],
    difficulty: 3
  },
  {
    start_word: 'FISH',
    end_word: 'BIRD',
    missing_words: ['WISH', 'WISE', 'WIRE', 'FIRE', 'HIRE', 'HIDE', 'BIDE', 'BIKE', 'BITE', 'BITS'],
    difficulty: 2
  },
  {
    start_word: 'BLUE',
    end_word: 'PINK',
    missing_words: ['GLUE', 'CLUE', 'CLUB', 'CRIB', 'GRAB', 'CRAB', 'DRAB', 'DRAG', 'DRUG', 'DRUM'],
    difficulty: 2
  }
];

// Sample synonyms
const synonyms = [
  { word: 'cat', synonyms: ['kitten', 'feline', 'kitty', 'pussycat'] },
  { word: 'dog', synonyms: ['puppy', 'canine', 'hound', 'mutt'] },
  { word: 'bat', synonyms: ['club', 'stick', 'mammal'] },
  { word: 'bad', synonyms: ['evil', 'wrong', 'poor', 'terrible'] },
  { word: 'bed', synonyms: ['cot', 'bunk', 'mattress'] },
  { word: 'big', synonyms: ['large', 'huge', 'giant', 'enormous'] },
  { word: 'run', synonyms: ['jog', 'sprint', 'dash', 'race'] },
  { word: 'sun', synonyms: ['star', 'daylight', 'sunshine'] },
  { word: 'top', synonyms: ['peak', 'summit', 'apex', 'crown'] },
  { word: 'fire', synonyms: ['flame', 'blaze', 'burn'] },
  { word: 'love', synonyms: ['adore', 'cherish', 'affection'] },
  { word: 'move', synonyms: ['shift', 'relocate', 'transfer'] },
  { word: 'word', synonyms: ['term', 'expression', 'vocabulary'] },
  { word: 'hard', synonyms: ['difficult', 'tough', 'solid'] },
  { word: 'cold', synonyms: ['chilly', 'freezing', 'icy'] },
  { word: 'warm', synonyms: ['hot', 'cozy', 'heated'] },
  { word: 'blue', synonyms: ['azure', 'navy', 'cobalt'] },
  { word: 'fish', synonyms: ['seafood', 'catch', 'marine life'] },
  { word: 'bird', synonyms: ['fowl', 'avian', 'feathered friend'] }
];

// Sample hints
const hints = [
  { word: 'bat', hint1: 'B', hint2: '3 letters', hint3: 'Flying mammal that hangs upside down' },
  { word: 'bad', hint1: 'B', hint2: '3 letters', hint3: 'Not good, opposite of good' },
  { word: 'bed', hint1: 'B', hint2: '3 letters', hint3: 'Furniture for sleeping' },
  { word: 'bid', hint1: 'B', hint2: '3 letters', hint3: 'An offer at an auction' },
  { word: 'big', hint1: 'B', hint2: '3 letters', hint3: 'Large in size, not small' },
  { word: 'bog', hint1: 'B', hint2: '3 letters', hint3: 'Wetland, swampy area' },
  { word: 'cog', hint1: 'C', hint2: '3 letters', hint3: 'Gear tooth in machinery' },
  { word: 'cod', hint1: 'C', hint2: '3 letters', hint3: 'Type of fish, often dried' },
  { word: 'rod', hint1: 'R', hint2: '3 letters', hint3: 'Fishing pole or straight stick' },
  { word: 'log', hint1: 'L', hint2: '3 letters', hint3: 'Piece of wood or record book' },
  { word: 'sun', hint1: 'S', hint2: '3 letters', hint3: 'Bright star in our solar system' },
  { word: 'sin', hint1: 'S', hint2: '3 letters', hint3: 'Moral wrongdoing or transgression' },
  { word: 'sip', hint1: 'S', hint2: '3 letters', hint3: 'Drink slowly in small amounts' },
  { word: 'tip', hint1: 'T', hint2: '3 letters', hint3: 'End point or gratuity' },
  { word: 'top', hint1: 'T', hint2: '3 letters', hint3: 'Highest point or summit' },
  { word: 'tot', hint1: 'T', hint2: '3 letters', hint3: 'Small child or toddler' },
  { word: 'cot', hint1: 'C', hint2: '3 letters', hint3: 'Small portable bed' },
  { word: 'sit', hint1: 'S', hint2: '3 letters', hint3: 'Rest on a chair' },
  { word: 'move', hint1: 'M', hint2: '4 letters', hint3: 'Change position or relocate' },
  { word: 'more', hint1: 'M', hint2: '4 letters', hint3: 'Greater in amount or degree' },
  { word: 'wore', hint1: 'W', hint2: '4 letters', hint3: 'Past tense of wear' },
  { word: 'word', hint1: 'W', hint2: '4 letters', hint3: 'Unit of language' },
  { word: 'ward', hint1: 'W', hint2: '4 letters', hint3: 'Hospital section' },
  { word: 'hard', hint1: 'H', hint2: '4 letters', hint3: 'Difficult or solid' },
  { word: 'hart', hint1: 'H', hint2: '4 letters', hint3: 'Male deer or stag' },
  { word: 'part', hint1: 'P', hint2: '4 letters', hint3: 'Component or section' },
  { word: 'pate', hint1: 'P', hint2: '4 letters', hint3: 'Smooth paste or spread' },
  { word: 'gate', hint1: 'G', hint2: '4 letters', hint3: 'Entrance or barrier' },
  { word: 'cord', hint1: 'C', hint2: '4 letters', hint3: 'String, rope, or electrical wire' },
  { word: 'work', hint1: 'W', hint2: '4 letters', hint3: 'Job, labor, or employment' },
  { word: 'worm', hint1: 'W', hint2: '4 letters', hint3: 'Earthworm or computer virus' },
  { word: 'form', hint1: 'F', hint2: '4 letters', hint3: 'Shape, structure, or document' },
  { word: 'farm', hint1: 'F', hint2: '4 letters', hint3: 'Agricultural land for crops' },
  { word: 'harm', hint1: 'H', hint2: '4 letters', hint3: 'Damage, injury, or hurt' },
  { word: 'wart', hint1: 'W', hint2: '4 letters', hint3: 'Small skin growth or bump' },
  { word: 'wish', hint1: 'W', hint2: '4 letters', hint3: 'Desire or hope for something' },
  { word: 'wise', hint1: 'W', hint2: '4 letters', hint3: 'Having wisdom or knowledge' },
  { word: 'wire', hint1: 'W', hint2: '4 letters', hint3: 'Metal thread for electricity' },
  { word: 'fire', hint1: 'F', hint2: '4 letters', hint3: 'Flames and heat' },
  { word: 'hire', hint1: 'H', hint2: '4 letters', hint3: 'Employ or recruit' },
  { word: 'hide', hint1: 'H', hint2: '4 letters', hint3: 'Conceal or keep secret' },
  { word: 'bide', hint1: 'B', hint2: '4 letters', hint3: 'Wait or remain' },
  { word: 'bike', hint1: 'B', hint2: '4 letters', hint3: 'Two-wheeled vehicle' },
  { word: 'bite', hint1: 'B', hint2: '4 letters', hint3: 'Use teeth to cut' },
  { word: 'bits', hint1: 'B', hint2: '4 letters', hint3: 'Small pieces or fragments' },
  { word: 'glue', hint1: 'G', hint2: '4 letters', hint3: 'Sticky adhesive substance' },
  { word: 'clue', hint1: 'C', hint2: '4 letters', hint3: 'Hint or evidence' },
  { word: 'club', hint1: 'C', hint2: '4 letters', hint3: 'Organization or heavy stick' },
  { word: 'crib', hint1: 'C', hint2: '4 letters', hint3: 'Baby bed with bars' },
  { word: 'grab', hint1: 'G', hint2: '4 letters', hint3: 'Seize quickly' },
  { word: 'crab', hint1: 'C', hint2: '4 letters', hint3: 'Sea creature with claws' },
  { word: 'drab', hint1: 'D', hint2: '4 letters', hint3: 'Dull or boring' },
  { word: 'drag', hint1: 'D', hint2: '4 letters', hint3: 'Pull along the ground' },
  { word: 'drug', hint1: 'D', hint2: '4 letters', hint3: 'Medicine or narcotic' },
  { word: 'drum', hint1: 'D', hint2: '4 letters', hint3: 'Musical percussion instrument' }
];

async function populateDatabase() {
  console.log('Starting Supabase database population...');

  try {
    // Clear existing data (optional - comment out if you want to keep existing data)
    console.log('Clearing existing data...');
    await supabase.from('word_ladders').delete().neq('id', '00000000-0000-0000-0000-000000000000');
    await supabase.from('synonyms').delete().neq('word', 'nonexistent');
    await supabase.from('hints').delete().neq('word', 'nonexistent');

    // Insert word ladders
    console.log('Inserting word ladders...');
    const { data: ladderData, error: ladderError } = await supabase
      .from('word_ladders')
      .insert(wordLadders)
      .select();

    if (ladderError) {
      console.error('Error inserting word ladders:', ladderError);
      throw ladderError;
    }

    console.log(`Inserted ${ladderData.length} word ladders`);

    // Insert synonyms
    console.log('Inserting synonyms...');
    const { data: synonymData, error: synonymError } = await supabase
      .from('synonyms')
      .insert(synonyms)
      .select();

    if (synonymError) {
      console.error('Error inserting synonyms:', synonymError);
      throw synonymError;
    }

    console.log(`Inserted ${synonymData.length} synonym entries`);

    // Insert hints
    console.log('Inserting hints...');
    const { data: hintData, error: hintError } = await supabase
      .from('hints')
      .insert(hints)
      .select();

    if (hintError) {
      console.error('Error inserting hints:', hintError);
      throw hintError;
    }

    console.log(`Inserted ${hintData.length} hint entries`);

    console.log('✅ Database population completed successfully!');
    
    // Display some sample data
    console.log('\n📊 Sample data verification:');
    
    const { data: sampleLadders } = await supabase
      .from('word_ladders')
      .select('*')
      .limit(2);
    
    console.log('Sample ladders:', sampleLadders);
    
    const { data: sampleSynonyms } = await supabase
      .from('synonyms')
      .select('*')
      .limit(3);
    
    console.log('Sample synonyms:', sampleSynonyms);
    
    const { data: sampleHints } = await supabase
      .from('hints')
      .select('*')
      .limit(3);
    
    console.log('Sample hints:', sampleHints);

  } catch (error) {
    console.error('❌ Error populating database:', error);
    process.exit(1);
  }
}

// Run the population script
populateDatabase();