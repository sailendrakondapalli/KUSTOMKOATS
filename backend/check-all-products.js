import 'dotenv/config';
import { supabase } from './config/supabase.js';

async function checkAllProducts() {
  console.log('🔍 Checking ALL products (including inactive)...\n');

  const { data: products, error, count } = await supabase
    .from('products')
    .select('id, name, sku, is_active, subcategory_id', { count: 'exact' })
    .order('created_at', { ascending: false })
    .limit(20);

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  console.log(`\n📊 Total products in database: ${count || 0}\n`);

  if (!products || products.length === 0) {
    console.log('⚠️  No products found in the database!');
    console.log('\nYou need to add products to see them on the website.');
    console.log('Products can be added through:');
    console.log('  1. Admin panel at /admin/products');
    console.log('  2. Database insert');
    return;
  }

  console.log(`Showing first ${products.length} products:\n`);

  for (const prod of products) {
    const status = prod.is_active ? '✅ Active' : '❌ Inactive';
    console.log(`${status} - ${prod.name}`);
    console.log(`  SKU: ${prod.sku || 'N/A'}`);
    console.log(`  Subcategory ID: ${prod.subcategory_id || '⚠️  No subcategory'}`);
    console.log(`  ID: ${prod.id}\n`);
  }

  // Count by status
  const { count: activeCount } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('is_active', true);

  const { count: inactiveCount } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('is_active', false);

  console.log('\n📈 Product Status Summary:');
  console.log(`  Active: ${activeCount || 0}`);
  console.log(`  Inactive: ${inactiveCount || 0}`);
  console.log(`  Total: ${count || 0}`);
}

checkAllProducts().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
