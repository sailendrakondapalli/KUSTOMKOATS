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

      // Flatten address_data JSONB fields to top level for easier frontend access
      const flattenedData = (data || []).map(addr => ({
        ...addr,
        // Spread structured fields to top level
        ...(addr.address_data || {}),
        // Keep original fields for backward compatibility
        address: addr.address
      }));

      res.json({ 
        success: true, 
        data: flattenedData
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

      // Store structured address data as JSONB for Shiprocket and other integrations
      const addressData = {
        label: label || 'Home',
        full_name: full_name || '',
        phone: phone || '',
        address1: address1 || '',
        address2: address2 || '',
        city: city || '',
        state: state || '',
        pincode: pincode || '',
        is_default: is_default
      };

      // If structured address fields are provided, format them into a single string for display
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
          address_data: addressData,
          is_active: is_default ? true : is_active
        })
        .select()
        .single();

      if (error) throw error;

      // Return both formatted address and structured data
      const responseData = {
        ...data,
        // Flatten structured fields to top level for backward compatibility
        ...addressData
      };

      res.status(201).json({ 
        success: true, 
        data: responseData,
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

      // Build structured address data if any fields are provided
      if (label || full_name || phone || address1 || address2 || city || state || pincode) {
        // Get existing address data first
        const { data: existingAddr } = await supabase
          .from('addresses')
          .select('address_data')
          .eq('id', id)
          .eq('user_id', userId)
          .single();

        const existingData = existingAddr?.address_data || {};
        
        updates.address_data = {
          label: label !== undefined ? label : existingData.label,
          full_name: full_name !== undefined ? full_name : existingData.full_name,
          phone: phone !== undefined ? phone : existingData.phone,
          address1: address1 !== undefined ? address1 : existingData.address1,
          address2: address2 !== undefined ? address2 : existingData.address2,
          city: city !== undefined ? city : existingData.city,
          state: state !== undefined ? state : existingData.state,
          pincode: pincode !== undefined ? pincode : existingData.pincode,
          is_default: is_default !== undefined ? is_default : existingData.is_default
        };

        // Update formatted address string
        const parts = [];
        if (updates.address_data.label) parts.push(`[${updates.address_data.label}]`);
        if (updates.address_data.full_name) parts.push(updates.address_data.full_name);
        if (updates.address_data.phone) parts.push(`Ph: ${updates.address_data.phone}`);
        if (updates.address_data.address1) parts.push(updates.address_data.address1);
        if (updates.address_data.address2) parts.push(updates.address_data.address2);
        if (updates.address_data.city && updates.address_data.state && updates.address_data.pincode) {
          parts.push(`${updates.address_data.city}, ${updates.address_data.state} - ${updates.address_data.pincode}`);
        } else {
          if (updates.address_data.city) parts.push(updates.address_data.city);
          if (updates.address_data.state) parts.push(updates.address_data.state);
          if (updates.address_data.pincode) parts.push(updates.address_data.pincode);
        }
        updates.address = parts.join(', ');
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

      // Return flattened data
      const responseData = {
        ...data,
        ...(data.address_data || {})
      };

      res.json({ 
        success: true, 
        data: responseData,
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
