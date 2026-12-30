import { supabase } from './config/supabase.js';

async function testMyOrdersAPI() {
  console.log('🔍 Testing /my-orders API response structure...\n');
  
  try {
    // First, let's get a user ID with orders
    const { data: ordersCheck, error: checkError } = await supabase
      .from('orders')
      .select('user_id, id, display_order_id')
      .not('user_id', 'is', null)
      .limit(1);
    
    if (checkError || !ordersCheck || ordersCheck.length === 0) {
      console.log('❌ No orders found in database');
      return;
    }
    
    const userId = ordersCheck[0].user_id;
    console.log(`✅ Found user with orders: ${userId}`);
    console.log(`   Order ID: ${ordersCheck[0].display_order_id || ordersCheck[0].id}\n`);
    
    // Now fetch orders with products as the API does
    const { data, error } = await supabase
      .from('orders')
      .select('*, order_items(*, products(*))')
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(1);
    
    if (error) {
      console.error('❌ Query error:', error);
      return;
    }
    
    if (!data || data.length === 0) {
      console.log('❌ No orders returned');
      return;
    }
    
    const order = data[0];
    console.log('📦 Order structure:');
    console.log('   Order ID:', order.display_order_id || order.id);
    console.log('   Has order_items?', !!order.order_items);
    console.log('   Number of items:', order.order_items?.length || 0);
    console.log('');
    
    if (order.order_items && order.order_items.length > 0) {
      order.order_items.forEach((item, idx) => {
        console.log(`📦 Item ${idx + 1}:`);
        console.log('   Item ID:', item.id);
        console.log('   Quantity:', item.quantity);
        console.log('   Price:', item.price);
        console.log('   Has products?', !!item.products);
        console.log('   Products type:', typeof item.products);
        console.log('   Products value:', item.products);
        
        if (item.products) {
          console.log('   Product name:', item.products.name);
          console.log('   Product images:', item.products.images);
          console.log('   Product display_product_id:', item.products.display_product_id);
        }
        console.log('');
      });
    }
    
    console.log('\n✅ Full API response structure:');
    console.log(JSON.stringify(data, null, 2));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testMyOrdersAPI();
