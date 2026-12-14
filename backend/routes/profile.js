import express from 'express';
import { body } from 'express-validator';
import { supabase } from '../config/supabase.js';
import { authenticateToken } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';

const router = express.Router();

// Get user profile
router.get('/',
  authenticateToken,
  async (req, res) => {
    try {
      const userId = req.user.id;

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', userId)
        .single();

      if (error && error.code !== 'PGRST116') throw error;

      res.json({ 
        success: true, 
        data: data || null 
      });
    } catch (error) {
      console.error('Error fetching profile:', error);
      res.status(500).json({ 
        error: 'Failed to fetch profile', 
        message: error.message 
      });
    }
  }
);

// Update user profile
router.put('/',
  authenticateToken,
  body('name').optional().isString().trim(),
  body('mobile_number').optional().isString().trim(),
  body('avatar').optional().isString(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const updates = req.body;

      const { data, error } = await supabase
        .from('users')
        .upsert({ 
          id: userId,
          ...updates,
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) throw error;

      res.json({ 
        success: true, 
        data,
        message: 'Profile updated successfully' 
      });
    } catch (error) {
      console.error('Error updating profile:', error);
      res.status(500).json({ 
        error: 'Failed to update profile', 
        message: error.message 
      });
    }
  }
);

// Get user addresses
router.get('/addresses',
  authenticateToken,
  async (req, res) => {
    try {
      const userId = req.user.id;

      const { data, error } = await supabase
        .from('addresses')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false });

      if (error) throw error;

      res.json({ 
        success: true, 
        data: data || [] 
      });
    } catch (error) {
      console.error('Error fetching addresses:', error);
      res.status(500).json({ 
        error: 'Failed to fetch addresses', 
        message: error.message 
      });
    }
  }
);

// Add address
router.post('/addresses',
  authenticateToken,
  body('label').optional().isString().trim(),
  body('full_name').optional().isString().trim(),
  body('phone').optional().isString().trim(),
  body('address1').optional().isString().trim(),
  body('address2').optional().isString().trim(),
  body('city').optional().isString().trim(),
  body('state').optional().isString().trim(),
  body('pincode').optional().isString().trim(),
  body('address').optional().isString().trim(),
  body('is_default').optional().isBoolean(),
  body('is_active').optional().isBoolean(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { 
        label, full_name, phone, address1, address2, city, state, pincode,
        address: addressString,
        is_active = true,
        is_default = false
      } = req.body;

      // If structured address fields are provided, format them into a single string
      let finalAddress = addressString;
      if (!finalAddress && (full_name || address1 || city)) {
        const parts = [];
        if (label) parts.push(`[${label}]`);
        if (full_name) parts.push(full_name);
        if (phone) parts.push(`Ph: ${phone}`);
        if (address1) parts.push(address1);
        if (address2) parts.push(address2);
        if (city && state && pincode) {
          parts.push(`${city}, ${state} - ${pincode}`);
        } else {
          if (city) parts.push(city);
          if (state) parts.push(state);
          if (pincode) parts.push(pincode);
        }
        finalAddress = parts.join(', ');
      }

      if (!finalAddress || !finalAddress.trim()) {
        return res.status(400).json({ 
          error: 'Validation failed',
          message: 'Address is required' 
        });
      }

      // If this is set as default, unset other defaults
      if (is_default) {
        await supabase
          .from('addresses')
          .update({ is_active: false })
          .eq('user_id', userId);
      }

      const { data, error } = await supabase
        .from('addresses')
        .insert({ 
          user_id: userId,
          address: finalAddress,
          is_active: is_default ? true : is_active
        })
        .select()
        .single();

      if (error) throw error;

      res.status(201).json({ 
        success: true, 
        data,
        message: 'Address added successfully' 
      });
    } catch (error) {
      console.error('Error adding address:', error);
      res.status(500).json({ 
        error: 'Failed to add address', 
        message: error.message 
      });
    }
  }
);

// Update address
router.put('/addresses/:id',
  authenticateToken,
  body('label').optional().isString().trim(),
  body('full_name').optional().isString().trim(),
  body('phone').optional().isString().trim(),
  body('address1').optional().isString().trim(),
  body('address2').optional().isString().trim(),
  body('city').optional().isString().trim(),
  body('state').optional().isString().trim(),
  body('pincode').optional().isString().trim(),
  body('address').optional().isString().trim(),
  body('is_default').optional().isBoolean(),
  body('is_active').optional().isBoolean(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { id } = req.params;
      const { 
        label, full_name, phone, address1, address2, city, state, pincode,
        address: addressString,
        is_active,
        is_default
      } = req.body;

      // Build update object
      const updates = {};

      // If structured address fields are provided, format them into a single string
      if (full_name || address1 || city || addressString) {
        let finalAddress = addressString;
        if (!finalAddress && (full_name || address1 || city)) {
          const parts = [];
          if (label) parts.push(`[${label}]`);
          if (full_name) parts.push(full_name);
          if (phone) parts.push(`Ph: ${phone}`);
          if (address1) parts.push(address1);
          if (address2) parts.push(address2);
          if (city && state && pincode) {
            parts.push(`${city}, ${state} - ${pincode}`);
          } else {
            if (city) parts.push(city);
            if (state) parts.push(state);
            if (pincode) parts.push(pincode);
          }
          finalAddress = parts.join(', ');
        }
        if (finalAddress && finalAddress.trim()) {
          updates.address = finalAddress;
        }
      }

      if (is_active !== undefined) updates.is_active = is_active;

      // If this is set as default, unset other defaults
      if (is_default) {
        await supabase
          .from('addresses')
          .update({ is_active: false })
          .eq('user_id', userId)
          .neq('id', id);
        updates.is_active = true;
      }

      if (Object.keys(updates).length === 0) {
        return res.status(400).json({ 
          error: 'No valid fields to update',
          message: 'Please provide fields to update' 
        });
      }

      const { data, error } = await supabase
        .from('addresses')
        .update(updates)
        .eq('id', id)
        .eq('user_id', userId)
        .select()
        .single();

      if (error) throw error;

      res.json({ 
        success: true, 
        data,
        message: 'Address updated successfully' 
      });
    } catch (error) {
      console.error('Error updating address:', error);
      res.status(500).json({ 
        error: 'Failed to update address', 
        message: error.message 
      });
    }
  }
);

// Delete address
router.delete('/addresses/:id',
  authenticateToken,
  async (req, res) => {
    try {
      const userId = req.user.id;
      const { id } = req.params;

      const { error } = await supabase
        .from('addresses')
        .delete()
        .eq('id', id)
        .eq('user_id', userId);

      if (error) throw error;

      res.json({ 
        success: true, 
        message: 'Address deleted successfully' 
      });
    } catch (error) {
      console.error('Error deleting address:', error);
      res.status(500).json({ 
        error: 'Failed to delete address', 
        message: error.message 
      });
    }
  }
);

export default router;
