#!/usr/bin/env node
/**
 * ============================================================================
 * FTP to Supabase Storage Migration Script
 * ============================================================================
 * 
 * This script migrates existing product images from Hostinger FTP to Supabase Storage.
 * 
 * FEATURES:
 * - Non-destructive: Never deletes FTP files automatically
 * - Dry-run mode: Preview changes without executing
 * - Detailed reporting: Generates migration report with success/failure details
 * - Error recovery: Continues on individual failures
 * - Database updates: Only updates URLs after successful upload
 * - Verification: Checks file accessibility before and after migration
 * 
 * USAGE:
 *   node migrate-ftp-to-supabase.js --dry-run          # Preview only
 *   node migrate-ftp-to-supabase.js --execute          # Execute migration
 *   node migrate-ftp-to-supabase.js --execute --limit 10  # Migrate only 10 products
 * 
 * ============================================================================
 */

import { createClient } from '@supabase/supabase-js';
import * as ftp from 'basic-ftp';
import https from 'https';
import http from 'http';
import dotenv from 'dotenv';
import fs from 'fs/promises';
import path from 'path';
import { uploadProductMedia } from './services/supabaseStorage.js';

dotenv.config();

// Configuration
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
const FTP_HOST = process.env.FTP_HOST || '46.202.161.242';
const FTP_PORT = parseInt(process.env.FTP_PORT || '21');
const FTP_USER = process.env.FTP_USER || 'u901275346.kustomkoats.in';
const FTP_PASSWORD = process.env.FTP_PASSWORD;
const FTP_UPLOAD_DIR = '/public_html/uploads';
const PUBLIC_FILE_URL = process.env.PUBLIC_FILE_URL || 'https://www.kustomkoats.in/uploads';

if (!SUPABASE_URL || !SUPABASE_SERVICE_KEY || !FTP_PASSWORD) {
  console.error('❌ Missing required environment variables');
  console.error('   Required: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, FTP_PASSWORD');
  process.exit(1);
}

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_KEY);

// Parse command line arguments
const args = process.argv.slice(2);
const isDryRun = args.includes('--dry-run') || !args.includes('--execute');
const limitIndex = args.indexOf('--limit');
const productLimit = limitIndex !== -1 ? parseInt(args[limitIndex + 1]) : null;

// Statistics
const stats = {
  totalProducts: 0,
  processedProducts: 0,
  skippedProducts: 0,
  migratedImages: 0,
  failedImages: 0,
  databaseUpdates: 0,
  errors: [],
};

/**
 * Get FTP client connection
 */
async function getFTPClient() {
  const client = new ftp.Client();
  client.ftp.timeout = 60000; // 60 second timeout
  
  try {
    await client.access({
      host: FTP_HOST,
      port: FTP_PORT,
      user: FTP_USER,
      password: FTP_PASSWORD,
      secure: false,
    });
    return client;
  } catch (error) {
    console.error('❌ FTP Connection Error:', error.message);
    throw error;
  }
}

/**
 * Check if URL is accessible
 */
async function isUrlAccessible(url) {
  return new Promise((resolve) => {
    try {
      const urlObj = new URL(url);
      const client = urlObj.protocol === 'https:' ? https : http;
      
      const req = client.request(url, { method: 'HEAD', timeout: 10000 }, (res) => {
        resolve(res.statusCode === 200);
      });
      
      req.on('error', () => resolve(false));
      req.on('timeout', () => {
        req.destroy();
        resolve(false);
      });
      
      req.end();
    } catch (error) {
      resolve(false);
    }
  });
}

/**
 * Check if URL is a Hostinger FTP URL
 */
function isHostingerUrl(url) {
  return url && (
    url.includes('kustomkoats.in/uploads') || 
    url.includes('46.202.161.242')
  );
}

/**
 * Check if URL is already a Supabase Storage URL
 */
function isSupabaseUrl(url) {
  return url && url.includes('supabase.co/storage/v1/object/public/');
}

/**
 * Download file from FTP
 */
async function downloadFromFTP(ftpClient, remotePath) {
  try {
    const chunks = [];
    await ftpClient.downloadTo(
      {
        write: (chunk) => chunks.push(chunk),
        end: () => {},
      },
      remotePath
    );
    return Buffer.concat(chunks);
  } catch (error) {
    throw new Error(`FTP download failed: ${error.message}`);
  }
}

/**
 * Migrate a single image
 */
async function migrateImage(ftpClient, productId, oldUrl) {
  try {
    // Skip if already Supabase URL
    if (isSupabaseUrl(oldUrl)) {
      console.log(`  ℹ️  Already on Supabase: ${oldUrl}`);
      return { skipped: true, url: oldUrl };
    }

    // Skip if not Hostinger URL
    if (!isHostingerUrl(oldUrl)) {
      console.log(`  ⚠️  Not a Hostinger URL: ${oldUrl}`);
      return { skipped: true, url: oldUrl };
    }

    // Check if old URL is accessible
    const isAccessible = await isUrlAccessible(oldUrl);
    if (!isAccessible) {
      console.log(`  ⚠️  Image not accessible: ${oldUrl}`);
      stats.errors.push({
        productId,
        url: oldUrl,
        error: 'Image not accessible on FTP',
      });
      return { skipped: true, url: oldUrl };
    }

    if (isDryRun) {
      console.log(`  [DRY RUN] Would migrate: ${oldUrl}`);
      return { dryRun: true, url: oldUrl };
    }

    // Extract path from URL
    const urlPath = oldUrl.replace(PUBLIC_FILE_URL, '');
    const remotePath = `${FTP_UPLOAD_DIR}${urlPath}`;
    const filename = path.basename(oldUrl);

    // Download from FTP
    console.log(`  📥 Downloading: ${filename}`);
    const buffer = await downloadFromFTP(ftpClient, remotePath);

    // Determine mime type based on extension
    const ext = path.extname(filename).toLowerCase();
    const mimeTypes = {
      '.jpg': 'image/jpeg',
      '.jpeg': 'image/jpeg',
      '.png': 'image/png',
      '.gif': 'image/gif',
      '.webp': 'image/webp',
      '.svg': 'image/svg+xml',
    };
    const mimetype = mimeTypes[ext] || 'image/jpeg';

    // Upload to Supabase Storage
    console.log(`  ☁️  Uploading to Supabase Storage...`);
    const result = await uploadProductMedia(
      buffer,
      productId,
      'images',
      filename,
      mimetype
    );

    // Verify new URL is accessible
    const newUrlAccessible = await isUrlAccessible(result.url);
    if (!newUrlAccessible) {
      throw new Error('Uploaded file not accessible');
    }

    console.log(`  ✅ Migrated: ${filename} → ${result.url}`);
    stats.migratedImages++;

    return {
      success: true,
      oldUrl,
      newUrl: result.url,
    };
  } catch (error) {
    console.error(`  ❌ Failed to migrate ${oldUrl}: ${error.message}`);
    stats.failedImages++;
    stats.errors.push({
      productId,
      url: oldUrl,
      error: error.message,
    });
    return {
      failed: true,
      oldUrl,
      error: error.message,
    };
  }
}

/**
 * Migrate product images
 */
async function migrateProduct(ftpClient, product) {
  const { id, name, sku, custom_id, images, video_urls } = product;
  const identifier = sku || custom_id || name;

  console.log(`\n📦 Product: ${identifier} (${id})`);
  console.log(`   Images: ${images?.length || 0}`);

  if (!images || images.length === 0) {
    console.log('   ⏭️  No images to migrate');
    stats.skippedProducts++;
    return;
  }

  const migrationResults = [];

  for (const imageUrl of images) {
    const result = await migrateImage(ftpClient, id, imageUrl);
    migrationResults.push(result);
  }

  // Update database only if all images migrated successfully
  const successfulMigrations = migrationResults.filter(r => r.success);
  const failedMigrations = migrationResults.filter(r => r.failed);
  const skippedMigrations = migrationResults.filter(r => r.skipped || r.dryRun);

  if (successfulMigrations.length > 0 && failedMigrations.length === 0 && !isDryRun) {
    const newImageUrls = migrationResults.map(r => r.newUrl || r.url);
    
    console.log(`   💾 Updating database with ${newImageUrls.length} URLs...`);
    const { error } = await supabase
      .from('products')
      .update({ images: newImageUrls })
      .eq('id', id);

    if (error) {
      console.error(`   ❌ Database update failed: ${error.message}`);
      stats.errors.push({
        productId: id,
        error: `Database update failed: ${error.message}`,
      });
    } else {
      console.log(`   ✅ Database updated`);
      stats.databaseUpdates++;
    }
  } else if (isDryRun) {
    console.log(`   [DRY RUN] Would update database with ${migrationResults.length} URLs`);
  } else if (failedMigrations.length > 0) {
    console.log(`   ⚠️  Skipping database update due to ${failedMigrations.length} failed migrations`);
  }

  stats.processedProducts++;
}

/**
 * Main migration function
 */
async function runMigration() {
  console.log('============================================================================');
  console.log('🚀 FTP to Supabase Storage Migration');
  console.log('============================================================================');
  console.log(`Mode: ${isDryRun ? '🔍 DRY RUN (no changes will be made)' : '⚡ EXECUTE'}`);
  if (productLimit) {
    console.log(`Limit: ${productLimit} products`);
  }
  console.log('============================================================================\n');

  let ftpClient;

  try {
    // Connect to FTP
    console.log('📡 Connecting to FTP server...');
    ftpClient = await getFTPClient();
    console.log('✅ FTP connected\n');

    // Fetch all products with FTP images
    console.log('📊 Fetching products from database...');
    let query = supabase
      .from('products')
      .select('id, name, sku, custom_id, images, video_urls')
      .not('images', 'is', null);

    if (productLimit) {
      query = query.limit(productLimit);
    }

    const { data: products, error } = await query;

    if (error) {
      throw new Error(`Failed to fetch products: ${error.message}`);
    }

    stats.totalProducts = products.length;
    console.log(`✅ Found ${products.length} products\n`);

    // Filter products that need migration
    const productsToMigrate = products.filter(p => {
      return p.images && p.images.length > 0 && p.images.some(url => isHostingerUrl(url));
    });

    console.log(`📋 Products needing migration: ${productsToMigrate.length}`);
    console.log(`⏭️  Products already migrated or with no images: ${products.length - productsToMigrate.length}\n`);

    // Migrate each product
    for (const product of productsToMigrate) {
      await migrateProduct(ftpClient, product);
    }

    // Generate report
    console.log('\n============================================================================');
    console.log('📊 Migration Summary');
    console.log('============================================================================');
    console.log(`Mode:                ${isDryRun ? 'DRY RUN' : 'EXECUTE'}`);
    console.log(`Total products:      ${stats.totalProducts}`);
    console.log(`Processed products:  ${stats.processedProducts}`);
    console.log(`Skipped products:    ${stats.skippedProducts}`);
    console.log(`Migrated images:     ${stats.migratedImages}`);
    console.log(`Failed images:       ${stats.failedImages}`);
    console.log(`Database updates:    ${stats.databaseUpdates}`);
    console.log(`Errors:              ${stats.errors.length}`);
    console.log('============================================================================\n');

    if (stats.errors.length > 0) {
      console.log('⚠️  Errors encountered:\n');
      stats.errors.forEach((err, idx) => {
        console.log(`${idx + 1}. Product ${err.productId}`);
        if (err.url) console.log(`   URL: ${err.url}`);
        console.log(`   Error: ${err.error}\n`);
      });
    }

    // Save report to file
    const reportFileName = `migration-report-${new Date().toISOString().replace(/:/g, '-').split('.')[0]}.json`;
    await fs.writeFile(
      reportFileName,
      JSON.stringify({
        mode: isDryRun ? 'dry-run' : 'execute',
        timestamp: new Date().toISOString(),
        stats,
      }, null, 2)
    );
    console.log(`📄 Report saved to: ${reportFileName}\n`);

    if (isDryRun) {
      console.log('💡 To execute the migration, run:');
      console.log('   node migrate-ftp-to-supabase.js --execute\n');
    } else {
      console.log('✅ Migration complete!\n');
      console.log('⚠️  IMPORTANT NOTES:');
      console.log('   1. Original FTP files have NOT been deleted');
      console.log('   2. Verify migrated images on the website before deleting FTP files');
      console.log('   3. Keep FTP files as backup until verification is complete\n');
    }

  } catch (error) {
    console.error('\n❌ Migration failed:', error.message);
    console.error(error.stack);
    process.exit(1);
  } finally {
    if (ftpClient) {
      ftpClient.close();
      console.log('🔌 FTP connection closed');
    }
  }
}

// Run migration
runMigration()
  .then(() => {
    process.exit(0);
  })
  .catch((error) => {
    console.error('Fatal error:', error);
    process.exit(1);
  });
