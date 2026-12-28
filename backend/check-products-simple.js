import 'dotenv/config';
import { supabase } from './config/supabase.js';

async function checkProducts() {
  console.log('🔍 Checking products...\n');

  const { data: products, error, count } = await supabase
    .from('products')
    .select('*', { count: 'exact' })
    .limit(5);

  if (error) {
    console.error('❌ Error:', error);
    return;
  }

  console.log(`\n📊 Total products: ${count || 0}\n`);

  if (!products || products.length === 0) {
    console.log('⚠️  NO PRODUCTS IN DATABASE');
    console.log('\nTo add products:');
    console.log('  1. Go to: http://localhost:5173/admin/products');
    console.log('  2. Click "Add New Product"');
    console.log('  3. Fill in product details and save');
    return;
  }

  console.log('Sample product structure:');
  console.log(JSON.stringify(products[0], null, 2));

  console.log(`\n\nShowing ${products.length} products:\n`);
  products.forEach((p, i) => {
    console.log(`${i + 1}. ${p.name || 'Unnamed'}`);
    console.log(`   SKU: ${p.sku || 'N/A'}`);
    console.log(`   Subcategory ID: ${p.subcategory_id || 'N/A'}`);
    console.log(`   ID: ${p.id}\n`);
  });
}

checkProducts().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
