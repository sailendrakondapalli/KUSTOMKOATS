-- ============================================================================
-- COMPLETE EMAIL SETUP - Run this in Supabase SQL Editor
-- ============================================================================
-- Link: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/sql/new
-- ============================================================================

-- Step 1: Enable HTTP Extension
-- ============================================================================
CREATE EXTENSION IF NOT EXISTS http WITH SCHEMA extensions;
GRANT USAGE ON SCHEMA extensions TO postgres, anon, authenticated, service_role;

-- Step 2: Create Trigger Function
-- ============================================================================
CREATE OR REPLACE FUNCTION trigger_send_email()
RETURNS TRIGGER AS $$
DECLARE
  request_id TEXT;
  edge_function_url TEXT;
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.status = 'pending') THEN
    edge_function_url := 'https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email';
    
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
    
    RAISE NOTICE 'Edge Function called for email_id: %, request_id: %', NEW.id, request_id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Create Trigger
-- ============================================================================
DROP TRIGGER IF EXISTS send_email_on_insert ON email_queue;

CREATE TRIGGER send_email_on_insert
  AFTER INSERT ON email_queue
  FOR EACH ROW
  EXECUTE FUNCTION trigger_send_email();

-- Step 4: Set Service Role Key
-- ============================================================================
ALTER DATABASE postgres SET "app.settings.service_role_key" TO 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdvem94bHVldXdueXVqdnZhZmRsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4OTEyMDQzMiwiZXhwIjoyMTA0Njk2NDMyfQ.DCsCeaio94tKXl4MZBGRWYoTlZjMAlwmbHE9We52X6k';

-- Step 5: Verify Setup
-- ============================================================================
SELECT 
  'HTTP Extension' as component,
  CASE WHEN extname IS NOT NULL THEN '✅ Enabled' ELSE '❌ Not Found' END as status
FROM pg_extension
WHERE extname = 'http'

UNION ALL

SELECT 
  'Email Trigger' as component,
  CASE WHEN trigger_name IS NOT NULL THEN '✅ Created' ELSE '❌ Not Found' END as status
FROM information_schema.triggers
WHERE trigger_name = 'send_email_on_insert' AND event_object_table = 'email_queue'

UNION ALL

SELECT 
  'Service Role Key' as component,
  CASE 
    WHEN current_setting('app.settings.service_role_key', true) IS NOT NULL 
    THEN '✅ Configured' 
    ELSE '❌ Not Set' 
  END as status;

-- ============================================================================
-- ✅ SETUP COMPLETE!
-- ============================================================================
-- You should see 3 green checkmarks above:
-- ✅ HTTP Extension: Enabled
-- ✅ Email Trigger: Created  
-- ✅ Service Role Key: Configured
--
-- NEXT: Test the system by running TEST_EDGE_FUNCTION_EMAIL.sql
-- ============================================================================
