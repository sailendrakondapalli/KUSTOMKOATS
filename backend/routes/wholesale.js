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
const APPLICATION_TYPES = new Set(['dealer', 'wholesaler']);
const SUPPORTED_ACCESS_TYPES = new Set([...APPLICATION_TYPES, 'distributor']);

const normalizeEmail = (email) => String(email || '').trim().toLowerCase();
const normalizeApplicationType = (type) => String(type || '').trim().toLowerCase();
const escapeLikePattern = (value) => value.replace(/[\\%_]/g, '\\$&');

async function findLatestApprovedApplication(email) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return null;

  const { data, error } = await supabase
    .from('wholesale_applications')
    .select('id, application_type, updated_at, created_at')
    .ilike('email', escapeLikePattern(normalizedEmail))
    .eq('status', 'approved')
    .order('updated_at', { ascending: false })
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  if (!data) return null;

  const applicationType = normalizeApplicationType(data.application_type);
  return SUPPORTED_ACCESS_TYPES.has(applicationType)
    ? { ...data, application_type: applicationType }
    : null;
}

// Keep the general account role in sync; the application row carries the
// finer dealer/wholesaler pricing tier used by the storefront.
async function syncWholesaleRole(email, hasApprovedApplication, authUser = null) {
  const normalizedEmail = normalizeEmail(email);
  if (!normalizedEmail) return;

  let userQuery = supabase.from('users').select('id, role');
  userQuery = authUser?.id
    ? userQuery.eq('id', authUser.id)
    : userQuery.ilike('email', escapeLikePattern(normalizedEmail));

  const { data: user, error: userError } = await userQuery.maybeSingle();
  if (userError) throw userError;

  if (!user && authUser?.id && hasApprovedApplication) {
    const { error: insertError } = await supabase.from('users').insert({
      id: authUser.id,
      email: normalizedEmail,
      role: 'wholesaler',
      name: authUser.user_metadata?.full_name || authUser.user_metadata?.name || null,
    });
    if (insertError) {
      if (insertError.code !== '23505') throw insertError;
      const { data: concurrentUser, error: concurrentUserError } = await supabase
        .from('users')
        .select('id, role')
        .eq('id', authUser.id)
        .maybeSingle();
      if (concurrentUserError) throw concurrentUserError;
      if (!concurrentUser) throw insertError;
      if (concurrentUser.role !== 'admin' && concurrentUser.role !== 'wholesaler') {
        const { error: concurrentUpdateError } = await supabase
          .from('users')
          .update({ role: 'wholesaler', updated_at: new Date().toISOString() })
          .eq('id', authUser.id);
        if (concurrentUpdateError) throw concurrentUpdateError;
      }
    }
    return;
  }

  if (!user || user.role === 'admin') return;

  const nextRole = hasApprovedApplication ? 'wholesaler' : 'customer';
  if (user.role === nextRole) return;

  const { error: updateError } = await supabase
    .from('users')
    .update({ role: nextRole, updated_at: new Date().toISOString() })
    .eq('id', user.id);

  if (updateError) throw updateError;
}

// Submit wholesale application
router.post('/apply',
  body('business_name').optional().isString().trim(),
  body('full_name').isString().notEmpty().trim(),
  body('email').isEmail().normalizeEmail(),
  body('phone_number').isString().notEmpty(),
  body('application_type').isIn([...APPLICATION_TYPES]),
  body('gstin').optional({ checkFalsy: true }).isString().trim().isLength({ max: 15 }),
  body('city').optional().isString(),
  body('state').optional().isString(),
  body('pincode').optional().isString(),
  body('message').optional().isString(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const bodyData = req.body;
      const applicationData = {
        full_name: bodyData.full_name.trim(),
        email: normalizeEmail(bodyData.email),
        // The database schema uses `phone`; the form/API field is `phone_number`.
        phone: bodyData.phone_number.trim(),
        business_name: bodyData.business_name?.trim() || null,
        application_type: normalizeApplicationType(bodyData.application_type),
        gstin: bodyData.gstin?.trim().toUpperCase() || null,
        city: bodyData.city?.trim() || null,
        state: bodyData.state?.trim() || null,
        pincode: bodyData.pincode?.trim() || null,
        message: bodyData.message?.trim() || null,
      };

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

// Return only the signed-in user's approved tier. This also synchronizes users
// created after the application was approved.
router.get('/me',
  authenticateToken,
  async (req, res) => {
    try {
      const email = normalizeEmail(req.user?.email);
      const application = email ? await findLatestApprovedApplication(email) : null;

      if (email) {
        await syncWholesaleRole(email, Boolean(application), req.user);
      }

      res.json({
        success: true,
        data: {
          approved: Boolean(application),
          user_type: application?.application_type || null,
        },
      });
    } catch (error) {
      console.error('Error fetching current wholesale access:', error);
      res.status(500).json({
        error: 'Failed to fetch wholesale access',
        message: error.message,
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
          admin_notes: notes === undefined ? application.admin_notes : (notes.trim() || null),
          updated_at: new Date().toISOString()
        })
        .eq('id', id)
        .select()
        .single();

      if (error) throw error;

      // Reconcile access after every status change. Keep users.role generic;
      // /wholesale/me returns the approved application's exact pricing tier.
      const approvedApplication = await findLatestApprovedApplication(application.email);
      await syncWholesaleRole(application.email, Boolean(approvedApplication));

      // Send status update emails (non-blocking)
      if (status === 'approved') {
        const { sendWholesaleApprovalEmail } = await import('../src/services/emailServiceEnhanced.js');
        sendWholesaleApprovalEmail({
          businessName: application.business_name,
          contactPerson: application.full_name,
          email: application.email,
          applicationId: id,
          applicationType: application.application_type,
          wholesaleDiscount: null, // Add if you have this in your data
          loginUrl: process.env.FRONTEND_URL + '/login',
        }).catch(err => console.error('Approval email error:', err.message));
      } else if (status === 'rejected') {
        const { sendWholesaleRejectionEmail } = await import('../src/services/emailServiceEnhanced.js');
        sendWholesaleRejectionEmail({
          businessName: application.business_name,
          contactPerson: application.full_name,
          email: application.email,
          applicationId: id,
          applicationType: application.application_type,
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
