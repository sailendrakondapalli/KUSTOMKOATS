import express from 'express';
import { body, param, query } from 'express-validator';
import { supabase } from '../config/supabase.js';
import { optionalAuth, authenticateToken, requireAdmin } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';

const router = express.Router();

// Get all products (public)
router.get('/', 
  optionalAuth,
  query('category').optional().isString(),
  query('search').optional().isString(),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 }),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { category, search, limit = 50, offset = 0 } = req.query;
      
      console.log('📦 Fetching products with filters:', { category, search, limit, offset });

      let query = supabase
        .from('products')
        .select('id, name, description, price, category, stock, images, custom_id, status', { count: 'exact' })
        .eq('status', 'Active')
        .range(offset, offset + limit - 1)
        .order('created_at', { ascending: false });

      if (category) {
        console.log('🔍 Filtering by category:', category);
        query = query.eq('category', category);
      }

      if (search) {
        query = query.or(`name.ilike.%${search}%,description.ilike.%${search}%`);
      }

      const { data, error, count } = await query;

      if (error) {
        console.error('❌ Supabase error:', error);
        throw error;
      }

      console.log('✅ Products fetched:', { count, dataLength: data?.length });

      res.json({ 
        data, 
        total: count,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
    } catch (error) {
      console.error('Error fetching products:', error);
      res.status(500).json({ 
        error: 'Failed to fetch products', 
        message: error.message 
      });
    }
  }
);

// Get single product by ID (public)
router.get('/:id',
  optionalAuth,
  param('id').isUUID(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { id } = req.params;

      const { data, error } = await supabase
        .from('products')
        .select('id, name, description, price, category, stock, images, custom_id, technical_details')
        .eq('id', id)
        .eq('status', 'Active')
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({ 
            error: 'Product not found' 
          });
        }
        throw error;
      }

      res.json({ data });
    } catch (error) {
      console.error('Error fetching product:', error);
      res.status(500).json({ 
        error: 'Failed to fetch product', 
        message: error.message 
      });
    }
  }
);

// Create product (admin only)
router.post('/',
  authenticateToken,
  requireAdmin,
  body('name').isString().notEmpty().trim(),
  body('description').optional().isString(),
  body('price').isNumeric().isFloat({ min: 0 }),
  body('category').optional().isString(),
  body('stock').optional().isInt({ min: 0 }),
  body('images').optional().isArray(),
  body('display_product_id').optional().isString().trim(),
  body('custom_id').optional().isString().trim(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const productData = req.body;

      // Validate Product ID uniqueness if provided
      if (productData.display_product_id) {
        const { data: existing } = await supabase
          .from('products')
          .select('id')
          .eq('display_product_id', productData.display_product_id)
          .single();

        if (existing) {
          return res.status(409).json({ 
            error: 'Product ID already exists',
            message: `Product ID "${productData.display_product_id}" is already in use. Please use a different SKU or category.`
          });
        }
      }

      const { data, error } = await supabase
        .from('products')
        .insert([{ 
          ...productData,
          status: 'active',
          created_by: req.user.id
        }])
        .select()
        .single();

      if (error) {
        // Check for unique constraint violation
        if (error.code === '23505' && error.message.includes('display_product_id')) {
          return res.status(409).json({ 
            error: 'Product ID already exists',
            message: 'This Product ID is already in use. Please use a different SKU.'
          });
        }
        throw error;
      }

      res.status(201).json({ 
        success: true, 
        data,
        message: 'Product created successfully' 
      });
    } catch (error) {
      console.error('Error creating product:', error);
      res.status(500).json({ 
        error: 'Failed to create product', 
        message: error.message 
      });
    }
  }
);

// Update product (admin only)
router.put('/:id',
  authenticateToken,
  requireAdmin,
  param('id').isUUID(),
  body('name').optional().isString().notEmpty().trim(),
  body('description').optional().isString(),
  body('price').optional().isNumeric().isFloat({ min: 0 }),
  body('category').optional().isString(),
  body('stock').optional().isInt({ min: 0 }),
  body('status').optional().isIn(['active', 'inactive', 'archived']),
  body('display_product_id').optional().isString().trim(),
  body('custom_id').optional().isString().trim(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;

      // Validate Product ID uniqueness if being updated
      if (updates.display_product_id) {
        const { data: existing } = await supabase
          .from('products')
          .select('id')
          .eq('display_product_id', updates.display_product_id)
          .neq('id', id)
          .single();

        if (existing) {
          return res.status(409).json({ 
            error: 'Product ID already exists',
            message: `Product ID "${updates.display_product_id}" is already in use by another product. Please use a different SKU.`
          });
        }
      }

      const { data, error } = await supabase
        .from('products')
        .update({ 
          ...updates,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({ 
            error: 'Product not found' 
          });
        }
        // Check for unique constraint violation
        if (error.code === '23505' && error.message.includes('display_product_id')) {
          return res.status(409).json({ 
            error: 'Product ID already exists',
            message: 'This Product ID is already in use. Please use a different SKU.'
          });
        }
        throw error;
      }

      res.json({ 
        success: true, 
        data,
        message: 'Product updated successfully' 
      });
    } catch (error) {
      console.error('Error updating product:', error);
      res.status(500).json({ 
        error: 'Failed to update product', 
        message: error.message 
      });
    }
  }
);

// Delete product (admin only)
router.delete('/:id',
  authenticateToken,
  requireAdmin,
  param('id').isUUID(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { id } = req.params;

      // Soft delete - set status to archived
      const { data, error } = await supabase
        .from('products')
        .update({ status: 'archived' })
        .eq('id', id)
        .select()
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({ 
            error: 'Product not found' 
          });
        }
        throw error;
      }

      res.json({ 
        success: true, 
        message: 'Product deleted successfully' 
      });
    } catch (error) {
      console.error('Error deleting product:', error);
      res.status(500).json({ 
        error: 'Failed to delete product', 
        message: error.message 
      });
    }
  }
);

// Get product bundles (public)
router.get('/:id/bundles',
  optionalAuth,
  param('id').isUUID(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { id } = req.params;

      const { data, error } = await supabase
        .from('product_bundles')
        .select('bundle_id')
        .eq('product_id', id);

      if (error) throw error;

      res.json({ data });
    } catch (error) {
      console.error('Error fetching product bundles:', error);
      res.status(500).json({ 
        error: 'Failed to fetch product bundles', 
        message: error.message 
      });
    }
  }
);

// Update product bundles (admin only)
router.put('/:id/bundles',
  authenticateToken,
  requireAdmin,
  param('id').isUUID(),
  body('bundle_ids').isArray(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { bundle_ids } = req.body;

      // Delete existing bundles
      await supabase
        .from('product_bundles')
        .delete()
        .eq('product_id', id);

      // Insert new bundles
      if (bundle_ids.length > 0) {
        const bundleTags = bundle_ids.map(bundleId => ({
          product_id: id,
          bundle_id: bundleId,
        }));

        const { error } = await supabase
          .from('product_bundles')
          .insert(bundleTags);

        if (error) throw error;
      }

      res.json({ 
        success: true,
        message: 'Product bundles updated successfully'
      });
    } catch (error) {
      console.error('Error updating product bundles:', error);
      res.status(500).json({ 
        error: 'Failed to update product bundles', 
        message: error.message 
      });
    }
  }
);

export default router;
