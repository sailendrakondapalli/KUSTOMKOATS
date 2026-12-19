-- ============================================================================
-- TEST SUPABASE EDGE FUNCTION EMAIL SENDING
-- ============================================================================
-- This inserts a test email into the queue
-- The database trigger will immediately call the Edge Function
-- You should receive the email within 5 seconds!
-- ============================================================================

-- Insert test email (trigger will fire automatically)
INSERT INTO email_queue (
  recipient_email,
  recipient_name,
  email_type,
  subject,
  html_content,
  status,
  priority
) VALUES (
  'sailendrakondapalli@gmail.com',  -- ⚠️ CHANGE THIS to your email!
  'Test User',
  'test',
  'Test Email from Supabase Edge Function 🚀',
  '<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; padding: 20px; }
    .container { max-width: 600px; margin: 0 auto; background: #f5f5f5; padding: 30px; border-radius: 10px; }
    h1 { color: #CA2A31; }
    .success { background: #4CAF50; color: white; padding: 15px; border-radius: 5px; margin: 20px 0; }
    .info { background: #2196F3; color: white; padding: 15px; border-radius: 5px; margin: 20px 0; }
  </style>
</head>
<body>
  <div class="container">
    <h1>✅ Success!</h1>
    
    <div class="success">
      <strong>Your Supabase Edge Function is working!</strong>
    </div>
    
    <p>This email was sent instantly via Supabase Edge Function.</p>
    
    <div class="info">
      <strong>Performance:</strong><br>
      ⚡ Sent in < 5 seconds<br>
      🚀 No Render dependency<br>
      💰 100% FREE<br>
      ✅ Production ready
    </div>
    
    <h2>What This Means</h2>
    <ul>
      <li>✅ Edge Function is deployed and working</li>
      <li>✅ SMTP credentials are correct</li>
      <li>✅ Database trigger is firing</li>
      <li>✅ Email delivery is instant</li>
    </ul>
    
    <h2>Next Steps</h2>
    <ol>
      <li>Check the email_queue table (status should be "sent")</li>
      <li>View Edge Function logs in Supabase dashboard</li>
      <li>Make a test payment to verify order emails work</li>
      <li>Celebrate - your email system is production ready! 🎉</li>
    </ol>
    
    <p style="margin-top: 30px; color: #666; font-size: 12px;">
      Sent via Supabase Edge Function<br>
      KUSTOM KOATS Email System
    </p>
  </div>
</body>
</html>',
  'pending',  -- Trigger only fires for 'pending' status
  1
);

-- Wait a moment for the trigger to fire
SELECT pg_sleep(2);

-- Check the result
SELECT 
  id,
  recipient_email,
  subject,
  status,
  sent_at,
  last_error,
  created_at,
  CASE 
    WHEN status = 'sent' THEN '✅ SUCCESS - Email sent via Edge Function!'
    WHEN status = 'pending' THEN '⏳ PROCESSING - Check again in a few seconds'
    WHEN status = 'failed' THEN '❌ FAILED - Check last_error column'
    ELSE '⚠️  UNKNOWN STATUS'
  END as result
FROM email_queue
WHERE email_type = 'test'
ORDER BY created_at DESC
LIMIT 1;

-- ============================================================================
-- EXPECTED RESULT:
-- ============================================================================
-- status: 'sent'
-- sent_at: recent timestamp
-- last_error: NULL
-- result: ✅ SUCCESS - Email sent via Edge Function!
--
-- If you see this, check your email inbox - you should have received it!
-- ============================================================================

-- ============================================================================
-- IF IT DIDN'T WORK:
-- ============================================================================
--
-- 1. Check Edge Function Logs:
--    https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions/send-order-email/logs
--
-- 2. Verify SMTP secrets are set:
--    https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/settings/functions
--
-- 3. Check if trigger exists:
--    SELECT * FROM information_schema.triggers WHERE trigger_name = 'send_email_on_insert';
--
-- 4. Verify service role key is set:
--    SELECT current_setting('app.settings.service_role_key', true);
--
-- ============================================================================
