-- ========================================================================
-- FIX RPC FUNCTION - Correct column name from shipping_address to address
-- Run this in Supabase SQL Editor
-- ========================================================================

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
    RAISE EXCEPTION 'Failed to update order: %', p_order_id;
  END IF;

  -- Build response - FIXED: use o.address instead of o.shipping_address
  SELECT jsonb_build_object(
    'id', o.id,
    'user_id', o.user_id,
    'total_amount', o.total_amount,
    'payment_status', o.payment_status,
    'order_status', o.order_status,
    'razorpay_payment_id', o.razorpay_payment_id,
    'razorpay_order_id', o.razorpay_order_id,
    'razorpay_signature', o.razorpay_signature,
    'address', o.address,
    'created_at', o.created_at
  ) INTO v_order
  FROM public.orders o
  WHERE o.id = p_order_id;

  -- Queue emails if payment status changed to paid
  IF v_old_payment_status != 'paid' AND p_payment_status = 'paid' THEN
    -- Customer confirmation email
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    SELECT 
      COALESCE(u.email, o.guest_email),
      COALESCE(u.email, o.guest_name, 'Customer'),
      'order_confirmation',
      1,
      jsonb_build_object(
        'order_id', p_order_id::TEXT,
        'user_id', o.user_id::TEXT,
        'total_amount', o.total_amount,
        'order_number', COALESCE(o.display_order_id, o.id::TEXT)
      )
    FROM public.orders o
    LEFT JOIN auth.users u ON o.user_id = u.id
    WHERE o.id = p_order_id
      AND COALESCE(u.email, o.guest_email) IS NOT NULL;

    -- Business notification
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    SELECT 
      'orders@kustomkoats.in',
      'Kustom Koats Orders',
      'order_notification_business',
      1,
      jsonb_build_object(
        'order_id', p_order_id::TEXT,
        'user_id', o.user_id::TEXT,
        'total_amount', o.total_amount,
        'order_number', COALESCE(o.display_order_id, o.id::TEXT),
        'customer_email', COALESCE(u.email, o.guest_email),
        'customer_name', COALESCE(u.email, o.guest_name)
      )
    FROM public.orders o
    LEFT JOIN auth.users u ON o.user_id = u.id
    WHERE o.id = p_order_id;

    -- Admin notifications
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    SELECT 
      au.email,
      au.email,
      'order_notification_admin',
      1,
      jsonb_build_object(
        'order_id', p_order_id::TEXT,
        'user_id', o.user_id::TEXT,
        'total_amount', o.total_amount,
        'order_number', COALESCE(o.display_order_id, o.id::TEXT),
        'customer_email', COALESCE(u.email, o.guest_email),
        'customer_name', COALESCE(u.email, o.guest_name),
        'admin_email', au.email
      )
    FROM public.orders o
    LEFT JOIN auth.users u ON o.user_id = u.id
    CROSS JOIN auth.users au
    WHERE o.id = p_order_id
      AND au.id IN (
        SELECT user_id FROM admin_users WHERE role = 'admin'
      );
  END IF;

  RETURN v_order;
END;
$$;

GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

COMMENT ON FUNCTION update_order_payment_status IS 'Updates order payment status and triggers email notifications. Uses SECURITY DEFINER to bypass RLS policies.';

SELECT 'RPC function fixed! Column name corrected from shipping_address to address.' AS status;
