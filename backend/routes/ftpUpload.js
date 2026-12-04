import express from 'express';
// import multer from 'multer';
// import path from 'path';
// import { authenticateToken, requireAdmin } from '../middleware/auth.js';
// import { uploadToHostinger, deleteFromHostinger } from '../services/ftpStorage.js';

// console.log('[FTP Routes] Middleware loaded:', { 
//   hasAuthToken: !!authenticateToken, 
//   hasRequireAdmin: !!requireAdmin,
//   hasUploadToHostinger: !!uploadToHostinger 
// });

const router = express.Router();

// Test route
router.get('/test', (req, res) => {
  res.json({ success: true, message: 'FTP routes are working!' });
});

// Test POST route without middleware
router.post('/upload-test', (req, res) => {
  res.json({ success: true, message: 'Upload route is registered!' });
});

// Minimal upload endpoint for testing
router.post('/upload', (req, res) => {
  res.json({ success: false, error: 'Upload endpoint loaded but not fully implemented yet' });
});

export default router;
