-- Enable automatic email sending for ALL pending emails (INSERT and UPDATE)
-- This ensures emails are sent automatically after payment

-- Step 1: Check if the INSERT trigger exists
SELECT 
    tgname as trigger_name,
    tgtype as trigger_type,
    tgenabled as enabled
FROM pg_trigger
WHERE tgname = 'trigger_email_send';

-- Step 2: Recreate the trigger function (if needed)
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

  -- Get Edge Function URL
  edge_function_url := 'https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email';

  -- Get Supabase service role key
  supabase_service_key := current_setting('app.settings.supabase_service_key', true);
  
  -- Make async HTTP request to edge function
  BEGIN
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

    RAISE NOTICE 'Email % queued for sending (request_id: %)', NEW.id, request_id;
  EXCEPTION WHEN OTHERS THEN
    RAISE WARNING 'Failed to send email %: %', NEW.id, SQLERRM;
    -- Keep status as pending so it can be retried
  END;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Drop existing triggers (if any)
DROP TRIGGER IF EXISTS trigger_email_send ON email_queue;
DROP TRIGGER IF EXISTS trigger_email_send_on_update ON email_queue;

-- Step 4: Create INSERT trigger (for new emails)
CREATE TRIGGER trigger_email_send
  BEFORE INSERT ON email_queue
  FOR EACH ROW
  WHEN (NEW.status = 'pending')
  EXECUTE FUNCTION trigger_send_email();

-- Step 5: Create UPDATE trigger (for emails that become pending)
CREATE TRIGGER trigger_email_send_on_update
  BEFORE UPDATE ON email_queue
  FOR EACH ROW
  WHEN (OLD.status != 'pending' AND NEW.status = 'pending')
  EXECUTE FUNCTION trigger_send_email();

-- Step 6: Verify triggers are created
SELECT 
    tgname as trigger_name,
    tgtype as trigger_type,
    CASE tgenabled
        WHEN 'O' THEN 'enabled'
        WHEN 'D' THEN 'disabled'
        ELSE 'other'
    END as status
FROM pg_trigger
WHERE tgrelid = 'email_queue'::regclass
AND tgname LIKE 'trigger_email%'
ORDER BY tgname;
