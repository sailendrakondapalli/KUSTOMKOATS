import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

console.log('\n=== Testing Orders Query with Products ===');

const { data, error } = await supabase
  .from('orders')
  .select('*, order_items(*, products(*))')
  .limit(1);

if (error) {
  console.error('Error:', error);
} else {
  console.log('\nOrder Data:');
  console.log(JSON.stringify(data, null, 2));
  
  if (data[0]?.order_items?.[0]?.products) {
    console.log('\n✅ Products data is loaded!');
    console.log('Product name:', data[0].order_items[0].products.name);
  } else {
    console.log('\n❌ Products data is NOT loaded');
  }
}
