import { createClient } from '@supabase/supabase-js';
import { migrateProductMedia } from '../services/hierarchicalFtpStorage.js';
import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Migrate all products with media to new hierarchical structure
 * Run with: node backend/scripts/migrateAllProductMedia.js
 */
async function migrateAllProducts() {
  console.log('===================================');
  console.log('Product Media Migration Tool');
  console.log('===================================\n');

  try {
    // Fetch all products with images and required metadata
    console.log('[1/5] Fetching products from database...');
    const { data: products, error } = await supabase
      .from('products')
      .select(`
        id,
        name,
        sku,
        images,
        video_urls,
        subcategory_id,
        subcategories (
          id,
          name,
          category_id,
          categories (
            id,
            name
          )
        )
      `)
      .not('images', 'is', null)
      .not('sku', 'is', null)
      .not('subcategory_id', 'is', null);

    if (error) {
      throw new Error(`Failed to fetch products: ${error.message}`);
    }

    console.log(`Found ${products.length} products with media\n`);

    // Filter products that have valid metadata
    const validProducts = products.filter(p => 
      p.sku && 
      p.subcategory_id && 
      p.subcategories && 
      p.subcategories.category_id &&
      p.images &&
      p.images.length > 0
    );

    console.log(`${validProducts.length} products are ready for migration`);
    console.log(`${products.length - validProducts.length} products skipped (missing metadata)\n`);

    if (validProducts.length === 0) {
      console.log('No products to migrate. Exiting.');
      return;
    }

    // Ask for confirmation
    console.log('[2/5] Migration will:');
    console.log('  - Upload files to new hierarchical structure');
    console.log('  - Update database with new URLs');
    console.log('  - Delete old files after verification');
    console.log('\nPress Ctrl+C to cancel, or wait 5 seconds to continue...\n');

    await new Promise(resolve => setTimeout(resolve, 5000));

    // Migrate each product
    console.log('[3/5] Starting migration...\n');
    const results = {
      total: validProducts.length,
      successful: 0,
      failed: 0,
      details: [],
    };

    for (let i = 0; i < validProducts.length; i++) {
      const product = validProducts[i];
      const progress = `[${i + 1}/${validProducts.length}]`;

      console.log(`${progress} Migrating: ${product.name} (SKU: ${product.sku})`);

      try {
        const oldImages = product.images || [];
        
        if (oldImages.length === 0) {
          console.log(`  → Skipped (no images)`);
          continue;
        }

        // Migrate images
        const migrationResult = await migrateProductMedia(product.id, oldImages);

        if (migrationResult.failed.length > 0) {
          console.log(`  ⚠ Partial success: ${migrationResult.migrated.length} migrated, ${migrationResult.failed.length} failed`);
          results.failed++;
          results.details.push({
            productId: product.id,
            name: product.name,
            sku: product.sku,
            status: 'partial',
            migrated: migrationResult.migrated.length,
            failed: migrationResult.failed.length,
            errors: migrationResult.failed,
          });
        } else {
          console.log(`  ✓ Success: ${migrationResult.migrated.length} files migrated`);

          // Update database with new URLs
          const newImageUrls = migrationResult.migrated.map(m => m.newUrl);
          const { error: updateError } = await supabase
            .from('products')
            .update({ images: newImageUrls })
            .eq('id', product.id);

          if (updateError) {
            console.log(`  ⚠ Database update failed: ${updateError.message}`);
            results.failed++;
          } else {
            console.log(`  ✓ Database updated`);

            // Delete old files
            for (const migration of migrationResult.migrated) {
              try {
                const { deleteFromHostinger } = await import('../services/ftpStorage.js');
                await deleteFromHostinger(migration.oldUrl);
              } catch (err) {
                console.log(`  ⚠ Could not delete old file: ${migration.oldUrl}`);
              }
            }

            results.successful++;
            results.details.push({
              productId: product.id,
              name: product.name,
              sku: product.sku,
              status: 'success',
              migrated: migrationResult.migrated.length,
            });
          }
        }

        // Add delay to avoid overwhelming FTP server
        await new Promise(resolve => setTimeout(resolve, 1000));

      } catch (err) {
        console.log(`  ✗ Failed: ${err.message}`);
        results.failed++;
        results.details.push({
          productId: product.id,
          name: product.name,
          sku: product.sku,
          status: 'failed',
          error: err.message,
        });
      }

      console.log('');
    }

    // Print summary
    console.log('\n[4/5] Migration Summary');
    console.log('===================================');
    console.log(`Total products: ${results.total}`);
    console.log(`Successful: ${results.successful}`);
    console.log(`Failed: ${results.failed}`);
    console.log('===================================\n');

    // Print failures
    if (results.failed > 0) {
      console.log('[5/5] Failed Products:');
      results.details
        .filter(d => d.status !== 'success')
        .forEach(detail => {
          console.log(`  - ${detail.name} (${detail.sku})`);
          if (detail.error) {
            console.log(`    Error: ${detail.error}`);
          }
          if (detail.errors) {
            detail.errors.forEach(e => {
              console.log(`    - ${e.oldUrl}: ${e.error}`);
            });
          }
        });
    } else {
      console.log('[5/5] ✓ All products migrated successfully!');
    }

    console.log('\n✓ Migration complete!\n');

  } catch (error) {
    console.error('\n✗ Migration failed:', error.message);
    process.exit(1);
  }
}

// Run migration
migrateAllProducts()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
