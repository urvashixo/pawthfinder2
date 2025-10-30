require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseKey = process.env.SUPABASE_ANON_KEY;

if (!supabaseUrl || !supabaseKey) {
  console.error('❌ Missing Supabase environment variables');
  process.exit(1);
}

const supabase = createClient(supabaseUrl, supabaseKey);

async function disableRLS() {
  console.log('🔓 Attempting to disable RLS...');
  
  try {
    // Note: This requires service role key, not anon key
    // You'll need to run the SQL commands manually in Supabase dashboard
    console.log('⚠️  RLS cannot be disabled with anon key.');
    console.log('📝 Please run these SQL commands in your Supabase SQL editor:');
    console.log('');
    console.log('ALTER TABLE word_ladders DISABLE ROW LEVEL SECURITY;');
    console.log('ALTER TABLE synonyms DISABLE ROW LEVEL SECURITY;');
    console.log('ALTER TABLE hints DISABLE ROW LEVEL SECURITY;');
    console.log('');
    console.log('Then run: node scripts/populate-database.js');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

disableRLS();