// Simple JWT decoder (just for debugging - don't use in production)
function decodeJWT(token) {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid JWT format');
    }
    
    const header = JSON.parse(Buffer.from(parts[0], 'base64').toString());
    const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
    
    return { header, payload };
  } catch (error) {
    console.error('Error decoding JWT:', error.message);
    return null;
  }
}

const token = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imhibndla2dyeGVmbHV0c2Foc3VnIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjE2NjAyMTMsImV4cCI6MjA3NzIzNjIxM30.R9Gq8Gm4D0RC3lzXQ8hgbqCK8soie2Oqqf3MvV93fvo';

const decoded = decodeJWT(token);
if (decoded) {
  console.log('JWT Header:', decoded.header);
  console.log('JWT Payload:', decoded.payload);
  
  if (decoded.payload.ref) {
    const correctUrl = `https://${decoded.payload.ref}.supabase.co`;
    console.log('\nCorrect Supabase URL should be:', correctUrl);
  }
}