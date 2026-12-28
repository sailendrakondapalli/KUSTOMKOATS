-- =============================================
-- Fix Addresses Table Foreign Key Constraint
-- =============================================
-- Error: Insert or update on table "addresses" violates 
-- foreign key constraint "addresses_user_id_fkey"
-- =============================================

-- Step 1: Check the current constraint
SELECT
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table,
    a.attname AS column_name,
    af.attname AS referenced_column
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
JOIN pg_attribute af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
WHERE conname = 'addresses_user_id_fkey';

-- Step 2: Drop the existing constraint
ALTER TABLE addresses 
DROP CONSTRAINT IF EXISTS addresses_user_id_fkey;

-- Step 3: Recreate the constraint pointing to the correct table
-- Check if 'users' table exists (it should based on your auth setup)
ALTER TABLE addresses
ADD CONSTRAINT addresses_user_id_fkey 
FOREIGN KEY (user_id) 
REFERENCES auth.users(id) 
ON DELETE CASCADE;

-- Step 4: Verify the new constraint
SELECT
    conname AS constraint_name,
    conrelid::regclass AS table_name,
    confrelid::regclass AS referenced_table,
    a.attname AS column_name,
    af.attname AS referenced_column
FROM pg_constraint c
JOIN pg_attribute a ON a.attnum = ANY(c.conkey) AND a.attrelid = c.conrelid
JOIN pg_attribute af ON af.attnum = ANY(c.confkey) AND af.attrelid = c.confrelid
WHERE conname = 'addresses_user_id_fkey';

-- =============================================
-- EXPLANATION:
-- =============================================
-- The addresses table has a user_id column that references users
-- In Supabase, user authentication is in the auth.users table
-- This script:
-- 1. Drops the old incorrect foreign key constraint
-- 2. Creates a new constraint pointing to auth.users(id)
-- 3. ON DELETE CASCADE means if a user is deleted, their addresses are too
-- =============================================

-- Step 5: Check if there are any orphaned addresses (addresses with invalid user_id)
SELECT 
  'ORPHANED ADDRESSES' as check_name,
  COUNT(*) as orphaned_count
FROM addresses a
WHERE NOT EXISTS (
  SELECT 1 FROM auth.users u WHERE u.id = a.user_id
);

-- Step 6: If orphaned addresses exist, delete them or assign to a valid user
-- Uncomment the line below to delete orphaned addresses:
-- DELETE FROM addresses WHERE user_id NOT IN (SELECT id FROM auth.users);

