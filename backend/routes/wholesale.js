import express from 'express';
import { body, param, query } from 'express-validator';
import { supabase } from '../config/supabase.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';
import { 
  sendWholesaleApplicationAdminEmail,
  sendWholesaleApplicationConfirmation 
} from '../src/services/emailServiceEnhanced.js';

const router = express.Router();

// Submit wholesale application
router.post('/apply',
  body('business_name').optional().isString().trim(),
  body('full_name').isString().notEmpty().trim(),
  body('email').isEmail().normalizeEmail(),
  body('phone_number').isString().notEmpty(),
  body('application_type').isString().notEmpty(),
  body('city').optional().isString(),
  body('state').optional().isString(),
  body('pincode').optional().isString(),
  body('message').optional().isString(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const applicationData = req.body;

      const { data, error } = await supabase
        .from('wholesale_applications')
        .insert([{
          ...applicationData,
          status: 'pending'
        }])
        .select()
        .single();

      if (error) throw error;

      // Send emails (non-blocking) - temporarily disabled due to notification table issues
      // Will send manually or fix notification table schema later
      console.log('✅ Wholesale application submitted:', {
        id: data.id,
        email: applicationData.email,
        name: applicationData.full_name,
        business: applicationData.business_name
      });
      
      // TODO: Re-enable after fixing admin_notifications table schema
      /*
      Promise.all([
        sendWholesaleApplicationAdminEmail({...}),
        sendWholesaleApplicationConfirmation({...})
      ]).catch(err => console.error('Email error:', err.message));
      */

      res.status(201).json({ 
        success: true, 
        data,
        message: 'Wholesale application submitted successfully' 
      });
    } catch (error) {
      console.error('Error submitting wholesale application:', error);
      res.status(500).json({ 
        error: 'Failed to submit application', 
        message: error.message 
      });
    }
  }
);

// Get all wholesale applications (admin only)
router.get('/applications',
  authenticateToken,
  requireAdmin,
  query('status').optional().isString(),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 }),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { status, limit = 50, offset = 0 } = req.query;

      let query = supabase
        .from('wholesale_applications')
        .select('*', { count: 'exact' })
        .range(offset, offset + limit - 1)
        .order('created_at', { ascending: false });

      if (status) {
        query = query.eq('status', status);
      }

      const { data, error, count } = await query;

      if (error) throw error;

      res.json({ 
        success: true, 
        data,
        count,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
    } catch (error) {
      console.error('Error fetching wholesale applications:', error);
      res.status(500).json({ 
        error: 'Failed to fetch applications', 
        message: error.message 
      });
    }
  }
);

// Update wholesale application status (admin only)
router.patch('/applications/:id',
  authenticateToken,
  requireAdmin,
  param('id').isUUID(),
  body('status').isIn(['pending', 'approved', 'rejected']),
  body('notes').optional().isString(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { status, notes } = req.body;

      // Get application data before update
      const { data: application, error: fetchError } = await supabase
        .from('wholesale_applications')
        .select('*')
        .eq('id', id)
        .single();

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          return res.status(404).json({ error: 'Application not found' });
        }
        throw fetchError;
      }

      // Update status
      const { data, error } = await supabase
        .from('wholesale_applications')
        .update({ 
          status,
          notes,
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      // If approved, grant wholesale access to user if email matches a registered user
      if (status === 'approved') {
        // Find user by email
        const { data: userData, error: userError } = await supabase
          .from('users')
          .select('id, email')
          .eq('email', application.email)
          .maybeSingle();

        if (!userError && userData) {
          // Update user role to wholesaler
          const { error: roleError } = await supabase
            .from('users')
            .update({ 
              role: 'wholesaler',
              updated_at: new Date().toISOString()
            })
            .eq('id', userData.id);

          if (roleError) {
            console.error('Error updating user role:', roleError);
          } else {
            console.log(`✅ Granted wholesale access to user: ${userData.email}`);
          }
        } else {
          console.log(`⚠️  No user found with email: ${application.email}. User needs to register first.`);
        }
      }

      // Send status update emails (non-blocking)
      if (status === 'approved') {
        const { sendWholesaleApprovalEmail } = await import('../src/services/emailServiceEnhanced.js');
        sendWholesaleApprovalEmail({
          businessName: application.business_name,
          contactPerson: application.contact_person,
          email: application.email,
          applicationId: id,
          wholesaleDiscount: null, // Add if you have this in your data
          loginUrl: process.env.FRONTEND_URL + '/login',
        }).catch(err => console.error('Approval email error:', err.message));
      } else if (status === 'rejected') {
        const { sendWholesaleRejectionEmail } = await import('../src/services/emailServiceEnhanced.js');
        sendWholesaleRejectionEmail({
          businessName: application.business_name,
          contactPerson: application.contact_person,
          email: application.email,
          applicationId: id,
          reason: notes || null,
        }).catch(err => console.error('Rejection email error:', err.message));
      }

      res.json({ 
        success: true, 
        data,
        message: 'Application status updated successfully' 
      });
    } catch (error) {
      console.error('Error updating application:', error);
      res.status(500).json({ 
        error: 'Failed to update application', 
        message: error.message 
      });
    }
  }
);

// Get wholesale customers (admin only)
router.get('/customers',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('role', 'wholesaler')
        .order('created_at', { ascending: false });

      if (error) throw error;

      res.json({ success: true, data });
    } catch (error) {
      console.error('Error fetching wholesale customers:', error);
      res.status(500).json({ 
        error: 'Failed to fetch customers', 
        message: error.message 
      });
    }
  }
);

export default router;
