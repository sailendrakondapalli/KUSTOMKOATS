# Admin Bundles Access Fix

## Problem
When saving a product in AdminProductsPage, the bundle update fails with:
```
API Error [/products/{id}/bundles]: Error: Admin access required
```

## Root Cause
The PUT endpoint `/products/:id/bundles` requires admin authentication via the `requireAdmin` middleware. The middleware checks if the user has `role = 'admin'` in either the `users` or `profiles` table.

The error indicates that the current logged-in user does not have the admin role set in the database.

## Solution

### Option 1: Fix User Role in Database (Recommended)

Run this SQL script in your Supabase SQL Editor to check and fix admin roles:

```sql
-- Check current admin users
SELECT 
  id,
  email,
  role,
  name,
  is_active
FROM users
WHERE role = 'admin'
ORDER BY created_at DESC;

-- If no admin users found, grant admin role to your user
-- Replace 'your-email@example.com' with your actual email
UPDATE users 
SET role = 'admin', updated_at = NOW()
WHERE email = 'your-email@example.com';

-- Sync admin role from profiles table if it exists there
UPDATE users u
SET role = 'admin', updated_at = NOW()
FROM profiles p
WHERE u.id = p.id
  AND p.role = 'admin'
  AND u.role != 'admin';

-- Verify the fix
SELECT 
  u.id,
  u.email,
  u.role AS users_role,
  p.role AS profiles_role,
  u.is_active
FROM users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.email = 'your-email@example.com';
```

### Option 2: Make Bundle Updates Optional (Already Implemented)

The code already handles bundle update failures gracefully:
```javascript
// Save bundle tags (product_bundles) via API
if (selectedBundles.length > 0 || form.id) {
  try {
    await productsAPI.updateBundles(productId, selectedBundles)
  } catch (bundlesErr) {
    console.error('product_bundles error:', bundlesErr.message)
    // Error is logged but doesn't prevent product from being saved
  }
}
```

This means:
- Product will still be saved successfully
- Only bundle associations will fail silently
- No impact on core product creation/update functionality

## Verification Steps

### 1. Check Your Current User Role
```sql
SELECT 
  u.id,
  u.email,
  u.role,
  p.role AS profile_role
FROM users u
LEFT JOIN profiles p ON u.id = p.id
WHERE u.id = auth.uid();
```

### 2. Grant Admin Role
```sql
UPDATE users 
SET role = 'admin', updated_at = NOW()
WHERE id = auth.uid();
```

### 3. Test Product Creation
1. Log out and log back in to refresh the session
2. Go to Admin → Products
3. Create or edit a product
4. Add bundle associations
5. Save the product
6. Check browser console - should see no "Admin access required" errors

## Related Endpoints

The following endpoints require admin authentication:
- `PUT /api/products/:id/bundles` - Update product bundle associations
- `POST /api/products` - Create new product
- `PUT /api/products/:id` - Update product
- `DELETE /api/products/:id` - Delete product

## Middleware Flow

```
Request → authenticateToken → requireAdmin → Route Handler
           ↓                    ↓
       Verifies JWT         Checks role in users/profiles table
       Attaches req.user    Returns 403 if not admin
```

## Important Notes

1. **Role Sync**: The system checks BOTH `users` and `profiles` tables for the admin role. Make sure at least one has `role = 'admin'`.

2. **Session Refresh**: After updating your role in the database, you may need to log out and log back in for the change to take effect.

3. **Bundle Functionality**: Even if bundles fail to save, the product itself will save successfully. Bundles are an optional feature.

4. **Frontend Already Handles This**: The AdminProductsPage already catches and logs bundle errors without failing the entire save operation.

## Files Referenced
- `backend/routes/products.js` - Product routes with admin middleware
- `backend/middleware/auth.js` - Authentication and authorization middleware
- `frontend/src/pages/admin/AdminProductsPage.jsx` - Admin product management UI
- `frontend/src/services/apiClient.js` - API client with auth token handling
- `database/migrations/check_and_fix_admin_role.sql` - Database role check script
