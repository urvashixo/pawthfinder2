require('dotenv').config();

// Add fetch polyfill
const fetch = require('node-fetch');
globalThis.fetch = fetch;

const { createClient } = require('@supabase/supabase-js');

async function populateDatabase() {
  console.log('🗄️ Populating Supabase database...\n');
  
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
  );
  
  try {
    // Sample word ladders
    console.log('1. Inserting word ladders...');
    const ladders = [
      {
        start_word: 'CAT',
        end_word: 'DOG',
        missing_words: ['BAT', 'BAD', 'BED', 'BID', 'BIG', 'BOG', 'COG', 'COD', 'ROD', 'LOG'],
        difficulty: 2
      },
      {
        start_word: 'RUN',
        end_word: 'SIT',
        missing_words: ['SUN', 'SIN', 'SIP', 'TIP', 'TOP', 'TOT', 'COT', 'COG', 'SOG', 'SIT'],
        difficulty: 1
      },
      {
        start_word: 'LOVE',
        end_word: 'HATE',
        missing_words: ['MOVE', 'MORE', 'WORE', 'WORD', 'WARD', 'HARD', 'HART', 'PART', 'PATE', 'GATE'],
        difficulty: 2
      }
    ];
    
    const { data: ladderData, error: ladderError } = await supabase
      .from('word_ladders')
      .insert(ladders)
      .select();
    
    if (ladderError) {
      console.error('   ❌ Error inserting ladders:', ladderError);
    } else {
      console.log(`   ✅ Inserted ${ladderData.length} word ladders`);
    }
    
    // Sample synonyms
    console.log('\n2. Inserting synonyms...');
    const synonyms = [
      { word: 'cat', synonyms: ['kitten', 'feline', 'kitty', 'pussycat'] },
      { word: 'dog', synonyms: ['puppy', 'canine', 'hound', 'mutt'] },
      { word: 'bat', synonyms: ['club', 'stick', 'mammal'] },
      { word: 'bad', synonyms: ['evil', 'wrong', 'poor', 'terrible'] },
      { word: 'big', synonyms: ['large', 'huge', 'giant', 'enormous'] },
      { word: 'run', synonyms: ['jog', 'sprint', 'dash', 'race'] },
      { word: 'sun', synonyms: ['star', 'daylight', 'sunshine'] },
      { word: 'love', synonyms: ['adore', 'cherish', 'affection'] }
    ];
    
    const { data: synonymData, error: synonymError } = await supabase
      .from('synonyms')
      .insert(synonyms)
      .select();
    
    if (synonymError) {
      console.error('   ❌ Error inserting synonyms:', synonymError);
    } else {
      console.log(`   ✅ Inserted ${synonymData.length} synonym entries`);
    }
    
    // Sample hints
    console.log('\n3. Inserting hints...');
    const hints = [
      { word: 'bat', hint1: 'B', hint2: '3 letters', hint3: 'Flying mammal that hangs upside down' },
      { word: 'bad', hint1: 'B', hint2: '3 letters', hint3: 'Not good, opposite of good' },
      { word: 'bed', hint1: 'B', hint2: '3 letters', hint3: 'Furniture for sleeping' },
      { word: 'big', hint1: 'B', hint2: '3 letters', hint3: 'Large in size, not small' },
      { word: 'sun', hint1: 'S', hint2: '3 letters', hint3: 'Bright star in our solar system' },
      { word: 'run', hint1: 'R', hint2: '3 letters', hint3: 'Move quickly on foot' },
      { word: 'love', hint1: 'L', hint2: '4 letters', hint3: 'Deep affection or care' },
      { word: 'move', hint1: 'M', hint2: '4 letters', hint3: 'Change position or relocate' }
    ];
    
    const { data: hintData, error: hintError } = await supabase
      .from('hints')
      .insert(hints)
      .select();
    
    if (hintError) {
      console.error('   ❌ Error inserting hints:', hintError);
    } else {
      console.log(`   ✅ Inserted ${hintData.length} hint entries`);
    }
    
    console.log('\n✅ Database population completed!');
    console.log('\n🧪 Run test to verify:');
    console.log('   node scripts/test-supabase-integration.js');
    
  } catch (error) {
    console.error('❌ Database population failed:', error);
  }
}

populateDatabase();