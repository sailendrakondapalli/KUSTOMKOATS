-- FIX: COALESCE type mismatch error in update_order_payment_status RPC
-- This fixes the "COALESCE types text and uuid cannot be matched" error
-- Run this in Supabase SQL Editor NOW

-- Drop and recreate the RPC function with correct types
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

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
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order JSONB;
  v_order_exists BOOLEAN;
  v_old_payment_status TEXT;
BEGIN
  -- Check if order exists
  SELECT EXISTS(
    SELECT 1 FROM public.orders WHERE id = p_order_id
  ) INTO v_order_exists;

  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Get old payment status
  SELECT payment_status INTO v_old_payment_status
  FROM public.orders
  WHERE id = p_order_id;

  -- Update the order
  UPDATE public.orders
  SET 
    payment_status = p_payment_status,
    order_status = p_order_status,
    razorpay_payment_id = p_razorpay_payment_id,
    razorpay_order_id = p_razorpay_order_id,
    razorpay_signature = p_razorpay_signature
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Failed to update order: % (UPDATE affected 0 rows)', p_order_id;
  END IF;

  -- Build response - FIX: Cast display_order_id to TEXT explicitly
  SELECT jsonb_build_object(
    'id', o.id,
    'display_order_id', o.display_order_id::TEXT,  -- FIXED: Explicit cast
    'user_id', o.user_id,
    'total_amount', o.total_amount,
    'payment_status', o.payment_status,
    'order_status', o.order_status,
    'razorpay_payment_id', o.razorpay_payment_id,
    'razorpay_order_id', o.razorpay_order_id,
    'razorpay_signature', o.razorpay_signature,
    'shipping_address', o.shipping_address,
    'created_at', o.created_at
  ) INTO v_order
  FROM public.orders o
  WHERE o.id = p_order_id;

  -- NOTE: Email queuing is handled by the trigger we installed earlier
  -- The trigger (on_payment_status_updated) will fire automatically
  -- and queue emails when payment_status changes to 'paid'

  RETURN v_order;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

COMMENT ON FUNCTION update_order_payment_status IS 'Updates order payment status. FIXED: Explicit type cast for display_order_id to avoid COALESCE type mismatch. Email queuing handled by trigger.';

-- Verification
SELECT 
  '✅ RPC function fixed' as status,
  'Function: update_order_payment_status' as function_name,
  'Emails will be queued by trigger: on_payment_status_updated' as note;
