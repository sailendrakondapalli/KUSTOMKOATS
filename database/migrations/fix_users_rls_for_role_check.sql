-- Fix RLS policies on users table to allow self role checking
-- This allows users to check their own role (needed for admin access verification)

-- Drop existing "Users can view own profile" policy if it exists
DROP POLICY IF EXISTS "Users can view own profile" ON users;

-- Recreate it to ensure users can see their own role
CREATE POLICY "Users can view own profile"
  ON users FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

-- Verify the policy exists
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual
FROM pg_policies
WHERE tablename = 'users'
  AND policyname = 'Users can view own profile';

-- Check if RLS is enabled
SELECT tablename, rowsecurity
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename = 'users';
