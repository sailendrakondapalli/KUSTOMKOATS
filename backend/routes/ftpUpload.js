import express from 'express';
import multer from 'multer';
import path from 'path';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import {
  uploadBannerImage,
  uploadCategoryImage,
  uploadSubcategoryImage,
  uploadBundleImage,
  uploadContentImage,
  deleteBannerImage,
  deleteContentImage,
} from '../services/supabaseStorage.js';

const router = express.Router();

// Configure multer for memory storage
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
  fileFilter: (req, file, cb) => {
    const allowed = /jpeg|jpg|png|gif|webp|svg/;
    const ext = allowed.test(path.extname(file.originalname).toLowerCase());
    const mime = allowed.test(file.mimetype);
    if (ext && mime) return cb(null, true);
    cb(new Error('Only image files allowed'));
  },
});

// POST /api/ftp/upload - Upload an image to Supabase Storage (admin only)
router.post('/upload', authenticateToken, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const folder = req.body.folder || 'products';
    const categoryId = req.body.categoryId || '';
    const subcategoryId = req.body.subcategoryId || '';
    const bundleId = req.body.bundleId || '';
    const contentType = req.body.contentType || 'misc';
    const pageIdentifier = req.body.pageIdentifier || 'home';
    
    let result;
    
    // Route to appropriate upload function based on folder type
    try {
      if (folder === 'banners') {
        // Banner upload - determine type based on provided IDs
        let bannerType = 'page';
        let identifier = pageIdentifier;
        
        if (categoryId) {
          bannerType = 'category';
          identifier = categoryId;
        } else if (subcategoryId) {
          bannerType = 'subcategory';
          identifier = subcategoryId;
        }
        
        result = await uploadBannerImage(
          req.file.buffer,
          bannerType,
          identifier,
          req.file.originalname,
          req.file.mimetype
        );
      } else if (folder === 'categories') {
        if (!categoryId) {
          return res.status(400).json({ error: 'categoryId required for category uploads' });
        }
        result = await uploadCategoryImage(
          req.file.buffer,
          categoryId,
          req.file.originalname,
          req.file.mimetype
        );
      } else if (folder === 'subcategories') {
        if (!subcategoryId) {
          return res.status(400).json({ error: 'subcategoryId required for subcategory uploads' });
        }
        result = await uploadSubcategoryImage(
          req.file.buffer,
          subcategoryId,
          req.file.originalname,
          req.file.mimetype
        );
      } else if (folder === 'bundles') {
        if (!bundleId) {
          return res.status(400).json({ error: 'bundleId required for bundle uploads' });
        }
        result = await uploadBundleImage(
          req.file.buffer,
          bundleId,
          req.file.originalname,
          req.file.mimetype
        );
      } else if (folder === 'kulture' || folder === 'blog' || folder === 'content') {
        // Content image upload
        result = await uploadContentImage(
          req.file.buffer,
          contentType || folder,
          req.file.originalname,
          req.file.mimetype
        );
      } else {
        // Default to content upload for unknown folders
        result = await uploadContentImage(
          req.file.buffer,
          folder,
          req.file.originalname,
          req.file.mimetype
        );
      }

      return res.json({
        success: true,
        url: result.url,
        filename: result.filename,
        folder,
        storage: 'supabase'
      });
    } catch (uploadError) {
      console.error('[Supabase Upload Failed]:', uploadError.message);
      throw new Error(`Upload failed: ${uploadError.message}`);
    }
  } catch (err) {
    console.error('[Upload Error]', err);
    res.status(500).json({ error: 'Upload failed', message: err.message });
  }
});

// DELETE /api/ftp/delete - Delete a file from Supabase Storage
router.delete('/delete', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL required' });
    
    // Determine which bucket based on URL pattern
    if (url.includes('/banner-images/')) {
      await deleteBannerImage(url);
    } else {
      // Assume content image for other patterns
      await deleteContentImage(url);
    }
    
    res.json({ success: true, message: 'File deleted', storage: 'supabase' });
  } catch (err) {
    console.error('[Delete Error]', err);
    res.status(500).json({ error: 'Delete failed', message: err.message });
  }
});

export default router;
