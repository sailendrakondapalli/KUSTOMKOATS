-- ============================================
-- COMPLETE PAYMENT VERIFICATION FIX
-- Run this in Supabase SQL Editor
-- ============================================

-- Drop existing function (clean slate)
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Create the RPC function with proper error handling and email queueing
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
  -- Log start of function
  RAISE NOTICE 'update_order_payment_status called for order: %', p_order_id;

  -- Check if order exists
  SELECT EXISTS(
    SELECT 1 FROM orders WHERE id = p_order_id
  ) INTO v_order_exists;

  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Get order details before update
  SELECT user_id, total_amount
  INTO v_user_id, v_total_amount
  FROM orders
  WHERE id = p_order_id;

  -- Get user email if user_id exists
  IF v_user_id IS NOT NULL THEN
    SELECT email INTO v_user_email
    FROM auth.users
    WHERE id = v_user_id;
  ELSE
    -- For guest orders, get email from guest_email field
    SELECT guest_email INTO v_user_email
    FROM orders
    WHERE id = p_order_id;
  END IF;

  -- Update the order
  UPDATE orders
  SET 
    payment_status = p_payment_status,
    order_status = p_order_status,
    razorpay_payment_id = p_razorpay_payment_id,
    razorpay_order_id = p_razorpay_order_id,
    razorpay_signature = p_razorpay_signature
  WHERE id = p_order_id;

  RAISE NOTICE 'Order updated successfully: %', p_order_id;

  -- Queue email notifications if payment is now paid
  IF p_payment_status = 'paid' THEN
    RAISE NOTICE 'Queueing email notifications for paid order: %', p_order_id;

    -- Queue customer confirmation email
    IF v_user_email IS NOT NULL THEN
      INSERT INTO email_queue (
        recipient_email,
        recipient_name,
        email_type,
        priority,
        metadata,
        status
      ) VALUES (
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
      RAISE NOTICE 'Customer email queued for: %', v_user_email;
    END IF;

    -- Queue business notification email
    INSERT INTO email_queue (
      recipient_email,
      recipient_name,
      email_type,
      priority,
      metadata,
      status
    ) VALUES (
      'orders@kustomkoats.in',
      'Kustom Koats Orders',
      'order_notification_business',
      'high',
      jsonb_build_object(
        'order_id', p_order_id,
        'user_id', v_user_id,
        'total_amount', v_total_amount,
        'order_number', p_order_id::text,
        'customer_email', v_user_email,
        'customer_name', COALESCE(v_user_email, 'Guest')
      ),
      'pending'
    );
    RAISE NOTICE 'Business email queued';

    -- Queue admin notification emails (to all admins)
    INSERT INTO email_queue (
      recipient_email,
      recipient_name,
      email_type,
      priority,
      metadata,
      status
    )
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
        'customer_name', COALESCE(v_user_email, 'Guest'),
        'admin_email', au.email
      ),
      'pending'
    FROM auth.users au
    WHERE au.id IN (
      SELECT user_id FROM admin_users WHERE role = 'admin'
    );
    RAISE NOTICE 'Admin emails queued';
  END IF;

  -- Build and return response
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

  RAISE NOTICE 'Function completed successfully for order: %', p_order_id;

  RETURN v_order;

EXCEPTION
  WHEN OTHERS THEN
    -- Log the error
    RAISE NOTICE 'Error in update_order_payment_status: %', SQLERRM;
    -- Re-raise the exception so the caller knows it failed
    RAISE;
END;
$$;

-- Grant execute permissions to all roles
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- Add documentation comment
COMMENT ON FUNCTION update_order_payment_status IS 
'Updates order payment status and queues email notifications. 
Bypasses RLS and handles both user and guest orders.
Returns the updated order as JSONB.';

-- ============================================
-- VERIFICATION
-- ============================================

-- Check if function exists
SELECT 
  routine_name,
  routine_type,
  security_type,
  routine_definition
FROM information_schema.routines
WHERE routine_name = 'update_order_payment_status'
  AND routine_schema = 'public';

-- Check if email_queue table exists
SELECT EXISTS (
  SELECT FROM information_schema.tables 
  WHERE table_schema = 'public' 
  AND table_name = 'email_queue'
) AS email_queue_exists;

-- ============================================
-- SUCCESS!
-- ============================================
-- ✅ Function created with proper error handling
-- ✅ Email queueing included
-- ✅ Works for both user and guest orders
-- ✅ Bypasses RLS with SECURITY DEFINER
-- ✅ Detailed logging with RAISE NOTICE
--
-- Now test with a real payment!
-- Check backend logs for NOTICE messages to debug any issues.
-- ============================================
