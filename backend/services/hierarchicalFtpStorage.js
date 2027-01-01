/**
 * ============================================================================
 * DEPRECATED: Hierarchical FTP Storage Service
 * ============================================================================
 * 
 * ⚠️  THIS FILE IS DEPRECATED AND SCHEDULED FOR REMOVAL
 * 
 * This hierarchical FTP service is NO LONGER USED for new uploads.
 * All new media uploads now use Supabase Storage (see supabaseStorage.js)
 * 
 * This file is ONLY kept temporarily for:
 * - The migration script (migrate-ftp-to-supabase.js)
 * - Legacy FTP file cleanup operations
 * - Historical reference
 * 
 * REMOVAL TIMELINE:
 * - Keep until all FTP images are migrated to Supabase Storage
 * - Delete after 2-4 weeks of successful production operation
 * - See POST_MIGRATION_CLEANUP.md for removal instructions
 * 
 * DO NOT use this service for new features or uploads!
 * Use backend/services/supabaseStorage.js instead
 * 
 * ============================================================================
 */

import * as ftp from 'basic-ftp';
import { Readable } from 'stream';
import path from 'path';
import { createClient } from '@supabase/supabase-js';

const FTP_CONFIG = {
  host: process.env.FTP_HOST || '46.202.161.242',
  port: parseInt(process.env.FTP_PORT || '21'),
  user: process.env.FTP_USER || 'u901275346.kustomkoats.in',
  password: process.env.FTP_PASSWORD,
  secure: false,
};

const PUBLIC_FILE_URL = process.env.PUBLIC_FILE_URL || 'https://www.kustomkoats.in/uploads';
const FTP_UPLOAD_DIR = '/public_html/uploads';
const BASE_DIR = 'kustom_koats';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Get FTP client connection
 */
async function getFTPClient() {
  const client = new ftp.Client();
  client.ftp.verbose = process.env.NODE_ENV === 'development';
  await client.access(FTP_CONFIG);
  return client;
}

/**
 * Sanitize filename to prevent path traversal and invalid characters
 */
function sanitizeFilename(filename) {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .substring(0, 255);
}

/**
 * Validate file type
 */
function validateFileType(filename, allowedTypes) {
  const ext = path.extname(filename).toLowerCase();
  const imageTypes = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'];
  const videoTypes = ['.mp4', '.webm', '.mov', '.avi'];
  
  if (allowedTypes === 'image') {
    return imageTypes.includes(ext);
  } else if (allowedTypes === 'video') {
    return videoTypes.includes(ext);
  }
  return false;
}

/**
 * Get product details from database with category and subcategory names
 */
async function getProductDetails(productId) {
  const { data, error } = await supabase
    .from('products')
    .select(`
      id,
      sku,
      custom_id,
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
    .eq('id', productId)
    .single();

  if (error || !data) {
    throw new Error(`Product not found: ${productId}`);
  }

  // Use sku or fallback to custom_id
  const skuValue = data.sku || data.custom_id;
  
  if (!skuValue) {
    throw new Error(`Product ${productId} has no SKU or Custom ID`);
  }

  if (!data.subcategory_id || !data.subcategories) {
    throw new Error(`Product ${productId} has no subcategory assigned`);
  }

  return {
    productId: data.id,
    sku: skuValue, // Use sku or custom_id
    subcategoryId: data.subcategories.id,
    subcategoryName: data.subcategories.name,
    categoryId: data.subcategories.categories.id,
    categoryName: data.subcategories.categories.name,
  };
}

/**
 * Sanitize name for use in folder path (human-readable but safe)
 */
function sanitizeFolderName(name) {
  if (!name) return 'unknown';
  return name
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '') // Remove special chars except spaces and hyphens
    .replace(/\s+/g, '-') // Replace spaces with hyphens
    .replace(/-+/g, '-') // Replace multiple hyphens with single
    .replace(/^-|-$/g, '') // Remove leading/trailing hyphens
    .toLowerCase() || 'unknown';
}

/**
 * Build hierarchical path using human-readable names: kustom_koats/{categoryName}/{subcategoryName}/{sku}/
 * Names are fetched from database using UUIDs, so if names change, paths update automatically
 */
function buildHierarchicalPath(categoryName, subcategoryName, sku) {
  if (!categoryName || !subcategoryName || !sku) {
    throw new Error('Missing required path components');
  }

  const catFolder = sanitizeFolderName(categoryName);
  const subFolder = sanitizeFolderName(subcategoryName);
  const skuFolder = sanitizeFolderName(sku);

  return `${BASE_DIR}/${catFolder}/${subFolder}/${skuFolder}`;
}

/**
 * Ensure directory exists on FTP server
 */
async function ensureDirectoryExists(client, remotePath) {
  try {
    await client.ensureDir(remotePath);
    console.log(`[FTP] Directory ensured: ${remotePath}`);
  } catch (error) {
    console.error(`[FTP] Failed to create directory: ${remotePath}`, error);
    throw new Error(`Failed to create directory: ${error.message}`);
  }
}

/**
 * Upload media file to hierarchical structure
 * Path: kustom_koats/{categoryName}/{subcategoryName}/{SKU}/filename.webp
 * Uses human-readable names but tracks via UUIDs internally
 * @param {Buffer} buffer - File buffer
 * @param {string} productId - Product UUID
 * @param {string} mediaType - 'images' or 'video'
 * @param {string} originalFilename - Original filename
 * @returns {Promise<{url: string, path: string, filename: string}>}
 */
export async function uploadProductMedia(buffer, productId, mediaType, originalFilename) {
  // Validate inputs
  if (!buffer || !productId || !mediaType || !originalFilename) {
    throw new Error('Missing required parameters for upload');
  }

  if (!validateFileType(originalFilename, mediaType === 'images' ? 'image' : 'video')) {
    throw new Error(`Invalid file type for ${mediaType}`);
  }

  // Get product details from database (fetches names via UUIDs)
  const productDetails = await getProductDetails(productId);
  const { categoryName, subcategoryName, sku } = productDetails;

  // Debug logging
  console.log(`[FTP Debug] Product details:`, { categoryName, subcategoryName, sku, productId });

  // Build hierarchical path using human-readable names
  const relativePath = buildHierarchicalPath(categoryName, subcategoryName, sku);
  console.log(`[FTP Debug] Built path:`, relativePath);
  const remotePath = `${FTP_UPLOAD_DIR}/${relativePath}`;

  // Generate unique filename to prevent conflicts
  const ext = path.extname(originalFilename).toLowerCase();
  const sanitizedBase = sanitizeFilename(path.basename(originalFilename, ext));
  const timestamp = Date.now();
  const random = Math.random().toString(36).substring(2, 8);
  const filename = `${sanitizedBase}_${timestamp}_${random}${ext}`;

  const client = await getFTPClient();
  try {
    // Ensure directory structure exists
    await ensureDirectoryExists(client, remotePath);

    // Upload file
    const stream = Readable.from(buffer);
    const remoteFile = `${remotePath}/${filename}`;
    await client.uploadFrom(stream, remoteFile);

    // Build public URL
    const publicUrl = `${PUBLIC_FILE_URL}/${relativePath}/${filename}`;

    console.log(`[FTP] Uploaded: ${publicUrl}`);

    return {
      url: publicUrl,
      path: `${relativePath}/${filename}`,
      filename,
    };
  } finally {
    client.close();
  }
}

/**
 * Delete media file from hierarchical structure
 * @param {string} fileUrl - Full public URL of file to delete
 * @param {string} productId - Product UUID (for validation)
 */
export async function deleteProductMedia(fileUrl, productId) {
  if (!fileUrl || !fileUrl.includes('/uploads/')) {
    throw new Error('Invalid file URL');
  }

  // Extract path from URL
  const urlPath = fileUrl.replace(PUBLIC_FILE_URL, '');
  const remotePath = `${FTP_UPLOAD_DIR}${urlPath}`;

  // Validate that URL belongs to this product's hierarchy
  if (productId) {
    const productDetails = await getProductDetails(productId);
    const { categoryName, subcategoryName, sku } = productDetails;
    const expectedBase = `/${BASE_DIR}/${sanitizeFolderName(categoryName)}/${sanitizeFolderName(subcategoryName)}/${sanitizeFolderName(sku)}/`;
    
    if (!urlPath.startsWith(expectedBase)) {
      throw new Error('File does not belong to this product');
    }
  }

  const client = await getFTPClient();
  try {
    await client.remove(remotePath);
    console.log(`[FTP] Deleted: ${remotePath}`);
  } catch (err) {
    console.warn(`[FTP] Delete failed (may not exist): ${err.message}`);
    throw new Error(`Failed to delete file: ${err.message}`);
  } finally {
    client.close();
  }
}

/**
 * List all media files for a product
 * @param {string} productId - Product UUID
 * @param {string} mediaType - Optional filter: 'images' or 'video', or null for all
 * @returns {Promise<Array<{filename: string, url: string, path: string}>>}
 */
export async function listProductMedia(productId, mediaType = null) {
  const productDetails = await getProductDetails(productId);
  const { categoryName, subcategoryName, sku } = productDetails;

  const client = await getFTPClient();
  try {
    const relativePath = buildHierarchicalPath(categoryName, subcategoryName, sku);
    const remotePath = `${FTP_UPLOAD_DIR}/${relativePath}`;

    try {
      const listing = await client.list(remotePath);
      const files = [];
      
      for (const item of listing) {
        if (item.isFile) {
          // Filter by media type if specified
          const ext = path.extname(item.name).toLowerCase();
          const isImage = ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.svg'].includes(ext);
          const isVideo = ['.mp4', '.webm', '.mov', '.avi'].includes(ext);
          
          let detectedType = null;
          if (isImage) detectedType = 'images';
          if (isVideo) detectedType = 'video';
          
          // Skip if mediaType filter doesn't match
          if (mediaType && detectedType !== mediaType) continue;
          
          files.push({
            filename: item.name,
            url: `${PUBLIC_FILE_URL}/${relativePath}/${item.name}`,
            path: `${relativePath}/${item.name}`,
            size: item.size,
            modified: item.modifiedAt,
            type: detectedType,
          });
        }
      }

      return files;
    } catch (err) {
      // Directory might not exist yet, that's okay
      console.log(`[FTP] No files found in ${remotePath}`);
      return [];
    }
  } finally {
    client.close();
  }
}

/**
 * Migrate existing product media to new hierarchical structure
 * @param {string} productId - Product UUID
 * @param {Array<string>} oldImageUrls - Existing image URLs from database
 * @returns {Promise<{migrated: Array, failed: Array}>}
 */
export async function migrateProductMedia(productId, oldImageUrls) {
  const migrated = [];
  const failed = [];

  if (!oldImageUrls || oldImageUrls.length === 0) {
    return { migrated, failed };
  }

  console.log(`[Migration] Starting migration for product ${productId}, ${oldImageUrls.length} files`);

  for (const oldUrl of oldImageUrls) {
    try {
      // Extract old path from URL
      const oldUrlPath = oldUrl.replace(PUBLIC_FILE_URL, '');
      const oldRemotePath = `${FTP_UPLOAD_DIR}${oldUrlPath}`;
      const filename = path.basename(oldUrl);

      // Download file from old location
      const client = await getFTPClient();
      const chunks = [];
      
      try {
        await client.downloadTo(
          {
            write: (chunk) => chunks.push(chunk),
            end: () => {},
          },
          oldRemotePath
        );
      } finally {
        client.close();
      }

      const buffer = Buffer.concat(chunks);

      // Upload to new hierarchical location
      const result = await uploadProductMedia(buffer, productId, 'images', filename);

      migrated.push({
        oldUrl,
        newUrl: result.url,
        filename: result.filename,
      });

      console.log(`[Migration] ✓ Migrated: ${filename}`);
    } catch (error) {
      console.error(`[Migration] ✗ Failed to migrate ${oldUrl}:`, error.message);
      failed.push({
        oldUrl,
        error: error.message,
      });
    }
  }

  return { migrated, failed };
}

/**
 * Handle product category/subcategory/SKU change
 * Updates file paths in FTP when product metadata changes
 * Since we use names (fetched via UUIDs), name changes require file moves
 * @param {string} productId - Product UUID
 * @param {Object} oldDetails - {categoryName, subcategoryName, sku}
 * @param {Object} newDetails - {categoryName, subcategoryName, sku}
 */
export async function handleProductPathChange(productId, oldDetails, newDetails) {
  // Check if path actually changed
  if (
    sanitizeFolderName(oldDetails.categoryName) === sanitizeFolderName(newDetails.categoryName) &&
    sanitizeFolderName(oldDetails.subcategoryName) === sanitizeFolderName(newDetails.subcategoryName) &&
    sanitizeFolderName(oldDetails.sku) === sanitizeFolderName(newDetails.sku)
  ) {
    console.log('[FTP] No path change detected, skipping move');
    return { moved: 0, failed: 0 };
  }

  console.log(`[FTP] Moving files for product ${productId} due to metadata change`);

  const client = await getFTPClient();
  let moved = 0;
  let failed = 0;

  try {
    const oldPath = buildHierarchicalPath(
      oldDetails.categoryName,
      oldDetails.subcategoryName,
      oldDetails.sku
    );
    const newPath = buildHierarchicalPath(
      newDetails.categoryName,
      newDetails.subcategoryName,
      newDetails.sku
    );

    const oldRemotePath = `${FTP_UPLOAD_DIR}/${oldPath}`;
    const newRemotePath = `${FTP_UPLOAD_DIR}/${newPath}`;

    try {
      // List files in old location
      const files = await client.list(oldRemotePath);

      if (files.length === 0) {
        console.log('[FTP] No files to move');
        return { moved: 0, failed: 0 };
      }

      // Ensure new directory exists
      await ensureDirectoryExists(client, newRemotePath);

      // Move each file
      for (const file of files) {
        if (file.isFile) {
          try {
            await client.rename(
              `${oldRemotePath}/${file.name}`,
              `${newRemotePath}/${file.name}`
            );
            moved++;
            console.log(`[FTP] Moved: ${file.name}`);
          } catch (err) {
            console.error(`[FTP] Failed to move ${file.name}:`, err.message);
            failed++;
          }
        }
      }

      // Try to remove old empty directory (non-critical)
      try {
        await client.removeDir(oldRemotePath);
      } catch (err) {
        console.log(`[FTP] Could not remove old directory: ${oldRemotePath}`);
      }
    } catch (err) {
      console.log(`[FTP] No files in ${oldRemotePath}, skipping`);
    }

    return { moved, failed };
  } finally {
    client.close();
  }
}

export default {
  uploadProductMedia,
  deleteProductMedia,
  listProductMedia,
  migrateProductMedia,
  handleProductPathChange,
};
