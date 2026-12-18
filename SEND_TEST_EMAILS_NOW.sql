-- ========================================================================
-- SEND TEST EMAILS NOW
-- This manually queues 3 test emails to verify your email system works
-- Run this in Supabase SQL Editor
-- ========================================================================

DO $$
BEGIN
  -- Test Email 1: To customer (your test email)
  INSERT INTO email_queue (
    recipient_email,
    email_type,
    subject,
    html_content,
    status,
    metadata
  ) VALUES (
    'sailendrakondapalli@gmail.com',  -- Change this to your test email
    'order_confirmation',
    '🧪 TEST: Order Confirmed #TEST123 — KUSTOM KOATS',
    '<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; padding: 20px;">
<h2 style="color: #4CAF50;">🧪 TEST EMAIL - Thank you for your order!</h2>
<p>Dear Test Customer,</p>
<p>This is a <strong>TEST EMAIL</strong> to verify your email system is working.</p>
<div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
  <p style="margin: 5px 0;"><strong>Order Number:</strong> TEST123</p>
  <p style="margin: 5px 0;"><strong>Total Amount:</strong> ₹999</p>
</div>
<p>If you received this email, your customer confirmation emails are working! ✅</p>
<hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
<p style="font-size: 12px; color: #666;">
  This is a test email. Contact us at orders@kustomkoats.in
</p>
</body></html>',
    'pending',
    jsonb_build_object(
      'order_id', 'test-123',
      'test_email', true,
      'recipient_type', 'customer'
    )
  );

  RAISE NOTICE '✅ Test email 1 queued: Customer confirmation → sailendrakondapalli@gmail.com';

  -- Test Email 2: To business email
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
    '🧪 TEST: New Order #TEST123 — ₹999',
    '<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; padding: 20px;">
<h2 style="color: #2196F3;">🧪 TEST EMAIL - New Order Received</h2>
<div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
  <p style="margin: 5px 0;"><strong>Order Number:</strong> #TEST123</p>
  <p style="margin: 5px 0;"><strong>Customer:</strong> Test Customer</p>
  <p style="margin: 5px 0;"><strong>Email:</strong> test@example.com</p>
  <p style="margin: 5px 0;"><strong>Total:</strong> ₹999</p>
</div>
<p>If you received this email, your business notification emails are working! ✅</p>
<p>This is a test email to verify the system.</p>
</body></html>',
    'pending',
    jsonb_build_object(
      'order_id', 'test-123',
      'test_email', true,
      'recipient_type', 'business'
    )
  );

  RAISE NOTICE '✅ Test email 2 queued: Business notification → orders@kustomkoats.in';

  -- Test Email 3: To admin email
  INSERT INTO email_queue (
    recipient_email,
    email_type,
    subject,
    html_content,
    status,
    metadata
  ) VALUES (
    'sailendrakondapalli@gmail.com',
    'new_order_admin',
    '🧪 TEST: New Order #TEST123 — ₹999',
    '<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; padding: 20px;">
<h2 style="color: #FF9800;">🧪 TEST EMAIL - New Order Alert</h2>
<div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
  <p style="margin: 5px 0;"><strong>Order Number:</strong> #TEST123</p>
  <p style="margin: 5px 0;"><strong>Customer:</strong> Test Customer (test@example.com)</p>
  <p style="margin: 5px 0;"><strong>Total:</strong> ₹999</p>
</div>
<p>If you received this email, your admin notification emails are working! ✅</p>
<p>This is a test email to verify the system.</p>
</body></html>',
    'pending',
    jsonb_build_object(
      'order_id', 'test-123',
      'test_email', true,
      'recipient_type', 'admin'
    )
  );

  RAISE NOTICE '✅ Test email 3 queued: Admin notification → sailendrakondapalli@gmail.com';

  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════════';
  RAISE NOTICE '🎉 3 TEST EMAILS QUEUED SUCCESSFULLY!';
  RAISE NOTICE '════════════════════════════════════════════════════════════';
  RAISE NOTICE '';
  RAISE NOTICE '📧 Emails queued to:';
  RAISE NOTICE '   1. sailendrakondapalli@gmail.com (customer confirmation)';
  RAISE NOTICE '   2. orders@kustomkoats.in (business notification)';
  RAISE NOTICE '   3. sailendrakondapalli@gmail.com (admin notification)';
  RAISE NOTICE '';
  RAISE NOTICE '⏱️  WAIT 60 SECONDS for backend email processor to send them';
  RAISE NOTICE '';
  RAISE NOTICE '📬 THEN CHECK YOUR EMAIL INBOXES:';
  RAISE NOTICE '   • sailendrakondapalli@gmail.com (should receive 2 emails)';
  RAISE NOTICE '   • orders@kustomkoats.in (should receive 1 email)';
  RAISE NOTICE '   • Also check SPAM/JUNK folders!';
  RAISE NOTICE '';
  RAISE NOTICE '✅ If you receive emails → System is working perfectly!';
  RAISE NOTICE '❌ If no emails after 2 minutes → Backend not running or SMTP issue';
  RAISE NOTICE '';
  RAISE NOTICE '════════════════════════════════════════════════════════════';

END $$;

-- Show the queued test emails
SELECT 
  '📧 Test emails in queue:' as info,
  id,
  recipient_email,
  email_type,
  status,
  created_at
FROM email_queue
WHERE metadata->>'test_email' = 'true'
ORDER BY created_at DESC
LIMIT 10;

-- Instructions for checking status
SELECT '
════════════════════════════════════════════════════════════
📋 HOW TO CHECK IF EMAILS WERE SENT
════════════════════════════════════════════════════════════

After 60 seconds, run this query to check status:

    SELECT 
      recipient_email,
      email_type,
      status,
      sent_at,
      error_message
    FROM email_queue
    WHERE metadata->>''test_email'' = ''true''
    ORDER BY created_at DESC;

STATUS MEANINGS:
• pending → Waiting to be sent (backend will process in 60 sec)
• processing → Currently being sent
• sent → ✅ Successfully sent! Check your email inbox!
• failed → ❌ Error occurred (check error_message)

════════════════════════════════════════════════════════════
' AS instructions;
