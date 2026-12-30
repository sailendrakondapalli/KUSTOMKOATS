import { supabase } from './config/supabase.js';

async function testAPIEndpoint() {
  console.log('🔍 Testing /my-orders API endpoint (simulating frontend call)...\n');
  
  try {
    // First, get a user with orders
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
    console.log(`✅ Found user with orders: ${userId}\n`);
    
    // Sign in as this user to get a token (or use an existing session)
    // For now, let's simulate what the backend route does
    console.log('📡 Simulating backend /my-orders route query...\n');
    
    const { data, error, count } = await supabase
      .from('orders')
      .select('*, order_items(*, products(*))', { count: 'exact' })
      .eq('user_id', userId)
      .range(0, 19)
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Query error:', error);
      console.error('   Error message:', error.message);
      console.error('   Error details:', error.details);
      console.error('   Error hint:', error.hint);
      return;
    }
    
    if (!data || data.length === 0) {
      console.log('❌ No orders returned');
      return;
    }
    
    console.log(`✅ Query successful! Returned ${data.length} order(s)\n`);
    
    const order = data[0];
    console.log('📦 First Order Structure:');
    console.log('   Order ID:', order.display_order_id || order.id);
    console.log('   Has order_items?', !!order.order_items);
    console.log('   Number of items:', order.order_items?.length || 0);
    console.log('');
    
    if (order.order_items && order.order_items.length > 0) {
      const item = order.order_items[0];
      console.log('📦 First Item:');
      console.log('   Item ID:', item.id);
      console.log('   Product ID:', item.product_id);
      console.log('   Quantity:', item.quantity);
      console.log('   Price:', item.price);
      console.log('   Has products object?', !!item.products);
      console.log('   Products is null?', item.products === null);
      console.log('   Products type:', typeof item.products);
      console.log('');
      
      if (item.products === null) {
        console.log('⚠️  PROBLEM FOUND: products is NULL!');
        console.log('   This means the join failed or RLS is blocking it\n');
        
        // Try to fetch the product directly
        console.log('🔍 Testing direct product query...');
        const { data: productData, error: productError } = await supabase
          .from('products')
          .select('*')
          .eq('id', item.product_id)
          .single();
        
        if (productError) {
          console.error('❌ Direct product query failed:', productError.message);
          console.log('   This confirms RLS is blocking product access!\n');
        } else {
          console.log('✅ Direct product query worked!');
          console.log('   Product name:', productData.name);
          console.log('   Product images:', productData.images);
          console.log('\n⚠️  RLS allows direct queries but NOT nested joins!');
        }
      } else {
        console.log('✅ Products data loaded:');
        console.log('   Product name:', item.products.name);
        console.log('   Product images:', item.products.images);
        console.log('   Product display_product_id:', item.products.display_product_id);
      }
    }
    
    console.log('\n📄 Full Response (first order):');
    console.log(JSON.stringify(data[0], null, 2));
    
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
}

testAPIEndpoint();
