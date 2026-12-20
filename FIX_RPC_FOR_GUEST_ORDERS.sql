-- ================================================================
-- FIX RPC FUNCTION TO HANDLE GUEST ORDERS
-- The current RPC function fails for guest checkouts because it
-- tries to JOIN auth.users which is NULL for guest orders
-- ================================================================

-- Drop the broken function
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Create fixed function that handles BOTH registered users AND guest orders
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
  v_customer_email TEXT;
  v_customer_name TEXT;
  v_user_id UUID;
BEGIN
  -- Check if order exists
  SELECT EXISTS(
    SELECT 1 FROM public.orders WHERE id = p_order_id
  ) INTO v_order_exists;

  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Get order details BEFORE update
  SELECT 
    payment_status,
    user_id,
    COALESCE(guest_email, (SELECT email FROM auth.users WHERE id = orders.user_id)),
    COALESCE(guest_name, (SELECT email FROM auth.users WHERE id = orders.user_id), 'Customer')
  INTO 
    v_old_payment_status,
    v_user_id,
    v_customer_email,
    v_customer_name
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

  -- Build response
  SELECT jsonb_build_object(
    'id', o.id,
    'user_id', o.user_id,
    'guest_email', o.guest_email,
    'guest_name', o.guest_name,
    'total_amount', o.total_amount,
    'payment_status', o.payment_status,
    'order_status', o.order_status,
    'razorpay_payment_id', o.razorpay_payment_id,
    'razorpay_order_id', o.razorpay_order_id,
    'created_at', o.created_at
  ) INTO v_order
  FROM public.orders o
  WHERE o.id = p_order_id;

  -- If payment status changed to 'paid', queue email notifications
  IF v_old_payment_status != 'paid' AND p_payment_status = 'paid' AND v_customer_email IS NOT NULL THEN
    
    -- Queue customer confirmation email
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    VALUES (
      v_customer_email,
      v_customer_name,
      'order_confirmation',
      1,
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', v_user_id,
        'total_amount', (SELECT total_amount FROM orders WHERE id = p_order_id),
        'order_number', p_order_id::text
      )
    );

    -- Queue business notification
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    VALUES (
      'orders@kustomkoats.in',
      'Kustom Koats Orders',
      'order_notification_business',
      1,
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', v_user_id,
        'total_amount', (SELECT total_amount FROM orders WHERE id = p_order_id),
        'order_number', p_order_id::text,
        'customer_email', v_customer_email,
        'customer_name', v_customer_name
      )
    );

    -- Queue admin notification (to main admin email)
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    VALUES (
      'sailendrakondapalli@gmail.com',
      'Admin',
      'order_notification_admin',
      1,
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', v_user_id,
        'total_amount', (SELECT total_amount FROM orders WHERE id = p_order_id),
        'order_number', p_order_id::text,
        'customer_email', v_customer_email,
        'customer_name', v_customer_name
      )
    );
  END IF;

  RETURN v_order;
END;
$$;

-- Grant permissions
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- Add comment
COMMENT ON FUNCTION update_order_payment_status IS 'Fixed version: Updates order payment status for both registered users and guest checkouts. Handles guest_email and user_id scenarios.';

-- ================================================================
-- VERIFY THE FIX
-- ================================================================

SELECT 'RPC FUNCTION FIXED!' as status;

-- Test with the latest order
SELECT 
  '✅ TEST THIS ORDER' as action,
  id,
  CASE 
    WHEN user_id IS NOT NULL THEN 'Registered User'
    WHEN guest_email IS NOT NULL THEN 'Guest Order'
    ELSE 'Unknown'
  END as order_type,
  payment_status,
  order_status
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- ================================================================
-- WHAT THIS FIX DOES:
-- ================================================================
-- 1. Gets customer email from EITHER guest_email OR auth.users
-- 2. Gets customer name from EITHER guest_name OR auth.users email
-- 3. Doesn't fail if user_id is NULL (guest orders)
-- 4. Queues emails using the retrieved email/name
-- 5. Works for BOTH registered users and guest checkouts
-- ================================================================
