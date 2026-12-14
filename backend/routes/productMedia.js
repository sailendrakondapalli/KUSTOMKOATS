import express from 'express';
import multer from 'multer';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import {
  uploadProductMedia,
  deleteProductMedia,
  listProductMedia,
  migrateProductMedia,
  handleProductPathChange,
} from '../services/hierarchicalFtpStorage.js';
import { createClient } from '@supabase/supabase-js';

const router = express.Router();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { 
    fileSize: 50 * 1024 * 1024, // 50MB for videos
  },
  fileFilter: (req, file, cb) => {
    const imageTypes = /jpeg|jpg|png|gif|webp|svg/;
    const videoTypes = /mp4|webm|mov|avi/;
    const ext = file.originalname.toLowerCase().match(/\.([^.]+)$/)?.[1];
    const mime = file.mimetype.toLowerCase();
    
    const isImage = imageTypes.test(ext) && mime.startsWith('image/');
    const isVideo = videoTypes.test(ext) && mime.startsWith('video/');
    
    if (isImage || isVideo) {
      return cb(null, true);
    }
    cb(new Error('Only image and video files are allowed'));
  },
});

/**
 * POST /api/product-media/upload
 * Upload product image or video to hierarchical FTP structure
 * Body: { productId, mediaType: 'images' | 'video' }
 * File: multipart/form-data with 'file' field
 */
router.post('/upload', authenticateToken, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    const { productId, mediaType } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    if (!productId) {
      return res.status(400).json({ error: 'productId is required' });
    }

    if (!mediaType || !['images', 'video'].includes(mediaType)) {
      return res.status(400).json({ error: 'mediaType must be "images" or "video"' });
    }

    // Upload to hierarchical structure
    const result = await uploadProductMedia(
      req.file.buffer,
      productId,
      mediaType,
      req.file.originalname
    );

    // Update product database with new media URL
    const { data: product, error: fetchError } = await supabase
      .from('products')
      .select('images, video_urls')
      .eq('id', productId)
      .single();

    if (fetchError) {
      console.error('[Upload] Failed to fetch product:', fetchError);
      return res.status(500).json({ error: 'Failed to update product' });
    }

    // Update images or video_urls array
    if (mediaType === 'images') {
      const updatedImages = [...(product.images || []), result.url];
      await supabase
        .from('products')
        .update({ images: updatedImages })
        .eq('id', productId);
    } else {
      const updatedVideos = [...(product.video_urls || []), result.url];
      await supabase
        .from('products')
        .update({ video_urls: updatedVideos })
        .eq('id', productId);
    }

    res.json({
      success: true,
      ...result,
      productId,
      mediaType,
    });
  } catch (err) {
    console.error('[Product Media Upload Error]', err);
    res.status(500).json({ 
      error: 'Upload failed', 
      message: err.message 
    });
  }
});

/**
 * POST /api/product-media/upload-multiple
 * Upload multiple product images/videos at once
 */
router.post('/upload-multiple', authenticateToken, requireAdmin, upload.array('files', 10), async (req, res) => {
  try {
    const { productId, mediaType } = req.body;

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ error: 'No files provided' });
    }

    if (!productId) {
      return res.status(400).json({ error: 'productId is required' });
    }

    if (!mediaType || !['images', 'video'].includes(mediaType)) {
      return res.status(400).json({ error: 'mediaType must be "images" or "video"' });
    }

    const results = [];
    const errors = [];

    // Upload all files
    for (const file of req.files) {
      try {
        const result = await uploadProductMedia(
          file.buffer,
          productId,
          mediaType,
          file.originalname
        );
        results.push(result);
      } catch (err) {
        errors.push({
          filename: file.originalname,
          error: err.message,
        });
      }
    }

    // Update product database with new media URLs
    if (results.length > 0) {
      const { data: product, error: fetchError } = await supabase
        .from('products')
        .select('images, video_urls')
        .eq('id', productId)
        .single();

      if (!fetchError && product) {
        const newUrls = results.map(r => r.url);
        
        if (mediaType === 'images') {
          const updatedImages = [...(product.images || []), ...newUrls];
          await supabase
            .from('products')
            .update({ images: updatedImages })
            .eq('id', productId);
        } else {
          const updatedVideos = [...(product.video_urls || []), ...newUrls];
          await supabase
            .from('products')
            .update({ video_urls: updatedVideos })
            .eq('id', productId);
        }
      }
    }

    res.json({
      success: true,
      uploaded: results.length,
      failed: errors.length,
      results,
      errors,
    });
  } catch (err) {
    console.error('[Product Media Multiple Upload Error]', err);
    res.status(500).json({ 
      error: 'Upload failed', 
      message: err.message 
    });
  }
});

/**
 * DELETE /api/product-media/delete
 * Delete product media file
 * Body: { url, productId }
 */
router.delete('/delete', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { url, productId } = req.body;

    if (!url) {
      return res.status(400).json({ error: 'URL is required' });
    }

    if (!productId) {
      return res.status(400).json({ error: 'productId is required' });
    }

    // Delete from FTP
    await deleteProductMedia(url, productId);

    // Remove from product database
    const { data: product, error: fetchError } = await supabase
      .from('products')
      .select('images, video_urls')
      .eq('id', productId)
      .single();

    if (!fetchError && product) {
      // Remove from images array
      if (product.images && product.images.includes(url)) {
        const updatedImages = product.images.filter(img => img !== url);
        await supabase
          .from('products')
          .update({ images: updatedImages })
          .eq('id', productId);
      }

      // Remove from video_urls array
      if (product.video_urls && product.video_urls.includes(url)) {
        const updatedVideos = product.video_urls.filter(vid => vid !== url);
        await supabase
          .from('products')
          .update({ video_urls: updatedVideos })
          .eq('id', productId);
      }
    }

    res.json({ 
      success: true, 
      message: 'File deleted',
      url,
    });
  } catch (err) {
    console.error('[Product Media Delete Error]', err);
    res.status(500).json({ 
      error: 'Delete failed', 
      message: err.message 
    });
  }
});

/**
 * GET /api/product-media/list/:productId
 * List all media files for a product
 * Optional query param: ?type=images or ?type=video
 */
router.get('/list/:productId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { productId } = req.params;
    const { type } = req.query;

    if (!productId) {
      return res.status(400).json({ error: 'productId is required' });
    }

    const files = await listProductMedia(productId, type || null);

    res.json({
      success: true,
      productId,
      count: files.length,
      files,
    });
  } catch (err) {
    console.error('[Product Media List Error]', err);
    res.status(500).json({ 
      error: 'List failed', 
      message: err.message 
    });
  }
});

/**
 * POST /api/product-media/migrate/:productId
 * Migrate existing product media to new hierarchical structure
 */
router.post('/migrate/:productId', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { productId } = req.params;

    if (!productId) {
      return res.status(400).json({ error: 'productId is required' });
    }

    // Get current product images
    const { data: product, error: fetchError } = await supabase
      .from('products')
      .select('images, video_urls')
      .eq('id', productId)
      .single();

    if (fetchError) {
      return res.status(404).json({ error: 'Product not found' });
    }

    const oldImages = product.images || [];
    const oldVideos = product.video_urls || [];

    if (oldImages.length === 0 && oldVideos.length === 0) {
      return res.json({
        success: true,
        message: 'No media to migrate',
        migrated: [],
        failed: [],
      });
    }

    // Migrate images
    const imageResult = await migrateProductMedia(productId, oldImages);

    // Migrate videos (if implemented)
    // const videoResult = await migrateProductMedia(productId, oldVideos);

    // Update database with new URLs (only if all successful)
    if (imageResult.failed.length === 0 && imageResult.migrated.length > 0) {
      const newImageUrls = imageResult.migrated.map(m => m.newUrl);
      
      await supabase
        .from('products')
        .update({ images: newImageUrls })
        .eq('id', productId);

      // Delete old files after successful migration and database update
      for (const migration of imageResult.migrated) {
        try {
          // Use legacy delete method for old files
          const { deleteFromHostinger } = await import('../services/ftpStorage.js');
          await deleteFromHostinger(migration.oldUrl);
        } catch (err) {
          console.warn(`[Migration] Could not delete old file: ${migration.oldUrl}`);
        }
      }
    }

    res.json({
      success: true,
      migrated: imageResult.migrated,
      failed: imageResult.failed,
      message: `Migrated ${imageResult.migrated.length} files, ${imageResult.failed.length} failed`,
    });
  } catch (err) {
    console.error('[Product Media Migration Error]', err);
    res.status(500).json({ 
      error: 'Migration failed', 
      message: err.message 
    });
  }
});

/**
 * POST /api/product-media/handle-metadata-change
 * Handle product category/subcategory/SKU changes
 * Body: { productId, oldDetails: {categoryId, subcategoryId, sku}, newDetails: {...} }
 */
router.post('/handle-metadata-change', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { productId, oldDetails, newDetails } = req.body;

    if (!productId || !oldDetails || !newDetails) {
      return res.status(400).json({ error: 'productId, oldDetails, and newDetails are required' });
    }

    const result = await handleProductPathChange(productId, oldDetails, newDetails);

    res.json({
      success: true,
      ...result,
      message: `Moved ${result.moved} files, ${result.failed} failed`,
    });
  } catch (err) {
    console.error('[Product Media Metadata Change Error]', err);
    res.status(500).json({ 
      error: 'Metadata change handling failed', 
      message: err.message 
    });
  }
});

export default router;
