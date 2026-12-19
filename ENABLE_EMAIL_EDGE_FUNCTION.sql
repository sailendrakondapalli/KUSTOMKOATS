-- ============================================================================
-- SUPABASE EDGE FUNCTION EMAIL SETUP
-- ============================================================================
-- This SQL enables instant email sending via Supabase Edge Functions
-- Run this AFTER deploying the Edge Function to Supabase
-- ============================================================================

-- Step 1: Enable HTTP Extension (for calling Edge Functions from database)
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions;

-- Grant usage to all roles
GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role;

COMMENT ON EXTENSION http IS 'Allows database to make HTTP requests to Edge Functions';


-- Step 2: Create Trigger Function to Call Edge Function
-- ============================================================================

CREATE OR REPLACE FUNCTION trigger_send_email()
RETURNS TRIGGER AS $$
DECLARE
  request_id TEXT;
  edge_function_url TEXT;
BEGIN
  -- Only trigger for newly inserted emails with status 'pending'
  IF (TG_OP = 'INSERT' AND NEW.status = 'pending') THEN
    
    -- Construct Edge Function URL
    edge_function_url := 'https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email';
    
    -- Call Supabase Edge Function asynchronously
    -- This sends the email immediately without blocking the transaction
    SELECT
      extensions.http_post(
        url := edge_function_url,
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || current_setting('app.settings.service_role_key', true)
        ),
        body := jsonb_build_object(
          'recipient_email', NEW.recipient_email,
          'recipient_name', NEW.recipient_name,
          'subject', NEW.subject,
          'html_content', NEW.html_content,
          'email_id', NEW.id::text
        )
      ) INTO request_id;
    
    -- Log the request (optional, for debugging)
    RAISE NOTICE 'Edge Function called for email_id: %, request_id: %', NEW.id, request_id;
    
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

COMMENT ON FUNCTION trigger_send_email() IS 'Automatically calls Edge Function to send email when queued';


-- Step 3: Create Trigger on email_queue Table
-- ============================================================================

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS send_email_on_insert ON email_queue;

-- Create new trigger
CREATE TRIGGER send_email_on_insert
  AFTER INSERT ON email_queue
  FOR EACH ROW
  EXECUTE FUNCTION trigger_send_email();

COMMENT ON TRIGGER send_email_on_insert ON email_queue IS 'Fires Edge Function to send email instantly';


-- Step 4: Store Service Role Key Securely
-- ============================================================================
-- IMPORTANT: Replace 'YOUR-SERVICE-ROLE-KEY-HERE' with your actual service role key
-- Get it from: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/settings/api

-- DO $$
-- BEGIN
--   EXECUTE 'ALTER DATABASE postgres SET "app.settings.service_role_key" TO ''YOUR-SERVICE-ROLE-KEY-HERE''';
-- END $$;

-- UNCOMMENT THE ABOVE AND ADD YOUR SERVICE ROLE KEY
-- After running, delete this SQL file or remove the key for security

RAISE NOTICE '⚠️  IMPORTANT: You must set the service role key!';
RAISE NOTICE 'Run this command with your actual key:';
RAISE NOTICE 'ALTER DATABASE postgres SET "app.settings.service_role_key" TO ''your-actual-key-here'';';


-- Step 5: Verify Setup
-- ============================================================================

-- Check if HTTP extension is enabled
SELECT 
  'HTTP Extension' as component,
  CASE WHEN extname IS NOT NULL THEN '✅ Enabled' ELSE '❌ Not Found' END as status
FROM pg_extension
WHERE extname = 'http';

-- Check if trigger exists
SELECT 
  'Email Trigger' as component,
  CASE WHEN trigger_name IS NOT NULL THEN '✅ Created' ELSE '❌ Not Found' END as status
FROM information_schema.triggers
WHERE trigger_name = 'send_email_on_insert' AND event_object_table = 'email_queue';

-- Check if service role key is set (will show NULL if not set)
SELECT 
  'Service Role Key' as component,
  CASE 
    WHEN current_setting('app.settings.service_role_key', true) IS NOT NULL 
    THEN '✅ Configured' 
    ELSE '❌ Not Set - You must set this manually!' 
  END as status;


-- ============================================================================
-- SETUP COMPLETE
-- ============================================================================
-- 
-- ✅ Next Steps:
-- 1. Set the service role key (see Step 4 above)
-- 2. Test by running: TEST_EDGE_FUNCTION_EMAIL.sql
-- 3. Check email arrives in your inbox within 5 seconds
-- 4. Verify status updates to 'sent' in email_queue table
--
-- 📊 Monitor:
-- - Edge Function Logs: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions/send-order-email/logs
-- - Email Queue: SELECT * FROM email_queue ORDER BY created_at DESC LIMIT 10;
--
-- ============================================================================
