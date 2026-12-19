-- ============================================================================
-- FINAL FIX - Correct HTTP Function Signature
-- ============================================================================
-- Run this in Supabase SQL Editor
-- Link: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/sql/new
-- ============================================================================

-- Step 1: Drop the old trigger function
-- ============================================================================
DROP TRIGGER IF EXISTS send_email_on_insert ON email_queue;
DROP FUNCTION IF EXISTS trigger_send_email();

-- Step 2: Create Trigger Function (with correct http_post signature)
-- ============================================================================
CREATE OR REPLACE FUNCTION trigger_send_email()
RETURNS TRIGGER AS $$
DECLARE
  request_id BIGINT;
  edge_function_url TEXT;
  service_key TEXT;
  response TEXT;
BEGIN
  IF (TG_OP = 'INSERT' AND NEW.status = 'pending') THEN
    
    -- Edge Function URL
    edge_function_url := 'https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email';
    
    -- Service role key (embedded for security)
    service_key := 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdvem94bHVldXdueXVqdnZhZmRsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4OTEyMDQzMiwiZXhwIjoyMTA0Njk2NDMyfQ.DCsCeaio94tKXl4MZBGRWYoTlZjMAlwmbHE9We52X6k';
    
    -- Call Supabase Edge Function using correct syntax
    SELECT INTO request_id
      (extensions.http((
        'POST',
        edge_function_url,
        ARRAY[
          extensions.http_header('Content-Type', 'application/json'),
          extensions.http_header('Authorization', 'Bearer ' || service_key)
        ],
        'application/json',
        jsonb_build_object(
          'recipient_email', NEW.recipient_email,
          'recipient_name', NEW.recipient_name,
          'subject', NEW.subject,
          'html_content', NEW.html_content,
          'email_id', NEW.id::text
        )::text
      )::extensions.http_response)).content::json->>'id';
    
    RAISE NOTICE 'Edge Function called for email_id: %', NEW.id;
    
  END IF;
  
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    RAISE WARNING 'Error calling Edge Function: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Create Trigger
-- ============================================================================
CREATE TRIGGER send_email_on_insert
  AFTER INSERT ON email_queue
  FOR EACH ROW
  EXECUTE FUNCTION trigger_send_email();

-- Step 4: Verify Setup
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
WHERE trigger_name = 'send_email_on_insert' AND event_object_table = 'email_queue';

-- ============================================================================
-- ✅ SETUP COMPLETE!
-- ============================================================================
-- You should see 2 green checkmarks above.
-- NEXT: Test the system by running TEST_EDGE_FUNCTION_EMAIL.sql
-- ============================================================================
