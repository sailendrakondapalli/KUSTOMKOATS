import 'dotenv/config';
import { supabase } from './config/supabase.js';
import fs from 'fs';

async function runMigration() {
  console.log('🚀 Running social media links migration...\n');

  try {
    const sql = fs.readFileSync('../ADD_SOCIAL_MEDIA_LINKS.sql', 'utf8');
    
    // Execute the SQL
    const { data, error } = await supabase.rpc('exec_sql', { sql_query: sql });
    
    if (error) {
      // If RPC doesn't exist, try direct approach
      console.log('⚠️  RPC method not available, checking if column exists...\n');
      
      // Check if column exists by querying a product
      const { data: products, error: selectError } = await supabase
        .from('products')
        .select('social_media_links')
        .limit(1);
      
      if (selectError) {
        if (selectError.message.includes('social_media_links')) {
          console.log('❌ Column does not exist. Please run the SQL migration manually.\n');
          console.log('📋 Copy and paste the following SQL into your Supabase SQL Editor:\n');
          console.log('=' .repeat(60));
          console.log(sql);
          console.log('=' .repeat(60));
          return;
        }
        throw selectError;
      }
      
      console.log('✅ Column already exists or was added successfully!');
      console.log('\nSample data structure:');
      console.log(JSON.stringify(products[0]?.social_media_links || { instagram: null, facebook: null, youtube: null }, null, 2));
    } else {
      console.log('✅ Migration executed successfully!');
    }

    // Test by updating a sample product
    console.log('\n📝 Testing: Adding sample social media links to first product...\n');
    
    const { data: testProduct, error: testError } = await supabase
      .from('products')
      .select('id, name, social_media_links')
      .limit(1)
      .single();

    if (testError) {
      console.log('⚠️  No products found to test with');
      return;
    }

    console.log(`Found product: ${testProduct.name} (${testProduct.id})`);
    console.log(`Current social_media_links:`, testProduct.social_media_links);

    // Update with test data
    const testLinks = {
      instagram: 'https://www.instagram.com/reel/example',
      facebook: 'https://www.facebook.com/watch?v=example',
      youtube: 'https://www.youtube.com/watch?v=example'
    };

    const { error: updateError } = await supabase
      .from('products')
      .update({ social_media_links: testLinks })
      .eq('id', testProduct.id);

    if (updateError) {
      console.log('❌ Error updating test product:', updateError);
      return;
    }

    console.log('✅ Successfully updated product with test social media links!');
    console.log('\n🎉 Migration and test completed successfully!');
    console.log('\nNext steps:');
    console.log('1. Go to: http://localhost:5173/admin/products');
    console.log('2. Edit any product');
    console.log('3. Scroll to "Social Media Demo Links" section');
    console.log('4. Add Instagram, Facebook, or YouTube links');
    console.log('5. Save and view the product detail page');
    console.log('6. Social media icons will appear if links are provided!\n');

  } catch (err) {
    console.error('❌ Migration failed:', err);
    console.log('\n📋 Please run the SQL migration manually from ADD_SOCIAL_MEDIA_LINKS.sql');
  }
}

runMigration().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
