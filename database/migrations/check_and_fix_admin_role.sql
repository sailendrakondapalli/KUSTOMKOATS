-- Check and Fix Admin Role for Current User
-- This script checks if the current user has admin role and fixes it if needed

-- Step 1: Check current admin users
SELECT 
  id,
  email,
  role,
  name,
  is_active
FROM users
WHERE role = 'admin'
ORDER BY created_at DESC;

-- Step 2: If you need to grant admin access to a specific user, uncomment and modify:
-- UPDATE users 
-- SET role = 'admin', updated_at = NOW()
-- WHERE email = 'your-email@example.com';

-- Step 3: Sync admin role from profiles table if it exists there
UPDATE users u
SET role = 'admin', updated_at = NOW()
FROM profiles p
WHERE u.id = p.id
  AND p.role = 'admin'
  AND u.role != 'admin';

-- Step 4: Show all users with their roles
SELECT 
  u.id,
  u.email,
  u.role AS users_role,
  p.role AS profiles_role,
  u.is_active,
  u.created_at
FROM users u
LEFT JOIN profiles p ON u.id = p.id
ORDER BY u.created_at DESC
LIMIT 10;

-- Step 5: Summary
DO $$
DECLARE
  admin_count INTEGER;
  total_users INTEGER;
  users_with_profile_mismatch INTEGER;
BEGIN
  SELECT COUNT(*) INTO admin_count FROM users WHERE role = 'admin';
  SELECT COUNT(*) INTO total_users FROM users;
  SELECT COUNT(*) INTO users_with_profile_mismatch 
  FROM users u 
  JOIN profiles p ON u.id = p.id 
  WHERE u.role != p.role;
  
  RAISE NOTICE '📊 User Role Summary:';
  RAISE NOTICE '   Total users: %', total_users;
  RAISE NOTICE '   Admin users: %', admin_count;
  RAISE NOTICE '   Users with role mismatch: %', users_with_profile_mismatch;
  
  IF admin_count = 0 THEN
    RAISE WARNING '⚠️  No admin users found! You need to manually set at least one user as admin.';
    RAISE NOTICE '   Run: UPDATE users SET role = ''admin'' WHERE email = ''your-email@example.com'';';
  END IF;
END $$;
