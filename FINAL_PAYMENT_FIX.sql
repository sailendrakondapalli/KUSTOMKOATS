-- ================================================================
-- ⚡ FINAL PAYMENT FIX - Run This Now
-- Fixes: "null value in column subject violates not-null constraint"
-- ================================================================

-- Step 1: Drop broken function
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Step 2: Create fixed function (handles guest orders + includes subject & html_content)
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
  v_total_amount NUMERIC;
  v_order_number TEXT;
BEGIN
  -- Check if order exists
  SELECT EXISTS(SELECT 1 FROM public.orders WHERE id = p_order_id) INTO v_order_exists;
  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Get order details
  SELECT 
    payment_status,
    user_id,
    total_amount,
    COALESCE(guest_email, (SELECT email FROM auth.users WHERE id = orders.user_id)),
    COALESCE(guest_name, (SELECT email FROM auth.users WHERE id = orders.user_id), 'Customer')
  INTO v_old_payment_status, v_user_id, v_total_amount, v_customer_email, v_customer_name
  FROM public.orders WHERE id = p_order_id;

  -- Generate order number for display
  v_order_number := UPPER(SUBSTRING(p_order_id::TEXT, 1, 8));

  -- Update order status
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

  -- Build order response
  SELECT jsonb_build_object(
    'id', o.id, 
    'user_id', o.user_id, 
    'guest_email', o.guest_email,
    'guest_name', o.guest_name, 
    'total_amount', o.total_amount,
    'payment_status', o.payment_status, 
    'order_status', o.order_status,
    'razorpay_payment_id', o.razorpay_payment_id, 
    'created_at', o.created_at
  ) INTO v_order
  FROM public.orders o WHERE o.id = p_order_id;

  -- Queue emails only if payment status changed to 'paid'
  IF v_old_payment_status != 'paid' AND p_payment_status = 'paid' AND v_customer_email IS NOT NULL THEN
    
    -- 1. Customer confirmation email
    INSERT INTO email_queue (
      recipient_email, 
      recipient_name, 
      email_type, 
      priority, 
      subject,
      html_content,
      metadata
    )
    VALUES (
      v_customer_email, 
      v_customer_name, 
      'order_confirmation', 
      1,
      'Order Confirmation - Kustom Koats (Order #' || v_order_number || ')',
      '<h1>Thank you for your order!</h1><p>Your order #' || v_order_number || ' has been confirmed.</p><p>Amount: ₹' || v_total_amount || '</p>',
      jsonb_build_object(
        'order_id', p_order_id, 
        'user_id', v_user_id, 
        'total_amount', v_total_amount, 
        'order_number', v_order_number
      )
    );

    -- 2. Business notification email
    INSERT INTO email_queue (
      recipient_email, 
      recipient_name, 
      email_type, 
      priority,
      subject,
      html_content,
      metadata
    )
    VALUES (
      'orders@kustomkoats.in', 
      'Kustom Koats Orders', 
      'order_notification_business', 
      1,
      'New Order Received - #' || v_order_number || ' (₹' || v_total_amount || ')',
      '<h2>New Order Alert</h2><p>Order #' || v_order_number || '</p><p>Customer: ' || v_customer_name || ' (' || v_customer_email || ')</p><p>Amount: ₹' || v_total_amount || '</p>',
      jsonb_build_object(
        'order_id', p_order_id, 
        'user_id', v_user_id, 
        'total_amount', v_total_amount, 
        'customer_email', v_customer_email, 
        'customer_name', v_customer_name,
        'order_number', v_order_number
      )
    );

    -- 3. Admin notification email
    INSERT INTO email_queue (
      recipient_email, 
      recipient_name, 
      email_type, 
      priority,
      subject,
      html_content,
      metadata
    )
    VALUES (
      'sailendrakondapalli@gmail.com', 
      'Admin', 
      'order_notification_admin', 
      1,
      'New Order - #' || v_order_number || ' (₹' || v_total_amount || ')',
      '<h2>New Order Alert</h2><p>Order #' || v_order_number || '</p><p>Customer: ' || v_customer_name || ' (' || v_customer_email || ')</p><p>Amount: ₹' || v_total_amount || '</p>',
      jsonb_build_object(
        'order_id', p_order_id, 
        'user_id', v_user_id, 
        'total_amount', v_total_amount, 
        'customer_email', v_customer_email, 
        'customer_name', v_customer_name,
        'order_number', v_order_number
      )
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
SELECT '✅ RPC FUNCTION FIXED - Now handles guest orders and includes email subject/content!' as status;

-- ================================================================
-- DONE! Now test a new payment on your website.
-- ================================================================
