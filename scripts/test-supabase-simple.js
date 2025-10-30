require('dotenv').config();
const { createClient } = require('@supabase/supabase-js');

async function testConnection() {
  console.log('Testing direct Supabase connection...');
  console.log('URL:', process.env.SUPABASE_URL);
  console.log('Key length:', process.env.SUPABASE_ANON_KEY?.length);
  
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_ANON_KEY
  );
  
  try {
    // Test a simple query
    const { data, error } = await supabase
      .from('word_ladders')
      .select('count')
      .limit(1);
    
    if (error) {
      console.error('Supabase error:', error);
    } else {
      console.log('✅ Connection successful!');
      console.log('Response:', data);
    }
  } catch (err) {
    console.error('❌ Connection failed:', err.message);
  }
}

testConnection();