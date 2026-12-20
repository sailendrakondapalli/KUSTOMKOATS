-- SQL to process all pending emails by calling the Edge Function
-- This fixes the issue where UPDATE doesn't trigger the email send

-- Step 1: Create a function to process pending emails
CREATE OR REPLACE FUNCTION process_pending_emails()
RETURNS TABLE (
  out_email_id UUID,
  out_recipient_email TEXT,
  out_status TEXT,
  out_result TEXT
) AS $$
DECLARE
  email_record RECORD;
  edge_function_url TEXT;
  supabase_service_key TEXT;
  request_id BIGINT;
BEGIN
  -- Get Edge Function URL
  edge_function_url := 'https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email';
  
  -- Get Supabase service role key from config
  supabase_service_key := current_setting('app.settings.supabase_service_key', true);
  
  -- Process each pending email
  FOR email_record IN 
    SELECT 
      eq.id,
      eq.recipient_email,
      eq.recipient_name,
      eq.subject,
      eq.html_content
    FROM email_queue eq
    WHERE eq.status = 'pending'
    ORDER BY eq.created_at ASC
  LOOP
    BEGIN
      -- Make async HTTP request to edge function
      SELECT INTO request_id net.http_post(
        url := edge_function_url,
        headers := jsonb_build_object(
          'Content-Type', 'application/json',
          'Authorization', 'Bearer ' || supabase_service_key
        ),
        body := jsonb_build_object(
          'email_id', email_record.id,
          'recipient_email', email_record.recipient_email,
          'recipient_name', email_record.recipient_name,
          'subject', email_record.subject,
          'html_content', email_record.html_content
        ),
        timeout_milliseconds := 30000
      );
      
      -- Update status to processing
      UPDATE email_queue
      SET 
        status = 'processing',
        metadata = COALESCE(metadata, '{}'::jsonb) || jsonb_build_object('request_id', request_id)
      WHERE id = email_record.id;
      
      -- Return success
      out_email_id := email_record.id;
      out_recipient_email := email_record.recipient_email;
      out_status := 'processing';
      out_result := 'Queued with request_id: ' || request_id;
      RETURN NEXT;
      
    EXCEPTION WHEN OTHERS THEN
      -- Return error
      out_email_id := email_record.id;
      out_recipient_email := email_record.recipient_email;
      out_status := 'error';
      out_result := 'Failed: ' || SQLERRM;
      RETURN NEXT;
    END;
  END LOOP;
  
  RETURN;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 2: Run the function to process all pending emails
SELECT * FROM process_pending_emails();

-- Step 3: Check the results
SELECT 
    id,
    recipient_email,
    email_type,
    status,
    sent_at,
    last_error,
    metadata
FROM email_queue
WHERE status IN ('processing', 'sent', 'pending')
ORDER BY created_at DESC
LIMIT 15;
