-- ============================================================================
-- CREATE ADMIN_USERS TABLE
-- ============================================================================
-- This table is required by the RPC function for admin email notifications
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Create admin_users table
CREATE TABLE IF NOT EXISTS admin_users (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL DEFAULT 'admin',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT TIMEZONE('utc', NOW()),
  UNIQUE(user_id)
);

-- Add index for faster lookups
CREATE INDEX IF NOT EXISTS idx_admin_users_role ON admin_users(role);
CREATE INDEX IF NOT EXISTS idx_admin_users_user_id ON admin_users(user_id);

-- Enable RLS on admin_users table
ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- Allow service_role to manage admin_users
CREATE POLICY "Service role can manage admin_users"
  ON admin_users FOR ALL
  USING (auth.role() = 'service_role');

-- ============================================================================
-- Now add yourself as an admin
-- ============================================================================
-- First, find your user_id by running this query:
-- SELECT id, email FROM auth.users WHERE email = 'sailendrakondapalli@gmail.com';
-- 
-- Then run this, replacing 'your-user-id-here' with the actual UUID:
-- 
-- INSERT INTO admin_users (user_id, role)
-- VALUES ('your-user-id-here', 'admin')
-- ON CONFLICT (user_id) DO NOTHING;
-- ============================================================================

-- For quick setup, let's try to find and add the user automatically:
DO $$
DECLARE
  v_user_id UUID;
BEGIN
  -- Find the user ID for sailendrakondapalli@gmail.com
  SELECT id INTO v_user_id
  FROM auth.users
  WHERE email = 'sailendrakondapalli@gmail.com'
  LIMIT 1;
  
  -- If found, add to admin_users
  IF v_user_id IS NOT NULL THEN
    INSERT INTO admin_users (user_id, role)
    VALUES (v_user_id, 'admin')
    ON CONFLICT (user_id) DO NOTHING;
    
    RAISE NOTICE 'Added user % as admin', v_user_id;
  ELSE
    RAISE NOTICE 'User sailendrakondapalli@gmail.com not found in auth.users';
  END IF;
END $$;

-- Verify setup
SELECT 
  'admin_users table' as component,
  '✅ Created' as status;

-- Check if admin was added
SELECT 
  u.email,
  au.role,
  '✅ Will receive admin emails' as status
FROM admin_users au
JOIN auth.users u ON au.user_id = u.id;

-- ============================================================================
-- ✅ TABLE CREATED!
-- ============================================================================
-- You should see confirmation that admin_users table was created
-- and your email added as admin
-- ============================================================================
