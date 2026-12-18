/**
 * Test Payment Endpoint
 * Tests if the payment verification endpoint is working
 */

import 'dotenv/config';

console.log('🧪 Testing Payment Endpoint Configuration\n');

console.log('Environment Variables:');
console.log('  RAZORPAY_KEY_ID:', process.env.RAZORPAY_KEY_ID ? '✅ Set' : '❌ Missing');
console.log('  RAZORPAY_KEY_SECRET:', process.env.RAZORPAY_KEY_SECRET ? '✅ Set' : '❌ Missing');
console.log('  SUPABASE_URL:', process.env.SUPABASE_URL ? '✅ Set' : '❌ Missing');
console.log('  SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '✅ Set' : '❌ Missing');

console.log('\n📡 Testing localhost endpoint:');
console.log('  Endpoint: http://localhost:3001/api/payment/verify-razorpay');

// Try to fetch the endpoint (should return 400 for missing params, not 404)
try {
  const response = await fetch('http://localhost:3001/api/payment/verify-razorpay', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}) // Empty body to test endpoint exists
  });
  
  const data = await response.json();
  
  if (response.status === 400 && data.error === 'Missing required payment parameters') {
    console.log('  ✅ Endpoint is working (correctly rejected empty request)');
  } else if (response.status === 404) {
    console.log('  ❌ Endpoint not found (route not loaded)');
  } else {
    console.log(`  ⚠️  Unexpected response: ${response.status}`, data);
  }
} catch (error) {
  console.log('  ❌ Error:', error.message);
}

console.log('\n✅ Test complete');
