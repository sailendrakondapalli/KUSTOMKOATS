import express from 'express';
import { supabase } from '../config/supabase.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

/**
 * GET /api/categories
 * Public endpoint - Get all categories
 */
router.get('/', async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('categories')
      .select('*')
      .order('sort_order', { ascending: true });

    if (error) throw error;

    res.json({
      success: true,
      data: data || []
    });
  } catch (error) {
    console.error('Error fetching categories:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch categories'
    });
  }
});

/**
 * GET /api/categories/:slug
 * Public endpoint - Get single category by slug with subcategories
 */
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;

    // Fetch category by slug
    const { data: category, error: categoryError } = await supabase
      .from('categories')
      .select('*')
      .eq('slug', slug)
      .single();

    if (categoryError) {
      if (categoryError.code === 'PGRST116') {
        return res.status(404).json({
          success: false,
          error: 'Category not found'
        });
      }
      throw categoryError;
    }

    // Fetch subcategories for this category
    const { data: subcategories, error: subError } = await supabase
      .from('subcategories')
      .select('*')
      .eq('category_id', category.id)
      .order('sort_order', { ascending: true });

    if (subError) throw subError;

    // Attach subcategories to category
    category.subcategories = subcategories || [];

    res.json({
      success: true,
      data: category
    });
  } catch (error) {
    console.error('Error fetching category by slug:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch category'
    });
  }
});

/**
 * GET /api/categories/:id/banners
 * Public endpoint - Get banners for a specific category
 */
router.get('/:id/banners', async (req, res) => {
  try {
    const { id } = req.params;

    const { data, error } = await supabase
      .from('category_banners')
      .select('*')
      .eq('category_id', id)
      .order('sort_order', { ascending: true });

    if (error) throw error;

    res.json({
      success: true,
      data: data || []
    });
  } catch (error) {
    console.error('Error fetching category banners:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to fetch category banners'
    });
  }
});

/**
 * POST /api/categories
 * Admin only - Create new category
 */
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { name, slug, description, image_url, category_code, sort_order, is_active } = req.body;

    if (!name || !name.trim()) {
      return res.status(400).json({
        success: false,
        error: 'Category name is required'
      });
    }

    // Validate category_code format if provided
    if (category_code && category_code.trim()) {
      const code = category_code.trim().toUpperCase();
      if (!/^[A-Z0-9]{1,10}$/.test(code)) {
        return res.status(400).json({
          success: false,
          error: 'Category code must be 1-10 uppercase letters/numbers only'
        });
      }

      // Check for duplicate category code
      const { data: existing } = await supabase
        .from('categories')
        .select('id')
        .eq('category_code', code)
        .single();

      if (existing) {
        return res.status(409).json({
          success: false,
          error: 'Category code already exists'
        });
      }
    }

    const insertData = {
      name: name.trim(),
      slug: slug?.trim() || name.trim().toLowerCase().replace(/\s+/g, '-'),
      description: description || null,
      image_url: image_url || null,
      category_code: category_code?.trim().toUpperCase() || null,
      sort_order: parseInt(sort_order) || 0,
      is_active: is_active !== false
    };

    const { data, error } = await supabase
      .from('categories')
      .insert(insertData)
      .select();

    if (error) {
      if (error.code === '23505') { // Unique constraint violation
        return res.status(409).json({
          success: false,
          error: 'Category name or code already exists'
        });
      }
      throw error;
    }

    res.status(201).json({
      success: true,
      message: 'Category created successfully',
      data: data[0]
    });
  } catch (error) {
    console.error('Error creating category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to create category'
    });
  }
});

/**
 * PUT /api/categories/:id
 * Admin only - Update category
 */
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { name, slug, description, image_url, category_code, sort_order, is_active } = req.body;

    if (!name && !slug && !description && image_url === undefined && !category_code && sort_order === undefined && is_active === undefined) {
      return res.status(400).json({
        success: false,
        error: 'At least one field is required for update'
      });
    }

    // Validate category_code format if provided
    if (category_code !== undefined && category_code !== null && category_code.trim()) {
      const code = category_code.trim().toUpperCase();
      if (!/^[A-Z0-9]{1,10}$/.test(code)) {
        return res.status(400).json({
          success: false,
          error: 'Category code must be 1-10 uppercase letters/numbers only'
        });
      }

      // Check for duplicate category code (excluding current category)
      const { data: existing } = await supabase
        .from('categories')
        .select('id')
        .eq('category_code', code)
        .neq('id', id)
        .single();

      if (existing) {
        return res.status(409).json({
          success: false,
          error: 'Category code already exists'
        });
      }
    }

    const updateData = {};
    if (name) updateData.name = name.trim();
    if (slug) updateData.slug = slug.trim();
    if (description !== undefined) updateData.description = description || null;
    if (image_url !== undefined) updateData.image_url = image_url || null;
    if (category_code !== undefined) updateData.category_code = category_code?.trim().toUpperCase() || null;
    if (sort_order !== undefined) updateData.sort_order = parseInt(sort_order) || 0;
    if (is_active !== undefined) updateData.is_active = is_active;

    const { data, error } = await supabase
      .from('categories')
      .update(updateData)
      .eq('id', id)
      .select();

    if (error) {
      if (error.code === '23505') { // Unique constraint violation
        return res.status(409).json({
          success: false,
          error: 'Category name or code already exists'
        });
      }
      throw error;
    }

    if (!data || data.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Category not found'
      });
    }

    res.json({
      success: true,
      message: 'Category updated successfully',
      data: data[0]
    });
  } catch (error) {
    console.error('Error updating category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to update category'
    });
  }
});

/**
 * DELETE /api/categories/:id
 * Admin only - Delete category
 */
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;

    // Check if category exists and get its name
    const { data: category, error: fetchError } = await supabase
      .from('categories')
      .select('name')
      .eq('id', id)
      .single();

    if (fetchError || !category) {
      return res.status(404).json({
        success: false,
        error: 'Category not found'
      });
    }

    // Delete the category
    const { error } = await supabase
      .from('categories')
      .delete()
      .eq('id', id);

    if (error) throw error;

    res.json({
      success: true,
      message: `Category "${category.name}" deleted successfully`
    });
  } catch (error) {
    console.error('Error deleting category:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to delete category'
    });
  }
});

export default router;
