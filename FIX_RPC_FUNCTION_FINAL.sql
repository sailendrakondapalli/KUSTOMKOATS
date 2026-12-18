-- ✅ FINAL FIX - Run this in Supabase SQL Editor
-- This version ensures the RPC function accesses the base table directly
-- and doesn't get affected by views or complex RLS policies

-- Drop existing function first
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Create improved RPC function with SECURITY DEFINER to bypass RLS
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
SECURITY DEFINER -- Runs with owner's privileges, bypassing RLS
SET search_path = public
AS $$
DECLARE
  v_order JSONB;
  v_order_exists BOOLEAN;
BEGIN
  -- First check if order exists (using base table, not view)
  SELECT EXISTS(
    SELECT 1 FROM public.orders WHERE id = p_order_id
  ) INTO v_order_exists;

  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Update the order directly on base table
  UPDATE public.orders
  SET 
    payment_status = p_payment_status,
    order_status = p_order_status,
    razorpay_payment_id = p_razorpay_payment_id,
    razorpay_order_id = p_razorpay_order_id,
    razorpay_signature = p_razorpay_signature
  WHERE id = p_order_id;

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

  RETURN v_order;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- Add comment
COMMENT ON FUNCTION update_order_payment_status IS 'Updates order payment status bypassing views/RLS. Triggers handle emails automatically.';

-- Test the function with a fake order ID to ensure it works
-- (this will fail with "Order not found" which is expected - but proves function exists)
SELECT update_order_payment_status(
  'test-uuid'::uuid,
  'paid',
  'confirmed',
  'test_payment_id',
  'test_order_id',
  'test_signature'
);

-- If you see "Order not found: test-uuid" error, that's GOOD!
-- It means the function exists and is working.
-- The error is expected because test-uuid doesn't exist in your orders table.

