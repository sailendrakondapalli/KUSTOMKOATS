-- 🚨 CRITICAL FIX - Payment Verification RPC Function
-- Run this ENTIRE file in Supabase SQL Editor to fix payment verification

-- =========================================
-- STEP 1: Drop existing function
-- =========================================
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

-- =========================================
-- STEP 2: Create fixed RPC function
-- =========================================
CREATE OR REPLACE FUNCTION update_order_payment_status(
  p_order_id UUID,
  p_payment_status TEXT,
  p_order_status TEXT,
  p_razorpay_payment_id TEXT,
  p_razorpay_order_id TEXT,
  p_razorpay_signature TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER -- Critical: Runs with owner's privileges, bypassing RLS
SET search_path = public -- Critical: Explicitly set schema to find tables
AS $$
DECLARE
  v_order JSONB;
  v_order_exists BOOLEAN;
BEGIN
  -- Log for debugging
  RAISE NOTICE 'Updating order: % with payment: %', p_order_id, p_razorpay_payment_id;

  -- First check if order exists (using base table, not view)
  SELECT EXISTS(
    SELECT 1 FROM public.orders WHERE id = p_order_id
  ) INTO v_order_exists;

  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Update the order directly on base table (not through views)
  UPDATE public.orders
  SET 
    payment_status = p_payment_status,
    order_status = p_order_status,
    razorpay_payment_id = p_razorpay_payment_id,
    razorpay_order_id = p_razorpay_order_id,
    razorpay_signature = p_razorpay_signature
  WHERE id = p_order_id;

  -- Verify update succeeded
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Failed to update order: % (UPDATE affected 0 rows)', p_order_id;
  END IF;

  -- Build response object from base table
  SELECT jsonb_build_object(
    'id', o.id,
    'user_id', o.user_id,
    'total_amount', o.total_amount,
    'payment_status', o.payment_status,
    'order_status', o.order_status,
    'razorpay_payment_id', o.razorpay_payment_id,
    'razorpay_order_id', o.razorpay_order_id,
    'razorpay_signature', o.razorpay_signature,
    'created_at', o.created_at
  ) INTO v_order
  FROM public.orders o
  WHERE o.id = p_order_id;

  RAISE NOTICE 'Order updated successfully: %', p_order_id;

  RETURN v_order;
END;
$$;

-- =========================================
-- STEP 3: Grant permissions to all roles
-- =========================================
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- =========================================
-- STEP 4: Add documentation comment
-- =========================================
COMMENT ON FUNCTION update_order_payment_status IS 'Updates order payment status after Razorpay verification. Bypasses RLS using SECURITY DEFINER. Email triggers fire automatically on UPDATE.';

-- =========================================
-- VERIFICATION QUERIES
-- =========================================

-- Verify function exists
SELECT 
  'Function Status' as check_name,
  routine_name,
  routine_type,
  security_type,
  'EXISTS' as status
FROM information_schema.routines
WHERE routine_name = 'update_order_payment_status'
  AND routine_schema = 'public';

-- Check permissions
SELECT 
  'Permissions' as check_name,
  grantee,
  privilege_type
FROM information_schema.routine_privileges
WHERE routine_name = 'update_order_payment_status'
  AND routine_schema = 'public';

-- =========================================
-- ✅ FUNCTION FIXED!
-- =========================================
-- Next steps:
-- 1. Verify Render environment variables are set:
--    - RAZORPAY_KEY_ID=rzp_live_Tm8zdwG0mHgj7d
--    - RAZORPAY_KEY_SECRET=AWP1CzXtN5YH27u0OqfedDqG
-- 2. Wait for Render to redeploy (or manually trigger redeploy)
-- 3. Try a ₹1 test payment on production
-- 4. Check backend logs on Render for success/error messages
-- 5. Run DIAGNOSE_LATEST_PAYMENT_FAILURE.sql to verify order status
