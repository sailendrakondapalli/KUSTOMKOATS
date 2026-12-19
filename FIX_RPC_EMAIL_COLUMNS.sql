-- ========================================================================
-- FIX RPC FUNCTION - Add required subject and html_content for email_queue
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
  v_customer_email TEXT;
  v_customer_name TEXT;
  v_order_number TEXT;
BEGIN
  -- Check if order exists
  SELECT EXISTS(
    SELECT 1 FROM public.orders WHERE id = p_order_id
  ) INTO v_order_exists;

  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Get old payment status and customer info
  SELECT payment_status, 
         COALESCE(guest_email, (SELECT email FROM auth.users WHERE id = orders.user_id)),
         COALESCE(guest_name, (SELECT email FROM auth.users WHERE id = orders.user_id), 'Customer'),
         COALESCE(display_order_id, id::TEXT)
  INTO v_old_payment_status, v_customer_email, v_customer_name, v_order_number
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
    IF v_customer_email IS NOT NULL THEN
      INSERT INTO email_queue (
        recipient_email, 
        recipient_name, 
        email_type, 
        subject,
        html_content,
        status,
        priority, 
        metadata
      )
      SELECT 
        v_customer_email,
        v_customer_name,
        'order_confirmation',
        'Order Confirmed #' || v_order_number || ' — KUSTOM KOATS',
        format($template$
<!DOCTYPE html>
<html><body>
<h2>Thank you for your order!</h2>
<p>Dear %s,</p>
<p>Your order #%s has been confirmed.</p>
<p><strong>Total Amount:</strong> ₹%s</p>
<p>Thank you for shopping with KUSTOM KOATS!</p>
</body></html>
$template$,
          v_customer_name,
          v_order_number,
          o.total_amount::TEXT
        ),
        'pending',
        1,
        jsonb_build_object(
          'order_id', p_order_id::TEXT,
          'user_id', o.user_id::TEXT,
          'total_amount', o.total_amount,
          'order_number', v_order_number
        )
      FROM public.orders o
      WHERE o.id = p_order_id;
    END IF;

    -- Business notification
    INSERT INTO email_queue (
      recipient_email, 
      recipient_name, 
      email_type, 
      subject,
      html_content,
      status,
      priority, 
      metadata
    )
    SELECT 
      'orders@kustomkoats.in',
      'Kustom Koats Orders',
      'order_notification_business',
      'New Order #' || v_order_number || ' — ₹' || o.total_amount,
      format($template$
<!DOCTYPE html>
<html><body>
<h2>New Order Received</h2>
<p>Order #%s</p>
<p>Customer: %s (%s)</p>
<p><strong>Total:</strong> ₹%s</p>
</body></html>
$template$,
        v_order_number,
        v_customer_name,
        COALESCE(v_customer_email, 'No email'),
        o.total_amount::TEXT
      ),
      'pending',
      1,
      jsonb_build_object(
        'order_id', p_order_id::TEXT,
        'user_id', o.user_id::TEXT,
        'total_amount', o.total_amount,
        'order_number', v_order_number,
        'customer_email', v_customer_email,
        'customer_name', v_customer_name
      )
    FROM public.orders o
    WHERE o.id = p_order_id;

    -- Admin notifications
    INSERT INTO email_queue (
      recipient_email, 
      recipient_name, 
      email_type, 
      subject,
      html_content,
      status,
      priority, 
      metadata
    )
    SELECT 
      au.email,
      'Admin',
      'order_notification_admin',
      'New Order #' || v_order_number || ' — ₹' || o.total_amount,
      format($template$
<!DOCTYPE html>
<html><body>
<h2>New Order Received</h2>
<p>Order #%s</p>
<p>Customer: %s (%s)</p>
<p><strong>Total:</strong> ₹%s</p>
</body></html>
$template$,
        v_order_number,
        v_customer_name,
        COALESCE(v_customer_email, 'No email'),
        o.total_amount::TEXT
      ),
      'pending',
      1,
      jsonb_build_object(
        'order_id', p_order_id::TEXT,
        'user_id', o.user_id::TEXT,
        'total_amount', o.total_amount,
        'order_number', v_order_number,
        'customer_email', v_customer_email,
        'customer_name', v_customer_name,
        'admin_email', au.email
      )
    FROM public.orders o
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

COMMENT ON FUNCTION update_order_payment_status IS 'Updates order payment status and triggers email notifications with proper subject and html_content. Uses SECURITY DEFINER to bypass RLS policies.';

SELECT 'RPC function fixed! Email inserts now include subject and html_content.' AS status;
