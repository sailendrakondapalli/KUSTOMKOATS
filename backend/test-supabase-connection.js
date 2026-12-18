/**
 * Test Supabase connection from Node.js
 */
import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

console.log('=== SUPABASE CONNECTION TEST ===\n');

console.log('Environment Variables:');
console.log('  SUPABASE_URL:', process.env.SUPABASE_URL ? '✅ Set' : '❌ Missing');
console.log('  SUPABASE_SERVICE_ROLE_KEY:', process.env.SUPABASE_SERVICE_ROLE_KEY ? '✅ Set' : '❌ Missing');
console.log('');

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

console.log('Testing connection...');

// Test 1: Simple query
try {
  const { data, error } = await supabase
    .from('orders')
    .select('id')
    .limit(1);
  
  if (error) {
    console.log('❌ Connection FAILED:', error.message);
  } else {
    console.log('✅ Connection SUCCESS!');
    console.log('   Can read from orders table');
  }
} catch (err) {
  console.log('❌ Connection FAILED with exception:', err.message);
}

// Test 2: RPC function
console.log('\nTesting RPC function...');
try {
  const { data, error } = await supabase.rpc('get_next_series_number', { p_series: 'TEST' });
  
  if (error) {
    console.log('❌ RPC call failed:', error.message);
  } else {
    console.log('✅ RPC function works!');
  }
} catch (err) {
  console.log('❌ RPC failed with exception:', err.message);
}

console.log('\n=== TEST COMPLETE ===');
