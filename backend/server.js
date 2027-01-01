import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import dotenv from 'dotenv';
import { sanitizeBody } from './src/middleware/validation.js';
import { errorHandler } from './src/middleware/errorHandler.js';

// ── v1 router (new layered architecture) ─────────────────────
import v1Router from './src/routes/v1/index.js';

// ── Legacy routes (preserved for frontend backwards-compat) ──
import authRoutes from './src/routes/auth.js';
import productsRoutes from './src/routes/products.js';
import productsBulkRoutes from './src/routes/productsBulk.js';
import cartRoutes from './src/routes/cart.js';
import categoriesRoutes from './src/routes/categories.js';
import ordersRoutes from './src/routes/orders.js';
import promoRoutes from './routes/promo.js';
import wholesaleRoutes from './routes/wholesale.js';
import storageRoutes from './routes/storage.js';
import profileRoutes from './routes/profile.js';
import contentRoutes from './routes/content.js';
import wishlistRoutes from './routes/wishlist.js';
import paymentFailuresRoutes from './routes/payment-failures.js';
import categoryShowcaseRoutes from './routes/category-showcase.js';
import subcategoriesRoutes from './routes/subcategories.js';
import adminUsersRoutes from './routes/adminUsers.js';
import ftpUploadRoutes from './routes/ftpUpload.js';
import emailRoutes from './routes/emails.js';
import productMediaRoutes from './routes/productMedia.js';
import paymentNotificationsRoutes from './routes/paymentNotifications.js';
import paymentRoutes from './routes/payment.js';
import pageBannersRoutes from './src/routes/pageBanners.js';

// Load environment variables
dotenv.config();

console.log('[SERVER] FTP Upload Routes loaded:', !!ftpUploadRoutes);
console.log('[SERVER] Email Routes loaded:', !!emailRoutes);

const app = express();
const PORT = process.env.PORT || 3001;

// Security middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" }
}));

// CORS configuration
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'http://127.0.0.1:5175',
  'http://localhost:5175',
  'https://www.kustomkoats.in',
  'https://kustomkoats.in',
  'https://kustomkoats.vercel.app',
  process.env.FRONTEND_URL
].filter(Boolean);

app.use(cors({
  origin: function(origin, callback) {
    // Allow requests with no origin (like mobile apps or curl requests)
    if (!origin) return callback(null, true);
    
    if (allowedOrigins.indexOf(origin) !== -1 || allowedOrigins.some(allowed => origin.startsWith(allowed))) {
      callback(null, true);
    } else {
      console.log(`⚠️  Blocked CORS request from origin: ${origin}`);
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));

// Body parsing middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Sanitize input
app.use(sanitizeBody);

// Request logging middleware
app.use((req, res, next) => {
  console.log(`🔵 [REQUEST] ${new Date().toISOString()} - ${req.method} ${req.path}`);
  next();
});

// Response logging middleware
app.use((req, res, next) => {
  const originalJson = res.json;

  res.json = function(data) {
    console.log(`🟢 [RESPONSE] ${req.method} ${req.path} - Status: ${res.statusCode}`);
    return originalJson.call(this, data);
  };

  next();
});

// Health check endpoint
app.get('/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    service: 'KustomKoats Backend API'
  });
});

// API routes — v1 (new layered architecture)
app.use('/api/v1', v1Router);

// API routes — legacy (backwards-compatible)
app.use('/api/auth', authRoutes);
app.use('/api/products', productsRoutes);
app.use('/api/products-bulk', productsBulkRoutes);
app.use('/api/orders', ordersRoutes);
app.use('/api/promo', promoRoutes);
app.use('/api/wholesale', wholesaleRoutes);
app.use('/api/storage', storageRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/profile', profileRoutes);
app.use('/api/content', contentRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/payment-failures', paymentFailuresRoutes);
app.use('/api/category-showcase', categoryShowcaseRoutes);
app.use('/api/categories', categoriesRoutes);
app.use('/api/subcategories', subcategoriesRoutes);
app.use('/api/admin/users', adminUsersRoutes);
app.use('/api/ftp', ftpUploadRoutes);
app.use('/api/emails', emailRoutes);
app.use('/api/product-media', productMediaRoutes);
app.use('/api/internal/notifications', paymentNotificationsRoutes);
app.use('/api/payment', paymentRoutes);
app.use('/api/page-banners', pageBannersRoutes);
console.log('[SERVER] ✅ Upload routes registered at /api/ftp (Supabase Storage)');
console.log('[SERVER] ✅ Email routes registered at /api/emails');
console.log('[SERVER] ✅ Product media routes registered at /api/product-media (Supabase Storage)');
console.log('[SERVER] ✅ Product bulk operations registered at /api/products-bulk');
console.log('[SERVER] ✅ Payment notification routes registered at /api/internal/notifications');
console.log('[SERVER] ✅ Payment routes registered at /api/payment');
console.log('[SERVER] ✅ Page banners routes registered at /api/page-banners');

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: 'The requested endpoint does not exist',
    path: req.path,
  });
});

// Global error handler (must be last)
app.use(errorHandler);

// Start server
app.listen(PORT, () => {
  console.log(`
╔═══════════════════════════════════════════════╗
║   KustomKoats Backend API Server              ║
║   Running on: http://localhost:${PORT}        ║
║   Environment: ${process.env.NODE_ENV || 'development'}                 ║
║   Frontend URL: ${process.env.FRONTEND_URL || 'http://localhost:5173'} ║
╚═══════════════════════════════════════════════╝
  `);

  // Keep the worker enabled by default, but allow local runs to disable email delivery.
  if (process.env.EMAIL_QUEUE_ENABLED !== 'false') {
    import('./src/services/emailQueueProcessor.js')
      .then(({ startEmailQueueProcessor }) => {
        startEmailQueueProcessor(60000); // Process every 60 seconds
      })
      .catch(err => {
        console.error('❌ Failed to start email queue processor:', err);
      });
  } else {
    console.log('Email queue processor disabled (EMAIL_QUEUE_ENABLED=false)');
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM signal received: closing HTTP server');
  server.close(() => {
    console.log('HTTP server closed');
    process.exit(0);
  });
});
