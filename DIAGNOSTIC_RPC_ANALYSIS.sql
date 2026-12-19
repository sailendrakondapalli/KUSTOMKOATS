-- ========================================
-- TASK 3.1: RPC Function Diagnostic Analysis
-- ========================================
-- Purpose: Examine current update_order_payment_status function
-- to identify the root cause of "COALESCE types text and uuid cannot be matched" error

-- ========================================
-- 1. GET CURRENT FUNCTION DEFINITION
-- ========================================
SELECT pg_get_functiondef('update_order_payment_status'::regproc) AS function_definition;

-- ========================================
-- 2. CHECK FUNCTION ATTRIBUTES
-- ========================================
-- Check for SECURITY DEFINER, search_path, and other attributes
SELECT 
    p.proname AS function_name,
    p.prosecdef AS is_security_definer,
    p.provolatile AS volatility,
    pg_get_function_arguments(p.oid) AS arguments,
    pg_get_function_result(p.oid) AS return_type,
    p.prosrc AS source_code
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE p.proname = 'update_order_payment_status'
AND n.nspname = 'public';

-- ========================================
-- 3. REVIEW FUNCTION PERMISSIONS
-- ========================================
-- Check which roles have EXECUTE permission
SELECT 
    routine_schema,
    routine_name,
    grantee,
    privilege_type,
    is_grantable
FROM information_schema.routine_privileges 
WHERE routine_name = 'update_order_payment_status'
ORDER BY grantee;

-- ========================================
-- 4. CHECK RLS POLICIES ON ORDERS TABLE
-- ========================================
-- Review all RLS policies that might interfere with updates
SELECT 
    schemaname,
    tablename,
    policyname,
    permissive,
    roles,
    cmd,
    qual,
    with_check
FROM pg_policies 
WHERE tablename = 'orders'
ORDER BY policyname;

-- ========================================
-- 5. CHECK ORDERS TABLE STRUCTURE
-- ========================================
-- Verify column types (especially for COALESCE type mismatch)
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
AND table_name = 'orders'
AND column_name IN (
    'id', 'order_id', 'payment_status', 'order_status',
    'razorpay_payment_id', 'razorpay_order_id', 'razorpay_signature'
)
ORDER BY ordinal_position;

-- ========================================
-- 6. CHECK IF RLS IS ENABLED ON ORDERS TABLE
-- ========================================
SELECT 
    schemaname,
    tablename,
    rowsecurity AS rls_enabled
FROM pg_tables
WHERE tablename = 'orders'
AND schemaname = 'public';

-- ========================================
-- 7. IDENTIFY COALESCE TYPE MISMATCH LOCATION
-- ========================================
-- This query helps identify where text and uuid types are mixed
-- Look for any column that might be using COALESCE with incompatible types
SELECT 
    'Looking for COALESCE usage in function source code...' AS analysis;

-- Extract the source code for manual inspection
SELECT 
    p.proname,
    p.prosrc
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE p.proname = 'update_order_payment_status'
AND n.nspname = 'public';

-- ========================================
-- 8. CHECK EXISTING MIGRATION FILES
-- ========================================
-- Note: This would be run as a separate file system check
-- Look for files in database/migrations/ that created this function

-- ========================================
-- 9. TEST ORDER DATA SAMPLE
-- ========================================
-- Get a sample order to understand current data structure
SELECT 
    id,
    order_id,
    payment_status,
    order_status,
    razorpay_payment_id,
    razorpay_order_id,
    razorpay_signature,
    created_at
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- ========================================
-- ANALYSIS CHECKLIST
-- ========================================
-- [ ] Does function have SECURITY DEFINER?
-- [ ] Does function set search_path?
-- [ ] Are GRANT EXECUTE statements present?
-- [ ] Are there conflicting RLS policies?
-- [ ] Where is the COALESCE type mismatch occurring?
-- [ ] What are the actual column types in orders table?
-- [ ] Is the function using the correct parameter types?

-- ========================================
-- EXPECTED FINDINGS (from Task 1)
-- ========================================
-- Error: "COALESCE types text and uuid cannot be matched"
-- Root cause: Likely mixing text and uuid types in COALESCE() call
-- Common issue: COALESCE(text_column, uuid_value) or vice versa
-- Solution: Cast types to match, e.g., COALESCE(column::text, value::text)
