import 'dotenv/config';
import { supabase } from './config/supabase.js';

async function checkCategories() {
  console.log('🔍 Checking categories...\n');

  const { data: categories, error } = await supabase
    .from('categories')
    .select('id, name, slug, is_active')
    .order('sort_order', { ascending: true });

  if (error) {
    console.error('❌ Error fetching categories:', error);
    return;
  }

  if (!categories || categories.length === 0) {
    console.log('⚠️  No categories found in database');
    return;
  }

  console.log(`Found ${categories.length} categories:\n`);
  categories.forEach((cat, idx) => {
    console.log(`${idx + 1}. ${cat.name}`);
    console.log(`   Slug: ${cat.slug || '⚠️  NO SLUG'}`);
    console.log(`   Active: ${cat.is_active ? '✅' : '❌'}`);
    console.log(`   ID: ${cat.id}\n`);
  });

  // Check for categories without slugs
  const noSlug = categories.filter(c => !c.slug);
  if (noSlug.length > 0) {
    console.log('\n⚠️  Categories missing slugs:');
    noSlug.forEach(c => console.log(`   - ${c.name} (ID: ${c.id})`));
  }
}

checkCategories().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
