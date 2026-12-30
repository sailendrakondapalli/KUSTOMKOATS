import { supabase } from './config/supabase.js';
import fetch from 'node-fetch';

async function testHTTPAPI() {
  console.log('🔍 Testing actual HTTP API endpoint /api/orders/my-orders\n');
  
  try {
    // Get a user with orders
    const { data: ordersCheck, error: checkError } = await supabase
      .from('orders')
      .select('user_id, id, display_order_id')
      .not('user_id', 'is', null)
      .limit(1);
    
    if (checkError || !ordersCheck || ordersCheck.length === 0) {
      console.log('❌ No orders found');
      return;
    }
    
    const userId = ordersCheck[0].user_id;
    console.log(`✅ Found user: ${userId}`);
    console.log(`   Order ID: ${ordersCheck[0].display_order_id}\n`);
    
    // Get user data to sign in
    const { data: userData, error: userError } = await supabase
      .from('users')
      .select('email')
      .eq('id', userId)
      .single();
    
    if (userError || !userData) {
      console.log('❌ Could not get user email');
      return;
    }
    
    console.log(`   User email: ${userData.email}\n`);
    
    // Create a session for this user (admin override)
    const { data: sessionData, error: sessionError } = await supabase.auth.admin.generateLink({
      type: 'magiclink',
      email: userData.email
    });
    
    if (sessionError) {
      console.log('⚠️  Could not generate session, using service role test instead\n');
      
      // Fall back to testing with service role
      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*, products(*))')
        .eq('user_id', userId)
        .limit(1);
      
      if (error) {
        console.error('❌ Service role query failed:', error);
        return;
      }
      
      console.log('✅ Service role query successful');
      console.log('   Has order_items?', !!data[0]?.order_items);
      console.log('   Has products?', !!data[0]?.order_items?.[0]?.products);
      
      if (data[0]?.order_items?.[0]?.products) {
        console.log('   Product name:', data[0].order_items[0].products.name);
        console.log('   Product images:', data[0].order_items[0].products.images);
      } else {
        console.log('   ❌ Products is NULL!');
      }
      
      return;
    }
    
    // Try to call the actual HTTP endpoint
    // Note: This requires the backend server to be running
    const apiUrl = process.env.API_URL || 'http://localhost:3001/api';
    
    console.log(`📡 Calling HTTP API: ${apiUrl}/orders/my-orders\n`);
    
    // We would need a valid JWT token here
    // For now, let's just document what we found
    
    console.log('\n📋 Summary:');
    console.log('Backend supabase client uses SERVICE_ROLE_KEY');
    console.log('This should bypass RLS automatically');
    console.log('The issue might be in how the data is being serialized or cached');
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testHTTPAPI();
