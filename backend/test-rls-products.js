import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.SUPABASE_URL;
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY; // Use anon key to simulate frontend

console.log('🔍 Testing RLS on products table...\n');

async function testRLS() {
  // Create client with anon key (like frontend does)
  const anonClient = createClient(supabaseUrl, supabaseAnonKey);
  
  try {
    // First, sign in as a user
    const { data: ordersData, error: ordersError } = await anonClient
      .from('orders')
      .select('user_id, id')
      .not('user_id', 'is', null)
      .limit(1);
    
    if (ordersError || !ordersData || ordersData.length === 0) {
      console.log('❌ Could not find orders');
      return;
    }
    
    // Get a user email to sign in
    const userId = ordersData[0].user_id;
    console.log('Found user ID:', userId);
    
    // We need to get user email to sign in
    // For now, let's test with a known email
    const testEmail = 'sailendrakondapalli@gmail.com';
    
    console.log('\n1️⃣ Testing without authentication (anon key):');
    const { data: productsAnon, error: productsAnonError } = await anonClient
      .from('products')
      .select('id, name, images')
      .limit(1);
    
    if (productsAnonError) {
      console.log('❌ Anon access to products BLOCKED:', productsAnonError.message);
    } else {
      console.log('✅ Anon access to products ALLOWED');
      console.log('   Product name:', productsAnon[0]?.name);
    }
    
    console.log('\n2️⃣ Testing nested query without authentication:');
    const { data: ordersWithProductsAnon, error: ordersProductsAnonError } = await anonClient
      .from('orders')
      .select('id, order_items(*, products(*))')
      .limit(1);
    
    if (ordersProductsAnonError) {
      console.log('❌ Nested query FAILED:', ordersProductsAnonError.message);
    } else {
      console.log('✅ Nested query worked');
      if (ordersWithProductsAnon[0]?.order_items?.[0]?.products) {
        console.log('   Product name:', ordersWithProductsAnon[0].order_items[0].products.name);
      } else {
        console.log('⚠️  Products is NULL in nested query!');
      }
    }
    
    console.log('\n📋 Summary:');
    console.log('The issue is likely one of:');
    console.log('1. RLS policy blocks products table for authenticated users');
    console.log('2. RLS policy blocks nested joins specifically');
    console.log('3. Products table has no SELECT policy enabled for authenticated users');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testRLS();
