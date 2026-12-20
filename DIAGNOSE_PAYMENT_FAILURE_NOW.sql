-- ================================================================
-- DIAGNOSE WHY PAYMENT VERIFICATION IS FAILING
-- Run this in Supabase SQL Editor to see what's wrong
-- ================================================================

-- 1. Check the latest order (the one that just failed)
SELECT 
  '1️⃣ LATEST ORDER' as check_name,
  id,
  user_id,
  guest_email,
  guest_name,
  payment_status,
  order_status,
  razorpay_payment_id,
  razorpay_order_id,
  total_amount,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- 2. Check if RPC function exists
SELECT 
  '2️⃣ RPC FUNCTION' as check_name,
  routine_name,
  routine_type,
  security_type
FROM information_schema.routines
WHERE routine_name = 'update_order_payment_status';

-- 3. Check if the order has a user_id or is a guest order
SELECT 
  '3️⃣ ORDER TYPE' as check_name,
  CASE 
    WHEN user_id IS NOT NULL THEN 'REGISTERED USER ORDER'
    WHEN guest_email IS NOT NULL THEN 'GUEST ORDER'
    ELSE 'UNKNOWN'
  END as order_type,
  user_id,
  guest_email,
  guest_name
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- 4. Check email_queue table structure
SELECT 
  '4️⃣ EMAIL QUEUE COLUMNS' as check_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'email_queue'
ORDER BY ordinal_position;

-- 5. Test if the RPC function can be called manually
-- (This will show the exact error message)
DO $$
DECLARE
  v_latest_order_id UUID;
  v_result JSONB;
BEGIN
  -- Get the latest pending order
  SELECT id INTO v_latest_order_id
  FROM orders
  WHERE payment_status = 'pending'
  ORDER BY created_at DESC
  LIMIT 1;

  IF v_latest_order_id IS NULL THEN
    RAISE NOTICE '5️⃣ RPC TEST: No pending orders found to test';
  ELSE
    BEGIN
      -- Try to call the RPC function
      SELECT update_order_payment_status(
        v_latest_order_id,
        'paid',
        'confirmed',
        'test_payment_id',
        'test_order_id',
        'test_signature'
      ) INTO v_result;
      
      RAISE NOTICE '5️⃣ RPC TEST: SUCCESS - Function executed without errors';
      RAISE NOTICE 'Result: %', v_result;
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE '5️⃣ RPC TEST: FAILED';
      RAISE NOTICE 'Error: %', SQLERRM;
      RAISE NOTICE 'Detail: %', SQLSTATE;
    END;
  END IF;
END $$;

-- 6. Check if there are any pending orders
SELECT 
  '6️⃣ PENDING ORDERS' as check_name,
  COUNT(*) as count
FROM orders
WHERE payment_status = 'pending'
  AND created_at > NOW() - INTERVAL '24 hours';

-- ================================================================
-- INTERPRETATION GUIDE:
-- ================================================================
-- 1️⃣ Shows your latest order - note if it's guest or registered user
-- 2️⃣ RPC function should exist with security_type = DEFINER
-- 3️⃣ Shows if order is GUEST or REGISTERED (important for email logic)
-- 4️⃣ Shows email_queue columns - should have: recipient_email, email_type, metadata
-- 5️⃣ Tests RPC function - shows exact error if it fails
-- 6️⃣ Shows how many payments are stuck
-- ================================================================
