-- RETRY FAILED OR STUCK EMAILS (CORRECTED FOR ACTUAL SCHEMA)
-- Run this in Supabase SQL Editor

-- Step 1: Reset failed emails to pending so they can be retried
UPDATE email_queue
SET 
  status = 'pending',
  retry_count = 0,
  scheduled_at = NOW(),
  last_error = NULL,
  failed_at = NULL,
  processing_started_at = NULL
WHERE status = 'failed'
  AND created_at > NOW() - INTERVAL '7 days'
  AND retry_count < max_retries;

-- Step 2: Reset stuck pending emails (created more than 30 minutes ago)
UPDATE email_queue
SET 
  scheduled_at = NOW(),
  processing_started_at = NULL
WHERE status = 'pending'
  AND created_at < NOW() - INTERVAL '30 minutes'
  AND scheduled_at < NOW();

-- Step 3: Reset stuck "processing" emails (processing for more than 5 minutes)
UPDATE email_queue
SET 
  status = 'pending',
  scheduled_at = NOW(),
  processing_started_at = NULL
WHERE status = 'processing'
  AND processing_started_at < NOW() - INTERVAL '5 minutes';

-- Step 4: Check how many emails were reset
SELECT 
  status,
  COUNT(*) as count,
  MIN(created_at) as oldest,
  MAX(created_at) as newest
FROM email_queue
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY status
ORDER BY 
  CASE status
    WHEN 'failed' THEN 1
    WHEN 'pending' THEN 2
    WHEN 'processing' THEN 3
    WHEN 'sent' THEN 4
    ELSE 5
  END;

-- Step 5: Show recently reset emails
SELECT 
  id,
  email_type,
  recipient_email,
  status,
  retry_count,
  created_at,
  scheduled_at
FROM email_queue
WHERE scheduled_at > NOW() - INTERVAL '1 minute'
  AND status = 'pending'
ORDER BY scheduled_at DESC
LIMIT 20;
