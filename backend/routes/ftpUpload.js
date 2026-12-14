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

// POST /api/ftp/upload - Upload an image to Hostinger via FTP
router.post('/upload', authenticateToken, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const folder = req.body.folder || 'products';
    const category = req.body.category || '';
    const subcategory = req.body.subcategory || '';
    const sku = req.body.sku || '';
    
    const ext = path.extname(req.file.originalname).toLowerCase();
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;

    // Build hierarchical path for products: products/Category/Subcategory/SKU/filename
    let uploadFolder = folder;
    if (folder === 'products' && category && subcategory && sku) {
      // Sanitize folder names (remove special characters, spaces to hyphens)
      const sanitize = (str) => str.replace(/[^a-zA-Z0-9-_]/g, '-').replace(/--+/g, '-');
      const catFolder = sanitize(category);
      const subFolder = sanitize(subcategory);
      const skuFolder = sanitize(sku);
      uploadFolder = `products/${catFolder}/${subFolder}/${skuFolder}`;
    }

    const publicUrl = await uploadToHostinger(req.file.buffer, uploadFolder, filename);

    res.json({
      success: true,
      url: publicUrl,
      filename,
      folder: uploadFolder,
    });
  } catch (err) {
    console.error('[FTP Upload Error]', err);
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
