import { createClient } from '@supabase/supabase-js';
import * as dotenv from 'dotenv';
dotenv.config();

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY);

console.log('\n=== Checking Banners for Xtreme Kolorz ===');
const { data: banners, error: bannerError } = await supabase
  .from('page_banners')
  .select('*')
  .or('page_identifier.eq.category-xtreme-kolorz,page_identifier.eq.category-xtreme-kolors');

if (bannerError) {
  console.error('Banner Error:', bannerError);
} else {
  console.log('Found banners:', banners.length);
  banners.forEach(b => {
    console.log(`\nBanner: ${b.title}`);
    console.log(`Page ID: ${b.page_identifier}`);
    console.log(`Desktop: ${b.desktop_image_url}`);
    console.log(`Mobile: ${b.mobile_image_url}`);
    console.log(`Active: ${b.is_active}`);
  });
}
