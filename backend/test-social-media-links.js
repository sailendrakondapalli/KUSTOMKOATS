import 'dotenv/config';
import { supabase } from './config/supabase.js';

async function testSocialMediaLinks() {
  console.log('🧪 Testing Social Media Links Feature\n');
  console.log('=' .repeat(60));

  try {
    // Step 1: Check if we can query the column
    console.log('\n📋 Step 1: Checking if social_media_links column exists...\n');
    
    const { data: products, error: selectError } = await supabase
      .from('products')
      .select('id, name, social_media_links')
      .limit(3);
    
    if (selectError) {
      if (selectError.message && selectError.message.includes('social_media_links')) {
        console.log('❌ Column "social_media_links" does NOT exist in the products table.');
        console.log('\n🔧 ACTION REQUIRED: Add the column manually');
        console.log('\n📝 Instructions:');
        console.log('1. Go to your Supabase Dashboard');
        console.log('2. Navigate to SQL Editor');
        console.log('3. Run the SQL from: ADD_SOCIAL_MEDIA_LINKS.sql\n');
        console.log('Or run this SQL directly:\n');
        console.log('ALTER TABLE products ADD COLUMN social_media_links JSONB DEFAULT \'{"instagram": null, "facebook": null, "youtube": null}\'::jsonb;\n');
        return;
      }
      throw selectError;
    }

    console.log('✅ Column exists! Found ' + products.length + ' products\n');
    
    // Step 2: Show current state
    console.log('📊 Current Social Media Links State:\n');
    products.forEach((p, i) => {
      console.log(`${i + 1}. ${p.name} (${p.id})`);
      console.log(`   Links: ${JSON.stringify(p.social_media_links || 'null')}\n`);
    });

    // Step 3: Test updating a product
    if (products.length > 0) {
      const testProduct = products[0];
      console.log(`\n🔧 Step 2: Testing update on "${testProduct.name}"...\n`);
      
      const testLinks = {
        instagram: 'https://www.instagram.com/reel/test123',
        facebook: 'https://www.facebook.com/watch?v=test456',
        youtube: 'https://www.youtube.com/watch?v=test789'
      };

      const { data: updated, error: updateError } = await supabase
        .from('products')
        .update({ social_media_links: testLinks })
        .eq('id', testProduct.id)
        .select('id, name, social_media_links')
        .single();

      if (updateError) {
        console.log('❌ Update failed:', updateError.message);
        return;
      }

      console.log('✅ Successfully updated!');
      console.log('   New links:', JSON.stringify(updated.social_media_links, null, 2));

      // Step 4: Verify the update
      console.log('\n✔️  Step 3: Verifying update...\n');
      
      const { data: verified, error: verifyError } = await supabase
        .from('products')
        .select('id, name, social_media_links')
        .eq('id', testProduct.id)
        .single();

      if (verifyError) {
        console.log('❌ Verification failed:', verifyError.message);
        return;
      }

      console.log('✅ Verification successful!');
      console.log('   Product:', verified.name);
      console.log('   Links:', JSON.stringify(verified.social_media_links, null, 2));

      console.log('\n' + '=' .repeat(60));
      console.log('\n🎉 ALL TESTS PASSED!\n');
      console.log('✅ Database column exists');
      console.log('✅ Can read social_media_links');
      console.log('✅ Can update social_media_links');
      console.log('✅ Can verify updates\n');
      
      console.log('🎯 Next Steps:');
      console.log('1. Open: http://localhost:5173/admin/products');
      console.log('2. Edit any product');
      console.log('3. Go to "Technical Details" tab');
      console.log('4. Scroll down to "🎥 Social Media Demo Links"');
      console.log('5. Add Instagram, Facebook, or YouTube links');
      console.log('6. Save the product');
      console.log('7. View the product detail page');
      console.log('8. Social media icons will appear below usage steps!\n');
      console.log(`📺 Test product: http://localhost:5173/product/${testProduct.id}\n`);
    }

  } catch (err) {
    console.error('\n❌ Test failed:', err.message);
    console.error('Stack:', err.stack);
  }
}

testSocialMediaLinks().then(() => process.exit(0)).catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
