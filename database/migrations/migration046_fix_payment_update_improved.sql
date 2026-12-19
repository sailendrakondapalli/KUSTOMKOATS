-- Migration 046: Fix payment verification RPC with improved error handling and permissions
-- Addresses bug where update_order_payment_status fails with "Failed to update order"
-- Root cause: Missing SECURITY DEFINER, search_path, and explicit error handling
-- Requirements: 2.1, 2.2, 2.3 from payment-verification-rpc-failure bugfix spec

-- Step 1: Drop existing function to ensure clean recreation
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Step 2: Create improved RPC function with SECURITY DEFINER to bypass RLS policies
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
SECURITY DEFINER -- Run with owner's privileges to bypass RLS policies
SET search_path = public -- Ensure function finds orders table in public schema
AS $$
DECLARE
  v_order JSONB;
  v_order_exists BOOLEAN;
  v_old_payment_status TEXT;
BEGIN
  -- Explicit check: Verify order exists before attempting update
  SELECT EXISTS(
    SELECT 1 FROM public.orders WHERE id = p_order_id
  ) INTO v_order_exists;

  -- Raise explicit exception if order not found
  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Get the old payment status for email trigger logic
  SELECT payment_status INTO v_old_payment_status
  FROM public.orders
  WHERE id = p_order_id;

  -- Update the order directly on base table (not views)
  UPDATE public.orders
  SET 
    payment_status = p_payment_status,
    order_status = p_order_status,
    razorpay_payment_id = p_razorpay_payment_id,
    razorpay_order_id = p_razorpay_order_id,
    razorpay_signature = p_razorpay_signature
  WHERE id = p_order_id;

  -- Verify update succeeded (should never fail if EXISTS check passed)
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Failed to update order: % (UPDATE affected 0 rows)', p_order_id;
  END IF;

  -- Build response JSONB from base table
  SELECT jsonb_build_object(
    'id', o.id,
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

  -- If payment status changed to 'paid', trigger email notifications
  IF v_old_payment_status != 'paid' AND p_payment_status = 'paid' THEN
    -- Queue confirmation emails for customer
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    SELECT 
      u.email,
      u.email,
      'order_confirmation',
      1,  -- priority as integer (1=high)
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', o.user_id,
        'total_amount', o.total_amount,
        'order_number', o.id::text
      )
    FROM public.orders o
    JOIN auth.users u ON o.user_id = u.id
    WHERE o.id = p_order_id;

    -- Queue business notification emails
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    SELECT 
      'orders@kustomkoats.in',
      'Kustom Koats Orders',
      'order_notification_business',
      1,  -- priority as integer (1=high)
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', o.user_id,
        'total_amount', o.total_amount,
        'order_number', o.id::text,
        'customer_email', u.email,
        'customer_name', u.email
      )
    FROM public.orders o
    JOIN auth.users u ON o.user_id = u.id
    WHERE o.id = p_order_id;

    -- Queue admin notification emails
    INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
    SELECT 
      au.email,
      au.email,
      'order_notification_admin',
      1,  -- priority as integer (1=high)
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', o.user_id,
        'total_amount', o.total_amount,
        'order_number', o.id::text,
        'customer_email', u.email,
        'customer_name', u.email,
        'admin_email', au.email
      )
    FROM public.orders o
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

-- Step 3: Grant execute permissions to all required roles
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- Step 4: Add function comment describing its purpose
COMMENT ON FUNCTION update_order_payment_status IS 'Updates order payment status and triggers email notifications. Uses SECURITY DEFINER to bypass RLS policies and ensure reliable payment processing. Queries base public.orders table directly to avoid COALESCE type mismatch errors.';
