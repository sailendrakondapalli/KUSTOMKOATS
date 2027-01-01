import { createClient } from '@supabase/supabase-js';
import path from 'path';
import { v4 as uuidv4 } from 'uuid';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

/**
 * Supabase Storage Configuration
 * 
 * Buckets:
 * - product-images: Product photos, category images, subcategory images, bundle images
 * - banner-images: All banner types (page, category, subcategory banners)
 * - images: Blog images, Kustom Kulture content, misc content
 */

const STORAGE_CONFIG = {
  buckets: {
    PRODUCT_IMAGES: 'product-images',
    BANNER_IMAGES: 'banner-images',
    CONTENT_IMAGES: 'images',
  },
  maxFileSizes: {
    image: 10 * 1024 * 1024, // 10MB for images
    video: 50 * 1024 * 1024, // 50MB for videos (actual Supabase bucket limit)
  },
  allowedImageTypes: ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp', 'image/avif'],
  allowedVideoTypes: ['video/mp4', 'video/webm', 'video/quicktime', 'video/x-msvideo'],
  allowedImageExtensions: ['.jpg', '.jpeg', '.png', '.gif', '.webp', '.avif'],
  allowedVideoExtensions: ['.mp4', '.webm', '.mov', '.avi'],
};

/**
 * Sanitize filename to prevent path traversal and invalid characters
 */
function sanitizeFilename(filename) {
  return filename
    .replace(/[^a-zA-Z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '.')
    .replace(/^\.+/, '')
    .substring(0, 255);
}

/**
 * Sanitize folder name for use in paths (human-readable but safe)
 */
function sanitizeFolderName(name) {
  if (!name) return 'unknown';
  return name
    .trim()
    .replace(/[^a-zA-Z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .toLowerCase() || 'unknown';
}

/**
 * Generate unique filename while preserving extension
 */
function generateUniqueFilename(originalFilename) {
  const ext = path.extname(originalFilename).toLowerCase();
  const sanitizedBase = sanitizeFilename(path.basename(originalFilename, ext));
  const timestamp = Date.now();
  const uniqueId = uuidv4().split('-')[0]; // Use first segment of UUID for brevity
  return `${sanitizedBase}_${timestamp}_${uniqueId}${ext}`;
}

/**
 * Validate file type and size
 */
function validateFile(buffer, mimetype, filename, type = 'image') {
  const ext = path.extname(filename).toLowerCase();
  
  // Validate file type
  const allowedMimetypes = type === 'video' 
    ? STORAGE_CONFIG.allowedVideoTypes 
    : STORAGE_CONFIG.allowedImageTypes;
  
  const allowedExtensions = type === 'video'
    ? STORAGE_CONFIG.allowedVideoExtensions
    : STORAGE_CONFIG.allowedImageExtensions;
  
  if (!allowedMimetypes.includes(mimetype) || !allowedExtensions.includes(ext)) {
    throw new Error(`Invalid file type. Allowed: ${allowedExtensions.join(', ')}`);
  }
  
  // Validate file size
  const maxSize = type === 'video' 
    ? STORAGE_CONFIG.maxFileSizes.video 
    : STORAGE_CONFIG.maxFileSizes.image;
  
  if (buffer.length > maxSize) {
    const maxSizeMB = maxSize / (1024 * 1024);
    throw new Error(`File size exceeds ${maxSizeMB}MB limit`);
  }
  
  return true;
}

/**
 * Get product details from database for path construction
 */
async function getProductDetails(productId) {
  const { data, error } = await supabase
    .from('products')
    .select(`
      id,
      sku,
      custom_id,
      name,
      subcategory_id,
      subcategories (
        id,
        name,
        slug,
        category_id,
        categories (
          id,
          name,
          slug
        )
      )
    `)
    .eq('id', productId)
    .single();

  if (error || !data) {
    throw new Error(`Product not found: ${productId}`);
  }

  // Use SKU or fallback to custom_id or product name
  const skuValue = data.sku || data.custom_id || sanitizeFolderName(data.name);
  
  if (!skuValue) {
    throw new Error(`Product ${productId} has no SKU, Custom ID, or Name`);
  }

  if (!data.subcategory_id || !data.subcategories) {
    throw new Error(`Product ${productId} has no subcategory assigned`);
  }

  return {
    productId: data.id,
    productUuid: data.id, // Store UUID for stable paths
    sku: skuValue,
    subcategoryId: data.subcategories.id,
    subcategorySlug: data.subcategories.slug || sanitizeFolderName(data.subcategories.name),
    categoryId: data.subcategories.categories.id,
    categorySlug: data.subcategories.categories.slug || sanitizeFolderName(data.subcategories.categories.name),
  };
}

/**
 * Build storage path for product media using UUIDs for stability
 * Path format: products/{productUuid}/{filename}
 * 
 * This ensures paths never break even if product name, category, or SKU changes
 */
function buildProductPath(productUuid, filename) {
  if (!productUuid || !filename) {
    throw new Error('Missing required path components');
  }
  
  return `products/${productUuid}/${filename}`;
}

/**
 * Build storage path for category media
 * Path format: categories/{categoryId}/{filename}
 */
function buildCategoryPath(categoryId, filename) {
  if (!categoryId || !filename) {
    throw new Error('Missing required path components');
  }
  
  return `categories/${categoryId}/${filename}`;
}

/**
 * Build storage path for subcategory media
 * Path format: subcategories/{subcategoryId}/{filename}
 */
function buildSubcategoryPath(subcategoryId, filename) {
  if (!subcategoryId || !filename) {
    throw new Error('Missing required path components');
  }
  
  return `subcategories/${subcategoryId}/${filename}`;
}

/**
 * Build storage path for bundle media
 * Path format: bundles/{bundleId}/{filename}
 */
function buildBundlePath(bundleId, filename) {
  if (!bundleId || !filename) {
    throw new Error('Missing required path components');
  }
  
  return `bundles/${bundleId}/${filename}`;
}

/**
 * Build storage path for banner media
 * Path format: banners/{type}/{identifier}/{filename}
 * Types: page, category, subcategory
 */
function buildBannerPath(bannerType, identifier, filename) {
  if (!bannerType || !identifier || !filename) {
    throw new Error('Missing required path components');
  }
  
  return `banners/${bannerType}/${identifier}/${filename}`;
}

/**
 * Build storage path for content media (blogs, kulture, etc.)
 * Path format: content/{contentType}/{filename}
 */
function buildContentPath(contentType, filename) {
  if (!contentType || !filename) {
    throw new Error('Missing required path components');
  }
  
  return `content/${contentType}/${filename}`;
}

/**
 * Upload file to Supabase Storage
 * @param {Buffer} buffer - File buffer
 * @param {string} bucket - Bucket name
 * @param {string} filePath - Full path within bucket
 * @param {string} mimetype - MIME type
 * @param {Object} options - Additional options
 * @returns {Promise<{url: string, path: string, filename: string}>}
 */
async function uploadToStorage(buffer, bucket, filePath, mimetype, options = {}) {
  try {
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(filePath, buffer, {
        contentType: mimetype,
        cacheControl: '3600',
        upsert: options.upsert || false,
      });

    if (error) {
      console.error('[Supabase Storage] Upload error:', error);
      throw new Error(`Storage upload failed: ${error.message}`);
    }

    // Get public URL
    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(filePath);

    console.log(`[Supabase Storage] Uploaded: ${publicUrl}`);

    return {
      url: publicUrl,
      path: filePath,
      filename: path.basename(filePath),
    };
  } catch (err) {
    console.error('[Supabase Storage] Upload failed:', err);
    throw err;
  }
}

/**
 * Delete file from Supabase Storage
 * @param {string} bucket - Bucket name
 * @param {string} filePath - Path within bucket
 */
async function deleteFromStorage(bucket, filePath) {
  try {
    const { error } = await supabase.storage
      .from(bucket)
      .remove([filePath]);

    if (error) {
      console.warn(`[Supabase Storage] Delete warning: ${error.message}`);
      throw new Error(`Storage delete failed: ${error.message}`);
    }

    console.log(`[Supabase Storage] Deleted: ${filePath}`);
  } catch (err) {
    console.error('[Supabase Storage] Delete failed:', err);
    throw err;
  }
}

/**
 * Extract path from public URL
 * @param {string} publicUrl - Full Supabase public URL
 * @param {string} bucket - Bucket name
 * @returns {string} - Extracted path
 */
function extractPathFromUrl(publicUrl, bucket) {
  try {
    // URL format: https://{project}.supabase.co/storage/v1/object/public/{bucket}/{path}
    const marker = `/storage/v1/object/public/${bucket}/`;
    const idx = publicUrl.indexOf(marker);
    
    if (idx === -1) {
      throw new Error('Invalid Supabase Storage URL format');
    }
    
    return publicUrl.slice(idx + marker.length);
  } catch (err) {
    throw new Error(`Failed to extract path from URL: ${err.message}`);
  }
}

/**
 * Upload product image or video
 * @param {Buffer} buffer - File buffer
 * @param {string} productId - Product UUID
 * @param {string} mediaType - 'images' or 'video'
 * @param {string} originalFilename - Original filename
 * @param {string} mimetype - MIME type
 * @returns {Promise<{url: string, path: string, filename: string}>}
 */
export async function uploadProductMedia(buffer, productId, mediaType, originalFilename, mimetype) {
  // Validate inputs
  if (!buffer || !productId || !mediaType || !originalFilename || !mimetype) {
    throw new Error('Missing required parameters for upload');
  }

  const fileType = mediaType === 'video' ? 'video' : 'image';
  validateFile(buffer, mimetype, originalFilename, fileType);

  // Get product details (includes validation)
  const productDetails = await getProductDetails(productId);
  
  // Generate unique filename
  const filename = generateUniqueFilename(originalFilename);
  
  // Build stable path using product UUID
  const filePath = buildProductPath(productDetails.productUuid, filename);
  
  // Upload to product-images bucket
  return await uploadToStorage(
    buffer,
    STORAGE_CONFIG.buckets.PRODUCT_IMAGES,
    filePath,
    mimetype
  );
}

/**
 * Delete product media
 * @param {string} publicUrl - Public URL of file to delete
 * @param {string} productId - Product UUID (for validation)
 */
export async function deleteProductMedia(publicUrl, productId) {
  if (!publicUrl) {
    throw new Error('Public URL is required');
  }

  const filePath = extractPathFromUrl(publicUrl, STORAGE_CONFIG.buckets.PRODUCT_IMAGES);
  
  // Validate that file belongs to this product
  if (productId) {
    const expectedPrefix = `products/${productId}/`;
    if (!filePath.startsWith(expectedPrefix)) {
      throw new Error('File does not belong to this product');
    }
  }

  await deleteFromStorage(STORAGE_CONFIG.buckets.PRODUCT_IMAGES, filePath);
}

/**
 * Upload banner image
 * @param {Buffer} buffer - File buffer
 * @param {string} bannerType - 'page', 'category', or 'subcategory'
 * @param {string} identifier - Page identifier, category ID, or subcategory ID
 * @param {string} originalFilename - Original filename
 * @param {string} mimetype - MIME type
 */
export async function uploadBannerImage(buffer, bannerType, identifier, originalFilename, mimetype) {
  if (!buffer || !bannerType || !identifier || !originalFilename || !mimetype) {
    throw new Error('Missing required parameters for banner upload');
  }

  validateFile(buffer, mimetype, originalFilename, 'image');
  
  const filename = generateUniqueFilename(originalFilename);
  const filePath = buildBannerPath(bannerType, identifier, filename);
  
  return await uploadToStorage(
    buffer,
    STORAGE_CONFIG.buckets.BANNER_IMAGES,
    filePath,
    mimetype
  );
}

/**
 * Delete banner image
 * @param {string} publicUrl - Public URL of file to delete
 */
export async function deleteBannerImage(publicUrl) {
  if (!publicUrl) {
    throw new Error('Public URL is required');
  }

  const filePath = extractPathFromUrl(publicUrl, STORAGE_CONFIG.buckets.BANNER_IMAGES);
  await deleteFromStorage(STORAGE_CONFIG.buckets.BANNER_IMAGES, filePath);
}

/**
 * Upload category image
 * @param {Buffer} buffer - File buffer
 * @param {string} categoryId - Category UUID
 * @param {string} originalFilename - Original filename
 * @param {string} mimetype - MIME type
 */
export async function uploadCategoryImage(buffer, categoryId, originalFilename, mimetype) {
  if (!buffer || !categoryId || !originalFilename || !mimetype) {
    throw new Error('Missing required parameters for category upload');
  }

  validateFile(buffer, mimetype, originalFilename, 'image');
  
  const filename = generateUniqueFilename(originalFilename);
  const filePath = buildCategoryPath(categoryId, filename);
  
  return await uploadToStorage(
    buffer,
    STORAGE_CONFIG.buckets.PRODUCT_IMAGES,
    filePath,
    mimetype
  );
}

/**
 * Upload subcategory image
 * @param {Buffer} buffer - File buffer
 * @param {string} subcategoryId - Subcategory UUID
 * @param {string} originalFilename - Original filename
 * @param {string} mimetype - MIME type
 */
export async function uploadSubcategoryImage(buffer, subcategoryId, originalFilename, mimetype) {
  if (!buffer || !subcategoryId || !originalFilename || !mimetype) {
    throw new Error('Missing required parameters for subcategory upload');
  }

  validateFile(buffer, mimetype, originalFilename, 'image');
  
  const filename = generateUniqueFilename(originalFilename);
  const filePath = buildSubcategoryPath(subcategoryId, filename);
  
  return await uploadToStorage(
    buffer,
    STORAGE_CONFIG.buckets.PRODUCT_IMAGES,
    filePath,
    mimetype
  );
}

/**
 * Upload bundle image
 * @param {Buffer} buffer - File buffer
 * @param {string} bundleId - Bundle UUID
 * @param {string} originalFilename - Original filename
 * @param {string} mimetype - MIME type
 */
export async function uploadBundleImage(buffer, bundleId, originalFilename, mimetype) {
  if (!buffer || !bundleId || !originalFilename || !mimetype) {
    throw new Error('Missing required parameters for bundle upload');
  }

  validateFile(buffer, mimetype, originalFilename, 'image');
  
  const filename = generateUniqueFilename(originalFilename);
  const filePath = buildBundlePath(bundleId, filename);
  
  return await uploadToStorage(
    buffer,
    STORAGE_CONFIG.buckets.PRODUCT_IMAGES,
    filePath,
    mimetype
  );
}

/**
 * Upload content image (blogs, kulture, etc.)
 * @param {Buffer} buffer - File buffer
 * @param {string} contentType - Content type (e.g., 'kulture', 'blog')
 * @param {string} originalFilename - Original filename
 * @param {string} mimetype - MIME type
 */
export async function uploadContentImage(buffer, contentType, originalFilename, mimetype) {
  if (!buffer || !contentType || !originalFilename || !mimetype) {
    throw new Error('Missing required parameters for content upload');
  }

  validateFile(buffer, mimetype, originalFilename, 'image');
  
  const filename = generateUniqueFilename(originalFilename);
  const filePath = buildContentPath(contentType, filename);
  
  return await uploadToStorage(
    buffer,
    STORAGE_CONFIG.buckets.CONTENT_IMAGES,
    filePath,
    mimetype
  );
}

/**
 * Delete content image
 * @param {string} publicUrl - Public URL of file to delete
 */
export async function deleteContentImage(publicUrl) {
  if (!publicUrl) {
    throw new Error('Public URL is required');
  }

  const filePath = extractPathFromUrl(publicUrl, STORAGE_CONFIG.buckets.CONTENT_IMAGES);
  await deleteFromStorage(STORAGE_CONFIG.buckets.CONTENT_IMAGES, filePath);
}

/**
 * List files in a product directory
 * @param {string} productId - Product UUID
 * @returns {Promise<Array>} - List of files
 */
export async function listProductMedia(productId) {
  try {
    const prefix = `products/${productId}/`;
    const { data, error } = await supabase.storage
      .from(STORAGE_CONFIG.buckets.PRODUCT_IMAGES)
      .list(`products/${productId}`, {
        limit: 100,
        sortBy: { column: 'created_at', order: 'desc' },
      });

    if (error) {
      console.warn(`[Supabase Storage] List warning: ${error.message}`);
      return [];
    }

    return data.map(file => ({
      filename: file.name,
      path: `${prefix}${file.name}`,
      url: supabase.storage
        .from(STORAGE_CONFIG.buckets.PRODUCT_IMAGES)
        .getPublicUrl(`${prefix}${file.name}`).data.publicUrl,
      size: file.metadata?.size,
      created: file.created_at,
      updated: file.updated_at,
    }));
  } catch (err) {
    console.error('[Supabase Storage] List failed:', err);
    return [];
  }
}

export default {
  uploadProductMedia,
  deleteProductMedia,
  listProductMedia,
  uploadBannerImage,
  deleteBannerImage,
  uploadCategoryImage,
  uploadSubcategoryImage,
  uploadBundleImage,
  uploadContentImage,
  deleteContentImage,
  STORAGE_CONFIG,
};
