require('dotenv').config();

// Add fetch polyfill
const fetch = require('node-fetch');
globalThis.fetch = fetch;

const { createClient } = require('@supabase/supabase-js');

async function debugConnection() {
  console.log('🔍 Debugging Supabase connection...\n');
  
  // Check environment variables
  console.log('Environment check:');
  console.log('- SUPABASE_URL:', process.env.SUPABASE_URL ? '✅ Set' : '❌ Missing');
  console.log('- SUPABASE_ANON_KEY:', process.env.SUPABASE_ANON_KEY ? `✅ Set (${process.env.SUPABASE_ANON_KEY.length} chars)` : '❌ Missing');
  console.log('- Node.js version:', process.version);
  console.log('- Fetch available:', typeof fetch !== 'undefined' ? '✅ Yes' : '❌ No');
  
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_ANON_KEY) {
    console.error('\n❌ Missing environment variables');
    return;
  }
  
  console.log('\n🔗 Testing basic HTTP connectivity...');
  
  // Test basic HTTP connectivity to Supabase
  try {
    const response = await fetch(process.env.SUPABASE_URL + '/rest/v1/', {
      method: 'GET',
      headers: {
        'apikey': process.env.SUPABASE_ANON_KEY,
        'Authorization': `Bearer ${process.env.SUPABASE_ANON_KEY}`
      }
    });
    
    console.log('- HTTP Status:', response.status);
    console.log('- Response OK:', response.ok ? '✅ Yes' : '❌ No');
    
    if (response.ok) {
      console.log('✅ Basic HTTP connectivity works!');
    } else {
      console.log('❌ HTTP request failed with status:', response.status);
      const text = await response.text();
      console.log('Response body:', text.substring(0, 200));
    }
  } catch (error) {
    console.error('❌ HTTP connectivity failed:', error.message);
    console.error('Error details:', error.cause || 'No additional details');
    return;
  }
  
  console.log('\n🗄️ Testing Supabase client...');
  
  // Test Supabase client
  try {
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_ANON_KEY
    );
    
    console.log('✅ Supabase client created');
    
    // Test a simple query
    console.log('🔍 Testing database query...');
    const { data, error, count } = await supabase
      .from('word_ladders')
      .select('*', { count: 'exact' })
      .limit(1);
    
    if (error) {
      console.error('❌ Database query failed:', error);
    } else {
      console.log('✅ Database query successful!');
      console.log('- Records found:', count || 0);
      console.log('- Sample data:', data && data.length > 0 ? data[0] : 'No data');
    }
    
  } catch (error) {
    console.error('❌ Supabase client test failed:', error.message);
  }
}

debugConnection().catch(console.error);