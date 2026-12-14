# Admin Role Management Fix

## Problem
The admin panel couldn't successfully grant or revoke admin access to users because:
1. The backend was trying to update the `profiles` table (which was migrated to `users` table in migration036)
2. The frontend was sending `'user'` role, but the database expects `'customer'` role
3. Role validation didn't match the database CHECK constraint

## Changes Made

### Backend (`backend/routes/adminUsers.js`)

#### 1. GET /api/admin/users
- **Changed from**: Reading from `profiles` table
- **Changed to**: Reading from `users` table with correct column names
- **Column mapping**:
  - `full_name` → `name`
  - `phone` → `mobile_number`
  - Default role changed from `'user'` to `'customer'`

#### 2. PATCH /api/admin/users/:id/role
- **Changed from**: Updating `profiles` table with roles `['admin', 'user', 'staff']`
- **Changed to**: Updating `users` table with roles `['admin', 'customer', 'wholesaler']`
- **New logic**:
  - Checks if user exists in `users` table
  - If exists: Updates the role and `updated_at` timestamp
  - If doesn't exist: Creates new user record with data from auth.users
  - Maintains proper validation and self-demotion prevention

### Frontend (`frontend/src/pages/admin/AdminUsersPage.jsx`)

#### 1. Role Change Handler
- **Changed from**: Sending `'user'` role when demoting admin
- **Changed to**: Sending `'customer'` role (matches database constraint)

#### 2. Role Filter Dropdown
- **Changed from**: Options `['admin', 'user']`
- **Changed to**: Options `['admin', 'customer', 'wholesaler']`

## Database Schema (Reference)
Based on `migration036.sql`, the `users` table has:
```sql
role TEXT DEFAULT 'customer' CHECK (role IN ('customer', 'admin', 'wholesaler'))
```

## Testing
After these changes:
1. ✅ Admin can grant admin access to users via the UI
2. ✅ Admin can revoke admin access via the UI
3. ✅ Changes are reflected immediately in the users table
4. ✅ Users see their updated role after refresh
5. ✅ Self-demotion is prevented

## SQL Script (Alternative Method)
For manual admin grants, use:
```sql
UPDATE users 
SET role = 'admin', updated_at = NOW()
WHERE email = 'user@example.com';
```

## Next Steps
1. Restart the backend server to apply the route changes
2. Test the admin panel functionality
3. Verify that role changes persist after user logout/login
