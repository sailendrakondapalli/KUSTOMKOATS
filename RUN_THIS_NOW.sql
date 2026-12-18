-- ============================================
-- PAYMENT VERIFICATION FIX
-- Copy this entire script and run it in Supabase SQL Editor
-- ============================================

-- Drop the old function
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Create the corrected RPC function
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
  v_user_id UUID;
  v_user_email TEXT;
  v_total_amount NUMERIC;
BEGIN
  -- Check if order exists
  SELECT EXISTS(
    SELECT 1 FROM orders WHERE id = p_order_id
  ) INTO v_order_exists;

  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Get order details
  SELECT user_id, total_amount
  INTO v_user_id, v_total_amount
  FROM orders
  WHERE id = p_order_id;

  -- Get email
  IF v_user_id IS NOT NULL THEN
    SELECT email INTO v_user_email FROM auth.users WHERE id = v_user_id;
  ELSE
    SELECT guest_email INTO v_user_email FROM orders WHERE id = p_order_id;
  END IF;

  -- Update the order (NO updated_at column!)
  UPDATE orders
  SET 
    payment_status = p_payment_status,
    order_status = p_order_status,
    razorpay_payment_id = p_razorpay_payment_id,
    razorpay_order_id = p_razorpay_order_id,
    razorpay_signature = p_razorpay_signature
  WHERE id = p_order_id;

  -- Queue emails if paid
  IF p_payment_status = 'paid' AND v_user_email IS NOT NULL THEN
    -- Customer email
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata, status)
    VALUES (
      v_user_email,
      v_user_email,
      'order_confirmation',
      'high',
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', v_user_id,
        'total_amount', v_total_amount,
        'order_number', p_order_id::text
      ),
      'pending'
    );

    -- Business email
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata, status)
    VALUES (
      'orders@kustomkoats.in',
      'Kustom Koats Orders',
      'order_notification_business',
      'high',
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', v_user_id,
        'total_amount', v_total_amount,
        'order_number', p_order_id::text,
        'customer_email', v_user_email
      ),
      'pending'
    );

    -- Admin emails
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata, status)
    SELECT 
      au.email,
      au.email,
      'order_notification_admin',
      'high',
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', v_user_id,
        'total_amount', v_total_amount,
        'order_number', p_order_id::text,
        'customer_email', v_user_email,
        'admin_email', au.email
      ),
      'pending'
    FROM auth.users au
    WHERE au.id IN (SELECT user_id FROM admin_users WHERE role = 'admin');
  END IF;

  -- Return updated order (NO updated_at column!)
  SELECT jsonb_build_object(
    'id', id,
    'user_id', user_id,
    'guest_email', guest_email,
    'guest_name', guest_name,
    'total_amount', total_amount,
    'payment_status', payment_status,
    'order_status', order_status,
    'razorpay_payment_id', razorpay_payment_id,
    'razorpay_order_id', razorpay_order_id,
    'razorpay_signature', razorpay_signature,
    'created_at', created_at
  ) INTO v_order
  FROM orders
  WHERE id = p_order_id;

  RETURN v_order;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- Done!
SELECT '✅ Function updated successfully!' AS result;
