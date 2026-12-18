-- ========================================================================
-- TEST EMAIL SYSTEM WITH MOST RECENT PAID ORDER
-- This will manually trigger emails for the most recent paid order
-- Run this in Supabase SQL Editor
-- ========================================================================

-- Get the most recent paid order
DO $$
DECLARE
  latest_order_id UUID;
  customer_email TEXT;
  customer_name TEXT;
  order_number TEXT;
  order_total NUMERIC;
BEGIN
  -- Get most recent paid order
  SELECT 
    o.id,
    COALESCE(o.guest_email, u.email) as email,
    COALESCE(o.guest_name, u.email) as name,
    COALESCE(o.display_order_id::TEXT, o.id::TEXT) as order_num,
    o.total_amount
  INTO 
    latest_order_id,
    customer_email,
    customer_name,
    order_number,
    order_total
  FROM orders o
  LEFT JOIN auth.users u ON u.id = o.user_id
  WHERE o.payment_status = 'paid'
  ORDER BY o.created_at DESC
  LIMIT 1;

  -- Check if we found an order
  IF latest_order_id IS NULL THEN
    RAISE NOTICE '⚠️  No paid orders found. Please place a test order first.';
    RETURN;
  END IF;

  RAISE NOTICE '📧 Testing emails for order: %', order_number;
  RAISE NOTICE '   Customer: % (%)', customer_name, customer_email;
  RAISE NOTICE '   Total: ₹%', order_total;

  -- 1. Customer confirmation email
  INSERT INTO email_queue (
    recipient_email,
    email_type,
    subject,
    html_content,
    status,
    metadata
  ) VALUES (
    customer_email,
    'order_confirmation',
    'Order Confirmed #' || order_number || ' — KUSTOM KOATS',
    format($template$
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #4CAF50;">Thank you for your order!</h2>
    <p>Dear %s,</p>
    <p>Your order <strong>#%s</strong> has been confirmed and is being processed.</p>
    <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <p style="margin: 5px 0;"><strong>Order Number:</strong> %s</p>
      <p style="margin: 5px 0;"><strong>Total Amount:</strong> ₹%s</p>
    </div>
    <p>Thank you for shopping with KUSTOM KOATS!</p>
    <hr style="border: none; border-top: 1px solid #ddd; margin: 20px 0;">
    <p style="font-size: 12px; color: #666;">
      If you have any questions, please contact us at orders@kustomkoats.in
    </p>
  </div>
</body>
</html>
$template$,
      customer_name,
      order_number,
      order_number,
      order_total
    ),
    'pending',
    jsonb_build_object(
      'order_id', latest_order_id::TEXT,
      'order_number', order_number,
      'total_amount', order_total::TEXT,
      'test_trigger', true
    )
  );

  RAISE NOTICE '✅ Customer email queued: %', customer_email;

  -- 2. Business notification email
  INSERT INTO email_queue (
    recipient_email,
    email_type,
    subject,
    html_content,
    status,
    metadata
  ) VALUES (
    'orders@kustomkoats.in',
    'order_notification_business',
    'New Order #' || order_number || ' — ₹' || order_total,
    format($template$
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #2196F3;">New Order Received</h2>
    <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <p style="margin: 5px 0;"><strong>Order Number:</strong> #%s</p>
      <p style="margin: 5px 0;"><strong>Customer:</strong> %s</p>
      <p style="margin: 5px 0;"><strong>Email:</strong> %s</p>
      <p style="margin: 5px 0;"><strong>Total:</strong> ₹%s</p>
    </div>
    <p>Please process this order in the admin dashboard.</p>
  </div>
</body>
</html>
$template$,
      order_number,
      customer_name,
      customer_email,
      order_total
    ),
    'pending',
    jsonb_build_object(
      'order_id', latest_order_id::TEXT,
      'order_number', order_number,
      'customer_email', customer_email,
      'test_trigger', true
    )
  );

  RAISE NOTICE '✅ Business email queued: orders@kustomkoats.in';

  -- 3. Admin notification emails
  INSERT INTO email_queue (
    recipient_email,
    email_type,
    subject,
    html_content,
    status,
    metadata
  )
  SELECT
    au.email,
    'new_order_admin',
    'New Order #' || order_number || ' — ₹' || order_total,
    format($template$
<!DOCTYPE html>
<html>
<body style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
  <div style="max-width: 600px; margin: 0 auto; padding: 20px;">
    <h2 style="color: #FF9800;">New Order Alert</h2>
    <div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
      <p style="margin: 5px 0;"><strong>Order Number:</strong> #%s</p>
      <p style="margin: 5px 0;"><strong>Customer:</strong> %s (%s)</p>
      <p style="margin: 5px 0;"><strong>Total:</strong> ₹%s</p>
    </div>
    <p>View order details in the admin dashboard.</p>
  </div>
</body>
</html>
$template$,
      order_number,
      customer_name,
      customer_email,
      order_total
    ),
    'pending',
    jsonb_build_object(
      'order_id', latest_order_id::TEXT,
      'order_number', order_number,
      'customer_email', customer_email,
      'admin_email', au.email,
      'test_trigger', true
    )
  FROM auth.users au
  WHERE EXISTS (
    SELECT 1 FROM admin_users WHERE user_id = au.id AND role = 'admin'
  );

  RAISE NOTICE '✅ Admin emails queued for all admins';
  RAISE NOTICE '';
  RAISE NOTICE '🎉 Test emails queued successfully!';
  RAISE NOTICE '⏱️  Wait 60 seconds for backend email processor to send them';
  RAISE NOTICE '📬 Then check your email inboxes (including spam folder)';
  
END $$;

-- Show queued emails
SELECT 
  '📧 Queued emails:' as info,
  recipient_email,
  email_type,
  status,
  created_at
FROM email_queue
WHERE metadata->>'test_trigger' = 'true'
ORDER BY created_at DESC;
