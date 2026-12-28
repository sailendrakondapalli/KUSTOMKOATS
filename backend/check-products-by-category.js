import 'dotenv/config';
import { supabase } from './config/supabase.js';

async function checkProducts() {
  console.log('🔍 Checking products by category...\n');

  // Get all categories with their subcategories
  const { data: categories, error: catError } = await supabase
    .from('categories')
    .select('id, name, slug')
    .order('sort_order', { ascending: true });

  if (catError) {
    console.error('❌ Error:', catError);
    return;
  }

  for (const cat of categories) {
    console.log(`\n📦 ${cat.name} (${cat.slug})`);
    console.log('═'.repeat(50));

    // Get subcategories
    const { data: subs, error: subError } = await supabase
      .from('subcategories')
      .select('id, name, slug, is_active')
      .eq('category_id', cat.id)
      .order('sort_order', { ascending: true });

    if (subError) {
      console.error('  ❌ Error fetching subcategories:', subError);
      continue;
    }

    if (!subs || subs.length === 0) {
      console.log('  ⚠️  No subcategories found');
      continue;
    }

    for (const sub of subs) {
      // Get product count
      const { count, error: prodError } = await supabase
        .from('products')
        .select('id', { count: 'exact', head: true })
        .eq('subcategory_id', sub.id)
        .eq('is_active', true);

      if (prodError) {
        console.error(`  ❌ Error counting products for ${sub.name}:`, prodError);
        continue;
      }

      const status = sub.is_active ? '✅' : '❌';
      console.log(`  ${status} ${sub.name} (${sub.slug})`);
      console.log(`     Products: ${count || 0}`);
    }
  }

  // Overall stats
  console.log('\n\n📊 Overall Statistics');
  console.log('═'.repeat(50));

  const { count: totalProducts } = await supabase
    .from('products')
    .select('id', { count: 'exact', head: true })
    .eq('is_active', true);

  const { count: totalSubcats } = await supabase
    .from('subcategories')
    .select('id', { count: 'exact', head: true })
    .eq('is_active', true);

  console.log(`Total Active Products: ${totalProducts || 0}`);
  console.log(`Total Active Subcategories: ${totalSubcats || 0}`);
  console.log(`Total Categories: ${categories.length}`);
}

checkProducts().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
