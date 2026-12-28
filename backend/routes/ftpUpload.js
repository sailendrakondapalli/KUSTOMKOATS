import express from 'express';
import multer from 'multer';
import path from 'path';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { uploadToHostinger, deleteFromHostinger } from '../services/ftpStorage.js';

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

// POST /api/ftp/upload - Upload an image to Hostinger via FTP (with Supabase fallback)
router.post('/upload', authenticateToken, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const folder = req.body.folder || 'products';
    const categoryId = req.body.categoryId || ''; // Category UUID
    const subcategoryId = req.body.subcategoryId || ''; // Subcategory UUID
    const sku = req.body.sku || '';
    const productId = req.body.productId || ''; // Product UUID
    
    const ext = path.extname(req.file.originalname).toLowerCase();
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;

    // Build hierarchical path using UUIDs: products/{categoryUUID}/{subcategoryUUID}/{SKU}/{productUUID}/filename
    // All IDs are constant UUIDs - 100% stable even if names change
    let uploadFolder = folder;
    if (folder === 'products' && categoryId && subcategoryId && sku && productId) {
      // Sanitize only SKU (UUIDs don't need sanitization)
      const sanitize = (str) => str.replace(/[^a-zA-Z0-9-_]/g, '-').replace(/--+/g, '-');
      const skuFolder = sanitize(sku);
      // Use UUIDs directly - they never change even if category/subcategory names change
      uploadFolder = `products/${categoryId}/${subcategoryId}/${skuFolder}/${productId}`;
    }

    // Try FTP upload first
    try {
      const publicUrl = await uploadToHostinger(req.file.buffer, uploadFolder, filename);
      return res.json({
        success: true,
        url: publicUrl,
        filename,
        folder: uploadFolder,
        storage: 'ftp'
      });
    } catch (ftpError) {
      console.warn('[FTP Upload Failed] Falling back to Supabase storage:', ftpError.message);
      
      // Fall back to Supabase storage
      const { supabase } = await import('../config/supabase.js');
      const bucket = 'product-images'; // Using existing Supabase bucket
      const filePath = `${uploadFolder}/${filename}`;
      
      const { data: uploadData, error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(filePath, req.file.buffer, {
          contentType: req.file.mimetype,
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        throw new Error(`Both FTP and Supabase upload failed: ${uploadError.message}`);
      }

      // Get public URL
      const { data: { publicUrl } } = supabase.storage
        .from(bucket)
        .getPublicUrl(filePath);

      console.log('[Supabase Storage] Uploaded successfully:', publicUrl);

      return res.json({
        success: true,
        url: publicUrl,
        filename,
        folder: uploadFolder,
        storage: 'supabase'
      });
    }
  } catch (err) {
    console.error('[Upload Error]', err);
    res.status(500).json({ error: 'Upload failed', message: err.message });
  }
});

// DELETE /api/ftp/delete - Delete a file from Hostinger
router.delete('/delete', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { url } = req.body;
    if (!url) return res.status(400).json({ error: 'URL required' });
    await deleteFromHostinger(url);
    res.json({ success: true, message: 'File deleted' });
  } catch (err) {
    console.error('[FTP Delete Error]', err);
    res.status(500).json({ error: 'Delete failed', message: err.message });
  }
});

export default router;
