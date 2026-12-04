import express from 'express';
import multer from 'multer';
import path from 'path';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { uploadToHostinger, deleteFromHostinger } from '../services/ftpStorage.js';

console.log('[FTP Routes] Middleware loaded:', { 
  hasAuthToken: !!authenticateToken, 
  hasRequireAdmin: !!requireAdmin,
  hasUploadToHostinger: !!uploadToHostinger 
});

const router = express.Router();

// Test route
router.get('/test', (req, res) => {
  res.json({ success: true, message: 'FTP routes are working!' });
});

// Test POST route without middleware
router.post('/upload-test', (req, res) => {
  res.json({ success: true, message: 'Upload route is registered!' });
});

// Use memory storage — buffer is uploaded directly to FTP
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

// POST /api/ftp/upload
// Upload an image to Hostinger via FTP
router.post('/upload', authenticateToken, requireAdmin, upload.single('file'), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided' });
    }

    const folder = req.body.folder || 'products'; // products, categories, subcategories etc.
    const ext = path.extname(req.file.originalname).toLowerCase();
    const filename = `${Date.now()}-${Math.random().toString(36).slice(2)}${ext}`;

    const publicUrl = await uploadToHostinger(req.file.buffer, folder, filename);

    res.json({
      success: true,
      url: publicUrl,
      filename,
      folder,
    });
  } catch (err) {
    console.error('[FTP Upload Error]', err);
    res.status(500).json({ error: 'Upload failed', message: err.message });
  }
});

// DELETE /api/ftp/delete
// Delete a file from Hostinger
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
