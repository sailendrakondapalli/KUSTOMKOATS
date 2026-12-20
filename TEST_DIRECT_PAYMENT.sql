-- Test Direct Payment Flow Setup
-- Run this in Supabase SQL Editor to verify everything is configured

-- ============================================
-- Step 1: Check if RPC function exists
-- ============================================
SELECT 
  proname AS function_name,
  prosecdef AS is_security_definer,
  CASE 
    WHEN prosecdef THEN '✅ SECURITY DEFINER enabled (can bypass RLS)'
    ELSE '❌ SECURITY DEFINER missing (will fail with RLS)'
  END AS status
FROM pg_proc 
WHERE proname = 'update_order_payment_status';

-- Expected: 1 row with is_security_definer = true


-- ============================================
-- Step 2: Check function permissions
-- ============================================
SELECT 
  routine_name,
  grantee,
  privilege_type
FROM information_schema.routine_privileges 
WHERE routine_name = 'update_order_payment_status'
ORDER BY grantee;

-- Expected: authenticated, anon, service_role all have EXECUTE permission


-- ============================================
-- Step 3: Verify orders table structure
-- ============================================
SELECT 
  column_name, 
  data_type,
  is_nullable
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'orders'
  AND column_name IN (
    'id', 'payment_status', 'order_status', 
    'razorpay_payment_id', 'razorpay_order_id', 'razorpay_signature'
  )
ORDER BY column_name;

-- Expected: All 6 columns exist


-- ============================================
-- Step 4: Check email_queue table exists
-- ============================================
SELECT 
  column_name, 
  data_type
FROM information_schema.columns 
WHERE table_schema = 'public' 
  AND table_name = 'email_queue'
  AND column_name IN (
    'id', 'recipient_email', 'email_type', 'priority', 'metadata', 'status'
  )
ORDER BY column_name;

-- Expected: All 6 columns exist


-- ============================================
-- Step 5: Test RPC function with dummy data
-- ============================================
-- NOTE: This will create a test order. Run this only if you want to test the full flow.
-- Comment out if you don't want test data.

-- First, create a test order
/*
INSERT INTO orders (
  id,
  user_id,
  total_amount,
  payment_status,
  order_status,
  payment_method,
  address,
  razorpay_order_id
) VALUES (
  '00000000-0000-0000-0000-000000000001'::uuid,
  NULL,  -- guest order
  100,
  'pending',
  'pending',
  'razorpay',
  '{"city": "Test City", "phone": "1234567890", "state": "Test State", "address1": "Test Address"}',
  'order_test_123'
) ON CONFLICT (id) DO NOTHING;

-- Now test the RPC function
SELECT update_order_payment_status(
  '00000000-0000-0000-0000-000000000001'::uuid,
  'paid',
  'confirmed',
  'pay_test_123',
  'order_test_123',
  'test_signature_123'
);

-- Check if order was updated
SELECT 
  id,
  payment_status,
  order_status,
  razorpay_payment_id,
  razorpay_order_id
FROM orders
WHERE id = '00000000-0000-0000-0000-000000000001';

-- Check if emails were queued
SELECT 
  recipient_email,
  email_type,
  priority,
  status,
  metadata->>'order_id' as order_id
FROM email_queue
WHERE (metadata->>'order_id')::uuid = '00000000-0000-0000-0000-000000000001';

-- Clean up test data
DELETE FROM email_queue WHERE (metadata->>'order_id')::uuid = '00000000-0000-0000-0000-000000000001';
DELETE FROM orders WHERE id = '00000000-0000-0000-0000-000000000001';
*/


-- ============================================
-- Summary
-- ============================================
SELECT 
  '✅ Setup verification complete!' as message,
  'If all checks passed, deploy the Edge Function and test with real payment' as next_step;
