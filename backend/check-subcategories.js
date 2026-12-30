import { supabase } from './config/supabase.js';

async function checkSubcategories() {
  const { data, error } = await supabase
    .from('subcategories')
    .select('*')
    .order('subcategory_code');
  
  if (error) {
    console.error('Error:', error);
    return;
  }
  
  console.log('\n📋 Available Subcategories:\n');
  console.log(JSON.stringify(data, null, 2));
  
  console.log('\n');
  process.exit(0);
}

checkSubcategories();
