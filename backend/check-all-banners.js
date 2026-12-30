import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

console.log('\n=== ALL Banners in Database ===');
const { data: banners, error } = await supabase
  .from('page_banners')
  .select('*')
  .order('created_at', { ascending: false });

if (error) {
  console.error('Error:', error);
} else {
  console.log(`Total banners: ${banners.length}\n`);
  banners.forEach((b, i) => {
    console.log(`${i + 1}. "${b.title}"`);
    console.log(`   Page: ${b.page_identifier}`);
    console.log(`   Desktop: ${b.desktop_image_url ? 'Yes' : 'No'}`);
    console.log(`   Mobile: ${b.mobile_image_url ? 'Yes' : 'No'}`);
    console.log(`   Active: ${b.is_active}`);
    console.log('');
  });
}
