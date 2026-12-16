-- ✅ FINAL CORRECTED VERSION - Run this in Supabase SQL Editor (STEP 1)
-- Migration 045: Fix payment verification update COALESCE error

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
AS $$
DECLARE
  v_order JSONB;
  v_old_payment_status TEXT;
BEGIN
  -- Get the old payment status
  SELECT payment_status INTO v_old_payment_status
  FROM orders
  WHERE id = p_order_id;

  -- Update the order (NO updated_at column)
  UPDATE orders
  SET 
    payment_status = p_payment_status,
    order_status = p_order_status,
    razorpay_payment_id = p_razorpay_payment_id,
    razorpay_order_id = p_razorpay_order_id,
    razorpay_signature = p_razorpay_signature
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Get the updated order
  SELECT jsonb_build_object(
    'id', id,
    'user_id', user_id,
    'total_amount', total_amount,
    'payment_status', payment_status,
    'order_status', order_status,
    'razorpay_payment_id', razorpay_payment_id,
    'razorpay_order_id', razorpay_order_id,
    'razorpay_signature', razorpay_signature,
    'shipping_address', shipping_address,
    'created_at', created_at
  ) INTO v_order
  FROM orders
  WHERE id = p_order_id;

  -- If payment status changed to 'paid', trigger email notifications
  IF v_old_payment_status != 'paid' AND p_payment_status = 'paid' THEN
    -- Queue confirmation emails for customer
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    SELECT 
      u.email,
      u.email,  -- Use email as name (no full_name column)
      'order_confirmation',
      'high',
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', o.user_id,
        'total_amount', o.total_amount,
        'order_number', o.id::text
      )
    FROM orders o
    JOIN auth.users u ON o.user_id = u.id
    WHERE o.id = p_order_id;

    -- Queue business notification emails
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    SELECT 
      'orders@kustomkoats.in',
      'Kustom Koats Orders',
      'order_notification_business',
      'high',
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', o.user_id,
        'total_amount', o.total_amount,
        'order_number', o.id::text,
        'customer_email', u.email,
        'customer_name', u.email  -- Use email as name
      )
    FROM orders o
    JOIN auth.users u ON o.user_id = u.id
    WHERE o.id = p_order_id;

    -- Queue admin notification emails
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    SELECT 
      au.email,
      au.email,  -- Use email as name
      'order_notification_admin',
      'high',
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', o.user_id,
        'total_amount', o.total_amount,
        'order_number', o.id::text,
        'customer_email', u.email,
        'customer_name', u.email,  -- Use email as name
        'admin_email', au.email
      )
    FROM orders o
    JOIN auth.users u ON o.user_id = u.id
    CROSS JOIN auth.users au
    WHERE o.id = p_order_id
      AND au.id IN (
        SELECT user_id FROM admin_users WHERE role = 'admin'
      );
  END IF;

  RETURN v_order;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;

COMMENT ON FUNCTION update_order_payment_status IS 'Updates order payment status and triggers email notifications. Bypasses COALESCE type mismatch in views/RLS.';
