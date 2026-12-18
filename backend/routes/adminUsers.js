import express from 'express';
import { supabase } from '../config/supabase.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// All routes require admin
router.use(authenticateToken, requireAdmin);

// ── GET /api/admin/users  — list all auth users with their role
router.get('/', async (req, res) => {
  try {
    // List users from auth (service role only)
    const { data: { users: authUsers }, error: authError } = await supabase.auth.admin.listUsers({ perPage: 1000, page: 1 });
    if (authError) throw authError;

    // Get roles from users table
    const { data: users, error: usersError } = await supabase
      .from('users')
      .select('id, role, name, mobile_number, email');
    
    if (usersError) {
      console.error('Error fetching users:', usersError);
    }

    const userMap = {};
    (users || []).forEach(u => { userMap[u.id] = u; });

    const result = authUsers.map(u => ({
      id: u.id,
      email: u.email,
      full_name: userMap[u.id]?.name || u.user_metadata?.full_name || null,
      phone: userMap[u.id]?.mobile_number || u.phone || null,
      role: userMap[u.id]?.role || 'customer',
      created_at: u.created_at,
      last_sign_in_at: u.last_sign_in_at,
    }));

    res.json({ success: true, data: result });
  } catch (err) {
    console.error('GET /admin/users error:', err);
    res.status(500).json({ error: 'Failed to fetch users', message: err.message });
  }
});

// ── PATCH /api/admin/users/:id/role  — promote or demote
router.patch('/:id/role', async (req, res) => {
  try {
    const { id } = req.params;
    const { role } = req.body;

    // Validate role against the CHECK constraint in the users table
    if (!['admin', 'customer', 'wholesaler'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be: admin, customer, or wholesaler' });
    }

    // Prevent self-demotion
    if (id === req.user.id && role !== 'admin') {
      return res.status(400).json({ error: 'You cannot remove your own admin role.' });
    }

    // Check if user exists in users table
    const { data: existingUser, error: checkError } = await supabase
      .from('users')
      .select('id, role, email')
      .eq('id', id)
      .single();

    if (checkError && checkError.code !== 'PGRST116') {
      // Error other than "not found"
      throw checkError;
    }

    if (existingUser) {
      // User exists — update the role
      const { data: updateData, error: updateError } = await supabase
        .from('users')
        .update({ role, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select();

      console.log('[adminUsers PATCH] update result:', { updateData, updateError, id, role });

      if (updateError) throw updateError;
    } else {
      // User doesn't exist in users table — create the record
      const { data: { user: authUser }, error: authError } = await supabase.auth.admin.getUserById(id);
      
      if (authError) throw authError;

      const { error: insertError } = await supabase
        .from('users')
        .insert({ 
          id, 
          role, 
          name: authUser?.user_metadata?.full_name || null,
          email: authUser?.email || null,
          mobile_number: authUser?.phone || null,
          is_active: true
        });

      if (insertError) throw insertError;
    }

    // ✅ SYNC: Also update profiles table to ensure consistency
    const { error: profileUpdateError } = await supabase
      .from('profiles')
      .upsert({ 
        id, 
        role,
        updated_at: new Date().toISOString()
      }, { onConflict: 'id' });

    if (profileUpdateError) {
      console.warn('[adminUsers PATCH] Warning: Failed to sync role to profiles table:', profileUpdateError);
      // Don't fail the request - users table is the source of truth
    } else {
      console.log('[adminUsers PATCH] ✅ Role synced to profiles table');
    }

    res.json({ success: true, message: `User role updated to "${role}"` });
  } catch (err) {
    console.error('PATCH /admin/users/:id/role error:', err);
    res.status(500).json({ error: 'Failed to update role', message: err.message });
  }
});

export default router;
