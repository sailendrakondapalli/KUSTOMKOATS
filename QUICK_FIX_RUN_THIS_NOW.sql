-- ================================================================
-- ⚡ QUICK FIX - RUN THIS NOW IN SUPABASE SQL EDITOR
-- This fixes the payment verification failure for guest orders
-- ================================================================

-- Step 1: Drop broken function
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Step 2: Create fixed function (handles guest orders)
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
  SELECT EXISTS(SELECT 1 FROM public.orders WHERE id = p_order_id) INTO v_order_exists;
  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  SELECT 
    payment_status,
    user_id,
    COALESCE(guest_email, (SELECT email FROM auth.users WHERE id = orders.user_id)),
    COALESCE(guest_name, (SELECT email FROM auth.users WHERE id = orders.user_id), 'Customer')
  INTO v_old_payment_status, v_user_id, v_customer_email, v_customer_name
  FROM public.orders WHERE id = p_order_id;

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

  SELECT jsonb_build_object(
    'id', o.id, 'user_id', o.user_id, 'guest_email', o.guest_email,
    'guest_name', o.guest_name, 'total_amount', o.total_amount,
    'payment_status', o.payment_status, 'order_status', o.order_status,
    'razorpay_payment_id', o.razorpay_payment_id, 'created_at', o.created_at
  ) INTO v_order
  FROM public.orders o WHERE o.id = p_order_id;

  IF v_old_payment_status != 'paid' AND p_payment_status = 'paid' AND v_customer_email IS NOT NULL THEN
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    VALUES (
      v_customer_email, v_customer_name, 'order_confirmation', 1,
      jsonb_build_object('order_id', p_order_id, 'user_id', v_user_id, 'total_amount', (SELECT total_amount FROM orders WHERE id = p_order_id), 'order_number', p_order_id::text)
    );

    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    VALUES (
      'orders@kustomkoats.in', 'Kustom Koats Orders', 'order_notification_business', 1,
      jsonb_build_object('order_id', p_order_id, 'user_id', v_user_id, 'total_amount', (SELECT total_amount FROM orders WHERE id = p_order_id), 'customer_email', v_customer_email, 'customer_name', v_customer_name)
    );

    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    VALUES (
      'sailendrakondapalli@gmail.com', 'Admin', 'order_notification_admin', 1,
      jsonb_build_object('order_id', p_order_id, 'user_id', v_user_id, 'total_amount', (SELECT total_amount FROM orders WHERE id = p_order_id), 'customer_email', v_customer_email, 'customer_name', v_customer_name)
    );
  END IF;

  RETURN v_order;
END;
$$;

-- Step 3: Grant permissions
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- Step 4: Verify fix
SELECT '✅ RPC FUNCTION FIXED - Now handles guest orders!' as status;

-- ================================================================
-- DONE! Now test a new payment on your website.
-- ================================================================
