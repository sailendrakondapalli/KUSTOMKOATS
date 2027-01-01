import express from 'express';
import multer from 'multer';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import {
  uploadProductMedia,
  deleteProductMedia,
  listProductMedia,
} from '../services/supabaseStorage.js';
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
 * Upload product image or video to Supabase Storage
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

    // Upload to Supabase Storage
    const result = await uploadProductMedia(
      req.file.buffer,
      productId,
      mediaType,
      req.file.originalname,
      req.file.mimetype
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
      const { error: updateError } = await supabase
        .from('products')
        .update({ images: updatedImages })
        .eq('id', productId);
      
      if (updateError) {
        console.error('[Upload] Failed to update product images:', updateError);
        // Attempt to clean up uploaded file
        try {
          await deleteProductMedia(result.url, productId);
        } catch (cleanupErr) {
          console.error('[Upload] Failed to cleanup file:', cleanupErr);
        }
        return res.status(500).json({ error: 'Failed to update product with new image' });
      }
    } else {
      const updatedVideos = [...(product.video_urls || []), result.url];
      const { error: updateError } = await supabase
        .from('products')
        .update({ video_urls: updatedVideos })
        .eq('id', productId);
      
      if (updateError) {
        console.error('[Upload] Failed to update product videos:', updateError);
        // Attempt to clean up uploaded file
        try {
          await deleteProductMedia(result.url, productId);
        } catch (cleanupErr) {
          console.error('[Upload] Failed to cleanup file:', cleanupErr);
        }
        return res.status(500).json({ error: 'Failed to update product with new video' });
      }
    }

    res.json({
      success: true,
      ...result,
      productId,
      mediaType,
      storage: 'supabase',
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
          file.originalname,
          file.mimetype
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
          const { error: updateError } = await supabase
            .from('products')
            .update({ images: updatedImages })
            .eq('id', productId);
          
          if (updateError) {
            console.error('[Upload Multiple] Failed to update product:', updateError);
          }
        } else {
          const updatedVideos = [...(product.video_urls || []), ...newUrls];
          const { error: updateError } = await supabase
            .from('products')
            .update({ video_urls: updatedVideos })
            .eq('id', productId);
          
          if (updateError) {
            console.error('[Upload Multiple] Failed to update product:', updateError);
          }
        }
      }
    }

    res.json({
      success: true,
      uploaded: results.length,
      failed: errors.length,
      results,
      errors,
      storage: 'supabase',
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

    // Delete from Supabase Storage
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
      storage: 'supabase',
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

    const files = await listProductMedia(productId);
    
    // Filter by type if specified
    let filteredFiles = files;
    if (type === 'images' || type === 'video') {
      filteredFiles = files.filter(file => {
        const ext = file.filename.toLowerCase().split('.').pop();
        const videoExts = ['mp4', 'webm', 'mov', 'avi'];
        const imageExts = ['jpg', 'jpeg', 'png', 'gif', 'webp', 'svg'];
        
        if (type === 'video') return videoExts.includes(ext);
        if (type === 'images') return imageExts.includes(ext);
        return true;
      });
    }

    res.json({
      success: true,
      productId,
      count: filteredFiles.length,
      files: filteredFiles,
      storage: 'supabase',
    });
  } catch (err) {
    console.error('[Product Media List Error]', err);
    res.status(500).json({ 
      error: 'List failed', 
      message: err.message 
    });
  }
});

export default router;
