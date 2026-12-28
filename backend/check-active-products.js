import 'dotenv/config';
import { supabase } from './config/supabase.js';

async function checkActiveProducts() {
  console.log('🔍 Checking product status...\n');

  // Count by status
  const { count: activeCount } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'Active');

  const { count: inactiveCount } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('status', 'Inactive');

  const { count: totalCount } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true });

  console.log('📊 Product Status:');
  console.log(`  ✅ Active: ${activeCount || 0}`);
  console.log(`  ❌ Inactive: ${inactiveCount || 0}`);
  console.log(`  📦 Total: ${totalCount || 0}\n`);

  // Check products by subcategory
  const { data: products } = await supabase
    .from('products')
    .select('subcategory_id, subcategory, status')
    .eq('status', 'Active')
    .limit(200);

  if (products && products.length > 0) {
    const bySubcat = {};
    products.forEach(p => {
      const sub = p.subcategory || 'Unknown';
      if (!bySubcat[sub]) bySubcat[sub] = 0;
      bySubcat[sub]++;
    });

    console.log('📦 Active Products by Subcategory:');
    Object.entries(bySubcat)
      .sort((a, b) => b[1] - a[1])
      .forEach(([sub, count]) => {
        console.log(`  ${sub}: ${count} products`);
      });
  }
}

checkActiveProducts().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
