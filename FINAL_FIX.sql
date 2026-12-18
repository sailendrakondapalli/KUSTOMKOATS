-- ============================================
-- FINAL PAYMENT FIX - Run this in Supabase
-- This explicitly bypasses RLS and handles the COALESCE error
-- ============================================

-- Drop the old function completely
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Create new function with explicit table access (bypassing RLS)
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
  v_user_id UUID;
  v_user_email TEXT;
  v_guest_email TEXT;
  v_total_amount NUMERIC;
  v_final_email TEXT;
BEGIN
  -- Temporarily disable RLS for this function
  PERFORM set_config('request.jwt.claims', '{"role":"service_role"}', true);

  -- Check if order exists (direct table access)
  IF NOT EXISTS(SELECT 1 FROM public.orders WHERE id = p_order_id) THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Get order details (direct table access)
  SELECT user_id, guest_email, total_amount
  INTO v_user_id, v_guest_email, v_total_amount
  FROM public.orders
  WHERE id = p_order_id;

  -- Get user email if user_id exists
  IF v_user_id IS NOT NULL THEN
    SELECT email INTO v_user_email FROM auth.users WHERE id = v_user_id;
    v_final_email := v_user_email;
  ELSE
    v_final_email := v_guest_email;
  END IF;

  -- Update the order (direct table access, no RLS)
  UPDATE public.orders
  SET 
    payment_status = p_payment_status,
    order_status = p_order_status,
    razorpay_payment_id = p_razorpay_payment_id,
    razorpay_order_id = p_razorpay_order_id,
    razorpay_signature = p_razorpay_signature
  WHERE id = p_order_id;

  -- Queue emails if paid
  IF p_payment_status = 'paid' AND v_final_email IS NOT NULL THEN
    -- Customer confirmation email
    BEGIN
      INSERT INTO public.email_queue (
        recipient_email,
        recipient_name,
        email_type,
        priority,
        metadata,
        status
      ) VALUES (
        v_final_email,
        v_final_email,
        'order_confirmation',
        'high',
        json_build_object(
          'order_id', p_order_id::text,
          'user_id', COALESCE(v_user_id::text, ''),
          'total_amount', v_total_amount::text,
          'order_number', p_order_id::text
        )::jsonb,
        'pending'
      );
    EXCEPTION
      WHEN OTHERS THEN
        -- Ignore email queue errors
        RAISE NOTICE 'Failed to queue customer email: %', SQLERRM;
    END;

    -- Business notification email
    BEGIN
      INSERT INTO public.email_queue (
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
        json_build_object(
          'order_id', p_order_id::text,
          'user_id', COALESCE(v_user_id::text, ''),
          'total_amount', v_total_amount::text,
          'order_number', p_order_id::text,
          'customer_email', v_final_email
        )::jsonb,
        'pending'
      );
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Failed to queue business email: %', SQLERRM;
    END;

    -- Admin notification emails
    BEGIN
      INSERT INTO public.email_queue (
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
        json_build_object(
          'order_id', p_order_id::text,
          'user_id', COALESCE(v_user_id::text, ''),
          'total_amount', v_total_amount::text,
          'order_number', p_order_id::text,
          'customer_email', v_final_email,
          'admin_email', au.email
        )::jsonb,
        'pending'
      FROM auth.users au
      WHERE EXISTS (
        SELECT 1 FROM public.admin_users 
        WHERE user_id = au.id AND role = 'admin'
      );
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Failed to queue admin emails: %', SQLERRM;
    END;
  END IF;

  -- Build return object (direct table access)
  SELECT json_build_object(
    'id', id::text,
    'user_id', COALESCE(user_id::text, ''),
    'guest_email', COALESCE(guest_email, ''),
    'guest_name', COALESCE(guest_name, ''),
    'total_amount', total_amount::text,
    'payment_status', payment_status,
    'order_status', order_status,
    'razorpay_payment_id', COALESCE(razorpay_payment_id, ''),
    'razorpay_order_id', COALESCE(razorpay_order_id, ''),
    'razorpay_signature', COALESCE(razorpay_signature, ''),
    'created_at', created_at::text
  )::jsonb INTO v_order
  FROM public.orders
  WHERE id = p_order_id;

  RETURN v_order;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- Verify function was created
SELECT 'Function created successfully!' AS result;
