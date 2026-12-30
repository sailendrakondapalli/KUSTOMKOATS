import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

console.log('\n=== Checking Recent Orders ===');
const { data: orders, error } = await supabase
  .from('orders')
  .select('id, display_order_id, order_status, payment_status, created_at')
  .order('created_at', { ascending: false })
  .limit(10);

if (error) {
  console.error('Error:', error);
} else {
  console.log(`\nTotal orders found: ${orders.length}\n`);
  orders.forEach((o, i) => {
    console.log(`${i + 1}. Display Order ID: ${o.display_order_id || 'NULL'}`);
    console.log(`   UUID: ${o.id.substring(0, 8)}`);
    console.log(`   Status: ${o.order_status} / ${o.payment_status}`);
    console.log(`   Created: ${new Date(o.created_at).toLocaleString()}`);
    console.log('');
  });
}

// Check if there's a database default generating display_order_id
console.log('\n=== Checking orders table schema ===');
const { data: columns, error: schemaError } = await supabase.rpc('exec_sql', {
  query: `
    SELECT 
      column_name, 
      column_default, 
      is_nullable, 
      data_type
    FROM information_schema.columns
    WHERE table_name = 'orders' 
    AND column_name IN ('display_order_id', 'id')
    ORDER BY column_name;
  `
});

if (!schemaError && columns) {
  console.log('Orders table columns:');
  console.log(columns);
}
