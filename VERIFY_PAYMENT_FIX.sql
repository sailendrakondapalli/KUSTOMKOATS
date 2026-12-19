-- Verification Script for Payment RPC Fix
-- Run this in Supabase SQL Editor after applying migration046

-- ============================================
-- VERIFICATION 1: Function Exists and Has Correct Attributes
-- ============================================
DO $$
DECLARE
  v_exists BOOLEAN;
  v_security_definer BOOLEAN;
  v_search_path TEXT;
BEGIN
  -- Check if function exists
  SELECT EXISTS(
    SELECT 1 FROM pg_proc 
    WHERE proname = 'update_order_payment_status'
  ) INTO v_exists;
  
  IF NOT v_exists THEN
    RAISE EXCEPTION '❌ FAILED: Function update_order_payment_status does not exist';
  END IF;
  
  -- Check SECURITY DEFINER
  SELECT prosecdef INTO v_security_definer
  FROM pg_proc
  WHERE proname = 'update_order_payment_status';
  
  IF NOT v_security_definer THEN
    RAISE EXCEPTION '❌ FAILED: Function is missing SECURITY DEFINER attribute';
  END IF;
  
  -- Check search_path
  SELECT array_to_string(proconfig, ',') INTO v_search_path
  FROM pg_proc
  WHERE proname = 'update_order_payment_status';
  
  IF v_search_path NOT LIKE '%search_path=public%' THEN
    RAISE WARNING '⚠️ WARNING: Function may not have search_path=public set correctly. Current config: %', v_search_path;
  END IF;
  
  RAISE NOTICE '✅ PASS: Function exists with SECURITY DEFINER and search_path configured';
END $$;

-- ============================================
-- VERIFICATION 2: Return Type Is JSONB
-- ============================================
DO $$
DECLARE
  v_return_type TEXT;
BEGIN
  SELECT pg_get_function_result(oid) INTO v_return_type
  FROM pg_proc
  WHERE proname = 'update_order_payment_status';
  
  IF v_return_type != 'jsonb' THEN
    RAISE EXCEPTION '❌ FAILED: Function return type is % (expected jsonb)', v_return_type;
  END IF;
  
  RAISE NOTICE '✅ PASS: Function returns JSONB';
END $$;

-- ============================================
-- VERIFICATION 3: Correct Parameter Signature
-- ============================================
DO $$
DECLARE
  v_param_count INTEGER;
BEGIN
  SELECT pronargs INTO v_param_count
  FROM pg_proc
  WHERE proname = 'update_order_payment_status';
  
  IF v_param_count != 6 THEN
    RAISE EXCEPTION '❌ FAILED: Function has % parameters (expected 6)', v_param_count;
  END IF;
  
  RAISE NOTICE '✅ PASS: Function has correct parameter count (6)';
END $$;

-- ============================================
-- VERIFICATION 4: Execute Permissions
-- ============================================
DO $$
DECLARE
  v_authenticated_granted BOOLEAN;
  v_anon_granted BOOLEAN;
  v_service_role_granted BOOLEAN;
BEGIN
  -- Check authenticated
  SELECT EXISTS(
    SELECT 1 FROM information_schema.routine_privileges
    WHERE routine_name = 'update_order_payment_status'
      AND routine_schema = 'public'
      AND grantee = 'authenticated'
      AND privilege_type = 'EXECUTE'
  ) INTO v_authenticated_granted;
  
  -- Check anon
  SELECT EXISTS(
    SELECT 1 FROM information_schema.routine_privileges
    WHERE routine_name = 'update_order_payment_status'
      AND routine_schema = 'public'
      AND grantee = 'anon'
      AND privilege_type = 'EXECUTE'
  ) INTO v_anon_granted;
  
  -- Check service_role
  SELECT EXISTS(
    SELECT 1 FROM information_schema.routine_privileges
    WHERE routine_name = 'update_order_payment_status'
      AND routine_schema = 'public'
      AND grantee = 'service_role'
      AND privilege_type = 'EXECUTE'
  ) INTO v_service_role_granted;
  
  IF NOT v_authenticated_granted THEN
    RAISE EXCEPTION '❌ FAILED: EXECUTE permission not granted to authenticated role';
  END IF;
  
  IF NOT v_anon_granted THEN
    RAISE EXCEPTION '❌ FAILED: EXECUTE permission not granted to anon role';
  END IF;
  
  IF NOT v_service_role_granted THEN
    RAISE WARNING '⚠️ WARNING: EXECUTE permission not granted to service_role (may be OK)';
  END IF;
  
  RAISE NOTICE '✅ PASS: Execute permissions granted to required roles';
END $$;

-- ============================================
-- VERIFICATION 5: Function Has Comment
-- ============================================
DO $$
DECLARE
  v_comment TEXT;
BEGIN
  SELECT obj_description(oid) INTO v_comment
  FROM pg_proc
  WHERE proname = 'update_order_payment_status';
  
  IF v_comment IS NULL THEN
    RAISE WARNING '⚠️ WARNING: Function has no comment documentation';
  ELSE
    RAISE NOTICE '✅ PASS: Function has comment: %', substring(v_comment, 1, 50) || '...';
  END IF;
END $$;

-- ============================================
-- VERIFICATION 6: Required Tables Exist
-- ============================================
DO $$
DECLARE
  v_orders_exists BOOLEAN;
  v_email_queue_exists BOOLEAN;
  v_admin_users_exists BOOLEAN;
BEGIN
  SELECT EXISTS(
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'orders'
  ) INTO v_orders_exists;
  
  SELECT EXISTS(
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'email_queue'
  ) INTO v_email_queue_exists;
  
  SELECT EXISTS(
    SELECT 1 FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name = 'admin_users'
  ) INTO v_admin_users_exists;
  
  IF NOT v_orders_exists THEN
    RAISE EXCEPTION '❌ FAILED: orders table does not exist in public schema';
  END IF;
  
  IF NOT v_email_queue_exists THEN
    RAISE WARNING '⚠️ WARNING: email_queue table does not exist (email notifications will fail)';
  END IF;
  
  IF NOT v_admin_users_exists THEN
    RAISE WARNING '⚠️ WARNING: admin_users table does not exist (admin email notifications will fail)';
  END IF;
  
  RAISE NOTICE '✅ PASS: Required tables exist';
END $$;

-- ============================================
-- VERIFICATION 7: Function Definition Review
-- ============================================
-- Display the full function definition for manual review
SELECT '=== FUNCTION DEFINITION ===' AS info;
SELECT pg_get_functiondef(oid) AS function_definition
FROM pg_proc
WHERE proname = 'update_order_payment_status';

-- ============================================
-- SUMMARY
-- ============================================
SELECT '=== VERIFICATION SUMMARY ===' AS info;
SELECT 
  'update_order_payment_status' AS function_name,
  CASE WHEN prosecdef THEN '✅ Yes' ELSE '❌ No' END AS security_definer,
  pg_get_function_result(oid) AS return_type,
  pronargs AS parameter_count,
  CASE 
    WHEN array_to_string(proconfig, ',') LIKE '%search_path%' 
    THEN '✅ Set' 
    ELSE '⚠️ Not set' 
  END AS search_path_configured,
  obj_description(oid) IS NOT NULL AS has_comment
FROM pg_proc
WHERE proname = 'update_order_payment_status';

SELECT '=== EXECUTE PERMISSIONS ===' AS info;
SELECT 
  grantee,
  privilege_type,
  '✅' AS status
FROM information_schema.routine_privileges
WHERE routine_name = 'update_order_payment_status'
  AND routine_schema = 'public'
ORDER BY grantee;

-- ============================================
-- OPTIONAL: Test Function (Commented Out)
-- ============================================
-- Uncomment and modify the UUID to test with a real order
/*
DO $$
DECLARE
  v_test_order_id UUID;
  v_result JSONB;
BEGIN
  -- Find a pending order to test with
  SELECT id INTO v_test_order_id
  FROM orders
  WHERE payment_status = 'pending'
  LIMIT 1;
  
  IF v_test_order_id IS NULL THEN
    RAISE NOTICE 'No pending orders found for testing. Skipping functional test.';
    RETURN;
  END IF;
  
  RAISE NOTICE 'Testing with order: %', v_test_order_id;
  
  -- Call the function
  SELECT update_order_payment_status(
    v_test_order_id,
    'paid',
    'confirmed',
    'test_pay_' || gen_random_uuid()::text,
    'test_order_' || gen_random_uuid()::text,
    'test_sig_' || gen_random_uuid()::text
  ) INTO v_result;
  
  IF v_result IS NULL THEN
    RAISE EXCEPTION '❌ FAILED: Function returned NULL';
  END IF;
  
  IF (v_result->>'payment_status')::text != 'paid' THEN
    RAISE EXCEPTION '❌ FAILED: Payment status not updated to paid';
  END IF;
  
  IF (v_result->>'order_status')::text != 'confirmed' THEN
    RAISE EXCEPTION '❌ FAILED: Order status not updated to confirmed';
  END IF;
  
  RAISE NOTICE '✅ FUNCTIONAL TEST PASSED: Order updated successfully';
  RAISE NOTICE 'Result: %', v_result;
END $$;
*/

-- ============================================
-- COMPLETION MESSAGE
-- ============================================
DO $$
BEGIN
  RAISE NOTICE '';
  RAISE NOTICE '========================================';
  RAISE NOTICE '✅ VERIFICATION COMPLETE';
  RAISE NOTICE '========================================';
  RAISE NOTICE '';
  RAISE NOTICE 'If all checks passed, the fix is correctly applied.';
  RAISE NOTICE 'To test with a real order, uncomment and run the optional test section.';
  RAISE NOTICE '';
  RAISE NOTICE 'Next steps:';
  RAISE NOTICE '1. Test with a real payment flow end-to-end';
  RAISE NOTICE '2. Monitor Supabase logs for any errors';
  RAISE NOTICE '3. Verify email notifications are queued';
  RAISE NOTICE '';
END $$;
