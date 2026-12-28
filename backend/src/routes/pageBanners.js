import express from 'express';
import { supabase } from '../config/supabase.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Get banners for a specific page (public)
router.get('/page/:pageIdentifier', async (req, res) => {
  try {
    const { pageIdentifier } = req.params;
    
    const { data, error } = await supabase
      .from('page_banners')
      .select('*')
      .eq('page_identifier', pageIdentifier)
      .eq('is_active', true)
      .order('display_order', { ascending: true });
    
    if (error) throw error;
    
    res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching page banners:', error);
    res.status(500).json({ error: 'Failed to fetch banners', message: error.message });
  }
});

// Get all banners (admin only)
router.get('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('page_banners')
      .select('*')
      .order('page_identifier', { ascending: true })
      .order('display_order', { ascending: true });
    
    if (error) throw error;
    
    res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching all banners:', error);
    res.status(500).json({ error: 'Failed to fetch banners', message: error.message });
  }
});

// Get single banner (admin only)
router.get('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const { data, error } = await supabase
      .from('page_banners')
      .select('*')
      .eq('id', id)
      .single();
    
    if (error) throw error;
    
    res.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching banner:', error);
    res.status(error.code === 'PGRST116' ? 404 : 500).json({
      error: error.code === 'PGRST116' ? 'Banner not found' : 'Failed to fetch banner',
      message: error.message
    });
  }
});

// Create banner (admin only)
router.post('/', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { page_identifier, title, subtitle, image_url, link_url, link_text, display_order, is_active } = req.body;
    
    if (!page_identifier || !image_url) {
      return res.status(400).json({ error: 'page_identifier and image_url are required' });
    }
    
    const { data, error } = await supabase
      .from('page_banners')
      .insert({
        page_identifier,
        title,
        subtitle,
        image_url,
        link_url,
        link_text,
        display_order: display_order || 0,
        is_active: is_active !== undefined ? is_active : true
      })
      .select()
      .single();
    
    if (error) throw error;
    
    res.status(201).json({ success: true, data, message: 'Banner created successfully' });
  } catch (error) {
    console.error('Error creating banner:', error);
    res.status(500).json({ error: 'Failed to create banner', message: error.message });
  }
});

// Update banner (admin only)
router.put('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    const { page_identifier, title, subtitle, image_url, link_url, link_text, display_order, is_active } = req.body;
    
    const updates = {};
    if (page_identifier !== undefined) updates.page_identifier = page_identifier;
    if (title !== undefined) updates.title = title;
    if (subtitle !== undefined) updates.subtitle = subtitle;
    if (image_url !== undefined) updates.image_url = image_url;
    if (link_url !== undefined) updates.link_url = link_url;
    if (link_text !== undefined) updates.link_text = link_text;
    if (display_order !== undefined) updates.display_order = display_order;
    if (is_active !== undefined) updates.is_active = is_active;
    updates.updated_at = new Date().toISOString();
    
    const { data, error } = await supabase
      .from('page_banners')
      .update(updates)
      .eq('id', id)
      .select()
      .single();
    
    if (error) throw error;
    
    res.json({ success: true, data, message: 'Banner updated successfully' });
  } catch (error) {
    console.error('Error updating banner:', error);
    res.status(error.code === 'PGRST116' ? 404 : 500).json({
      error: error.code === 'PGRST116' ? 'Banner not found' : 'Failed to update banner',
      message: error.message
    });
  }
});

// Delete banner (admin only)
router.delete('/:id', authenticateToken, requireAdmin, async (req, res) => {
  try {
    const { id } = req.params;
    
    const { error } = await supabase
      .from('page_banners')
      .delete()
      .eq('id', id);
    
    if (error) throw error;
    
    res.json({ success: true, message: 'Banner deleted successfully' });
  } catch (error) {
    console.error('Error deleting banner:', error);
    res.status(500).json({ error: 'Failed to delete banner', message: error.message });
  }
});

export default router;
