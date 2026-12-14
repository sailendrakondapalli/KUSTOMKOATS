-- Fix Admin Sync Issues
-- This migration syncs auth.users with users table and grants admin access

-- Step 1: Insert thallapallykirankumar75@gmail.com into users table with admin role
-- First, we need to get the user ID from auth.users
-- Since we can't directly query auth.users in a migration, we'll use the ID from the test output

INSERT INTO users (id, email, role, name, is_active, created_at, updated_at)
VALUES (
  '3f2e665f-8102-46ea-ae13-a91d1b2492a9'::uuid,
  'thallapallykirankumar75@gmail.com',
  'admin',
  'Kiran Kumar',
  true,
  NOW(),
  NOW()
)
ON CONFLICT (id) DO UPDATE SET
  role = 'admin',
  email = EXCLUDED.email,
  updated_at = NOW();

-- Step 2: Sync all auth.users who are missing from users table
-- Create them as customers by default
-- Note: This requires a function since we can't directly access auth.users in SQL

-- Step 3: Migrate any remaining admin users from profiles to users
INSERT INTO users (id, email, role, name, is_active, created_at, updated_at)
SELECT 
  p.id,
  p.email,
  p.role,
  p.full_name,
  true,
  COALESCE(p.created_at, NOW()),
  NOW()
FROM profiles p
WHERE p.role = 'admin'
  AND NOT EXISTS (SELECT 1 FROM users u WHERE u.id = p.id)
ON CONFLICT (id) DO UPDATE SET
  role = EXCLUDED.role,
  email = COALESCE(EXCLUDED.email, users.email),
  name = COALESCE(EXCLUDED.name, users.name),
  updated_at = NOW();

-- Step 4: Update any users who have email as NULL
UPDATE users u
SET email = au.email
FROM auth.users au
WHERE u.id = au.id
  AND u.email IS NULL;

-- Step 5: Verify the results
SELECT 
  id,
  email,
  role,
  name,
  is_active,
  created_at
FROM users
WHERE role = 'admin'
ORDER BY created_at DESC;

-- Summary
DO $$
DECLARE
  admin_count INTEGER;
  total_users INTEGER;
BEGIN
  SELECT COUNT(*) INTO admin_count FROM users WHERE role = 'admin';
  SELECT COUNT(*) INTO total_users FROM users;
  
  RAISE NOTICE '✅ Migration complete!';
  RAISE NOTICE '   Total users: %', total_users;
  RAISE NOTICE '   Admin users: %', admin_count;
END $$;
