-- SETUP AUTOMATIC EMAIL PROCESSING WITH PG_CRON
-- Run this in Supabase SQL Editor

-- Enable pg_cron extension
CREATE EXTENSION IF NOT EXISTS pg_cron;

-- Create a function to process pending emails
CREATE OR REPLACE FUNCTION process_pending_emails()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  pending_email RECORD;
  email_sent BOOLEAN;
BEGIN
  -- Get pending emails that are ready to send (scheduled_at <= NOW)
  FOR pending_email IN 
    SELECT *
    FROM email_queue
    WHERE status = 'pending'
      AND scheduled_at <= NOW()
      AND retry_count < max_retries
    ORDER BY priority DESC, created_at ASC
    LIMIT 10  -- Process 10 emails per run
  LOOP
    BEGIN
      -- Mark as processing
      UPDATE email_queue
      SET 
        status = 'processing',
        processing_started_at = NOW()
      WHERE id = pending_email.id;

      -- TODO: Call your email sending service here
      -- For now, we'll use pg_net to call an edge function
      -- You need to replace this with actual email sending logic
      
      PERFORM net.http_post(
        url := 'https://YOUR_PROJECT_REF.supabase.co/functions/v1/send-email',
        headers := '{"Content-Type": "application/json", "Authorization": "Bearer YOUR_SERVICE_ROLE_KEY"}'::jsonb,
        body := json_build_object(
          'email_id', pending_email.id,
          'recipient_email', pending_email.recipient_email,
          'subject', pending_email.subject,
          'html_content', pending_email.html_content
        )::jsonb
      );

      -- Mark as sent (you should update this based on actual response)
      UPDATE email_queue
      SET 
        status = 'sent',
        sent_at = NOW()
      WHERE id = pending_email.id;

    EXCEPTION WHEN OTHERS THEN
      -- Mark as failed and log error
      UPDATE email_queue
      SET 
        status = 'pending',  -- Back to pending for retry
        retry_count = retry_count + 1,
        last_error = SQLERRM,
        failed_at = NOW(),
        scheduled_at = NOW() + (retry_count + 1) * INTERVAL '5 minutes',  -- Exponential backoff
        processing_started_at = NULL
      WHERE id = pending_email.id;
    END;
  END LOOP;
END;
$$;

-- Schedule the function to run every minute
SELECT cron.schedule(
  'process-email-queue',           -- Job name
  '* * * * *',                      -- Every minute
  $$SELECT process_pending_emails()$$
);

-- Check if cron job was created
SELECT * FROM cron.job;
