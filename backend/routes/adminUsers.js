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
    const { data: { users }, error: authError } = await supabase.auth.admin.listUsers({ perPage: 1000 });
    if (authError) throw authError;

    // Get roles from profiles table
    const { data: profiles } = await supabase
      .from('profiles')
      .select('id, role, full_name, phone');

    const profileMap = {};
    (profiles || []).forEach(p => { profileMap[p.id] = p; });

    const result = users.map(u => ({
      id: u.id,
      email: u.email,
      full_name: profileMap[u.id]?.full_name || u.user_metadata?.full_name || null,
      phone: profileMap[u.id]?.phone || u.phone || null,
      role: profileMap[u.id]?.role || 'customer',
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

    if (!['admin', 'customer'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be "admin" or "customer".' });
    }

    // Prevent self-demotion
    if (id === req.user.id && role !== 'admin') {
      return res.status(400).json({ error: 'You cannot remove your own admin role.' });
    }

    // Update role — only update existing row, don't insert
    const { data: updateData, error: updateError } = await supabase
      .from('profiles')
      .update({ role })
      .eq('id', id)
      .select();

    console.log('[adminUsers PATCH] update result:', { updateData, updateError, id, role });

    if (updateError) {
      console.error('[adminUsers PATCH] update error:', updateError);
      // Row doesn't exist yet — fetch user email from auth and insert
      const { data: { user: authUser } } = await supabase.auth.admin.getUserById(id);
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({ id, role, full_name: authUser?.user_metadata?.full_name || '', email: authUser?.email || '' });
      if (insertError) {
        console.error('[adminUsers PATCH] insert error:', insertError);
        throw insertError;
      }
    } else if (!updateData || updateData.length === 0) {
      // No row existed — fetch user email from auth and insert
      console.log('[adminUsers PATCH] no row found, inserting...');
      const { data: { user: authUser } } = await supabase.auth.admin.getUserById(id);
      const { error: insertError } = await supabase
        .from('profiles')
        .insert({ id, role, full_name: authUser?.user_metadata?.full_name || '', email: authUser?.email || '' });
      if (insertError) {
        console.error('[adminUsers PATCH] insert error:', insertError);
        throw insertError;
      }
    }

    res.json({ success: true, message: `User role updated to "${role}"` });
  } catch (err) {
    console.error('PATCH /admin/users/:id/role error:', err);
    res.status(500).json({ error: 'Failed to update role', message: err.message });
  }
});

export default router;
