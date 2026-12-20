-- Migration 047: Direct Email Sending from Supabase using Database Webhooks
-- This migration removes dependency on backend email queue processor
-- Emails are sent directly via Supabase Edge Function when queued

-- ============================================================================
-- STEP 1: Create a function to trigger edge function via pg_net
-- ============================================================================

-- Enable pg_net extension if not already enabled
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Function to call send-order-email edge function
CREATE OR REPLACE FUNCTION trigger_send_email()
RETURNS TRIGGER AS $$
DECLARE
  edge_function_url TEXT;
  supabase_service_key TEXT;
  request_id BIGINT;
BEGIN
  -- Only process pending emails
  IF NEW.status != 'pending' THEN
    RETURN NEW;
  END IF;

  -- Get Edge Function URL (adjust this to your Supabase project URL)
  edge_function_url := current_setting('app.settings.edge_function_url', true);
  IF edge_function_url IS NULL THEN
    edge_function_url := 'https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email';
  END IF;

  -- Get Supabase service role key
  supabase_service_key := current_setting('app.settings.supabase_service_key', true);
  
  -- Make async HTTP request to edge function
  SELECT INTO request_id net.http_post(
    url := edge_function_url,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || supabase_service_key
    ),
    body := jsonb_build_object(
      'email_id', NEW.id,
      'recipient_email', NEW.recipient_email,
      'recipient_name', NEW.recipient_name,
      'subject', NEW.subject,
      'html_content', NEW.html_content
    ),
    timeout_milliseconds := 30000
  );

  -- Update email status to processing
  NEW.status := 'processing';
  NEW.metadata := COALESCE(NEW.metadata, '{}'::jsonb) || jsonb_build_object('request_id', request_id);

  RAISE NOTICE 'Email % queued for sending via edge function (request_id: %)', NEW.id, request_id;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- STEP 2: Create trigger on email_queue table
-- ============================================================================

-- Drop existing trigger if exists
DROP TRIGGER IF EXISTS trigger_email_send ON email_queue;

-- Create trigger that fires AFTER INSERT
CREATE TRIGGER trigger_email_send
  BEFORE INSERT ON email_queue
  FOR EACH ROW
  WHEN (NEW.status = 'pending')
  EXECUTE FUNCTION trigger_send_email();

-- ============================================================================
-- STEP 3: Set configuration parameters
-- ============================================================================

-- You need to set these in your Supabase project settings or here:
-- ALTER DATABASE postgres SET app.settings.edge_function_url = 'https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email';
-- ALTER DATABASE postgres SET app.settings.supabase_service_key = 'your_service_role_key';

-- For now, we'll add a note table to store these settings
CREATE TABLE IF NOT EXISTS email_system_config (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,
  description TEXT,
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert default config
INSERT INTO email_system_config (key, value, description) VALUES
  ('edge_function_url', 'https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email', 'Supabase Edge Function URL for sending emails'),
  ('enabled', 'true', 'Enable/disable direct email sending')
ON CONFLICT (key) DO NOTHING;

-- ============================================================================
-- STEP 4: Update trigger_send_email to use config table
-- ============================================================================

CREATE OR REPLACE FUNCTION trigger_send_email()
RETURNS TRIGGER AS $$
DECLARE
  edge_function_url TEXT;
  system_enabled BOOLEAN;
  request_id BIGINT;
BEGIN
  -- Only process pending emails
  IF NEW.status != 'pending' THEN
    RETURN NEW;
  END IF;

  -- Check if system is enabled
  SELECT value::BOOLEAN INTO system_enabled 
  FROM email_system_config 
  WHERE key = 'enabled';

  IF NOT COALESCE(system_enabled, true) THEN
    RAISE NOTICE 'Email system is disabled. Email % not sent.', NEW.id;
    RETURN NEW;
  END IF;

  -- Get Edge Function URL from config
  SELECT value INTO edge_function_url 
  FROM email_system_config 
  WHERE key = 'edge_function_url';

  IF edge_function_url IS NULL THEN
    RAISE WARNING 'Edge function URL not configured. Email % not sent.', NEW.id;
    RETURN NEW;
  END IF;

  BEGIN
    -- Make async HTTP request to edge function
    -- Note: The edge function will update the email status after sending
    SELECT INTO request_id net.http_post(
      url := edge_function_url,
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'Authorization', 'Bearer ' || current_setting('request.jwt.claims', true)::json->>'sub'
      ),
      body := jsonb_build_object(
        'email_id', NEW.id,
        'recipient_email', NEW.recipient_email,
        'recipient_name', NEW.recipient_name,
        'subject', NEW.subject,
        'html_content', NEW.html_content
      ),
      timeout_milliseconds := 30000
    );

    -- Mark as processing
    NEW.status := 'processing';
    NEW.metadata := COALESCE(NEW.metadata, '{}'::jsonb) || jsonb_build_object(
      'request_id', request_id,
      'triggered_at', NOW()
    );

    RAISE NOTICE 'Email % queued for edge function (request_id: %)', NEW.id, request_id;

  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Failed to trigger edge function for email %: %', NEW.id, SQLERRM;
    -- Keep status as pending so it can be retried
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- STEP 5: Create retry mechanism for failed emails
-- ============================================================================

CREATE OR REPLACE FUNCTION retry_failed_emails()
RETURNS void AS $$
DECLARE
  failed_email RECORD;
  request_id BIGINT;
  edge_function_url TEXT;
BEGIN
  -- Get edge function URL
  SELECT value INTO edge_function_url 
  FROM email_system_config 
  WHERE key = 'edge_function_url';

  -- Retry emails that failed and haven't exceeded max retries
  FOR failed_email IN
    SELECT * FROM email_queue
    WHERE status = 'failed'
      AND COALESCE(retry_count, 0) < COALESCE(max_retries, 3)
      AND (failed_at IS NULL OR failed_at < NOW() - INTERVAL '5 minutes')
    LIMIT 10
  LOOP
    BEGIN
      -- Trigger edge function
      SELECT INTO request_id net.http_post(
        url := edge_function_url,
        headers := jsonb_build_object(
          'Content-Type', 'application/json'
        ),
        body := jsonb_build_object(
          'email_id', failed_email.id,
          'recipient_email', failed_email.recipient_email,
          'recipient_name', failed_email.recipient_name,
          'subject', failed_email.subject,
          'html_content', failed_email.html_content
        ),
        timeout_milliseconds := 30000
      );

      -- Update status
      UPDATE email_queue
      SET 
        status = 'processing',
        retry_count = COALESCE(retry_count, 0) + 1,
        metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object(
          'retry_request_id', request_id,
          'retried_at', NOW()
        )
      WHERE id = failed_email.id;

      RAISE NOTICE 'Retrying email % (attempt %)', failed_email.id, COALESCE(failed_email.retry_count, 0) + 1;

    EXCEPTION WHEN OTHERS THEN
      RAISE WARNING 'Failed to retry email %: %', failed_email.id, SQLERRM;
    END;
  END LOOP;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================================
-- STEP 6: Optional - Create scheduled job to retry failed emails
-- ============================================================================

-- Note: Supabase doesn't have built-in cron jobs in the free tier
-- You can either:
-- 1. Use Supabase Edge Function with Supabase Cron (paid tier)
-- 2. Call this function manually: SELECT retry_failed_emails();
-- 3. Use an external cron service to call a Supabase function

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Check if pg_net extension is enabled
-- SELECT * FROM pg_extension WHERE extname = 'pg_net';

-- Check email system configuration
-- SELECT * FROM email_system_config;

-- Check recent email requests
-- SELECT * FROM net._http_response ORDER BY created_at DESC LIMIT 10;

-- Test the system by inserting a test email
-- INSERT INTO email_queue (
--   recipient_email, recipient_name, subject, html_content, email_type, status
-- ) VALUES (
--   'test@example.com', 'Test User', 'Test Email', '<h1>Test</h1>', 'test', 'pending'
-- );

-- ============================================================================
-- NOTES
-- ============================================================================

-- ✅ Benefits of this approach:
-- 1. No backend server needed
-- 2. Emails sent immediately when queued
-- 3. Automatic retry mechanism
-- 4. All logic in Supabase (database + edge functions)
-- 5. Leverages existing send-order-email edge function

-- ⚠️ Requirements:
-- 1. pg_net extension must be enabled (Supabase Pro tier)
-- 2. SMTP credentials must be set in Edge Function environment
-- 3. Edge function must be deployed and accessible

-- 📌 Environment variables needed in Edge Function:
-- SMTP_HOST=smtp.hostinger.com
-- SMTP_PORT=465
-- SMTP_USER=orders@kustomkoats.in
-- SMTP_PASS=your_password
-- SUPABASE_URL=https://gozoxlueuwnyujvvafdl.supabase.co
-- SUPABASE_SERVICE_ROLE_KEY=your_service_role_key

-- ============================================================================
-- MIGRATION COMPLETE
-- ============================================================================
