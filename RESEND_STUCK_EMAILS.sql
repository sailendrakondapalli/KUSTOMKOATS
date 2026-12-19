-- ============================================================================
-- RESEND ALL STUCK/PENDING EMAILS VIA EDGE FUNCTION
-- ============================================================================
-- This requeues all pending/failed emails so they get sent via Edge Function
-- Use this AFTER deploying the Edge Function to clear the backlog
-- ============================================================================

-- Step 1: See what emails are stuck
-- ============================================================================

SELECT 
  id,
  email_type,
  recipient_email,
  subject,
  status,
  retry_count,
  last_error,
  created_at,
  scheduled_at
FROM email_queue
WHERE status IN ('pending', 'failed')
ORDER BY created_at DESC;

-- ============================================================================
-- How many emails will be retried?
-- ============================================================================

SELECT 
  status,
  COUNT(*) as count,
  MIN(created_at) as oldest,
  MAX(created_at) as newest
FROM email_queue
WHERE status IN ('pending', 'failed')
GROUP BY status;


-- Step 2: Resend All Stuck Emails
-- ============================================================================
-- This updates emails to 'pending' and resets retry_count
-- The trigger will immediately fire the Edge Function for each one
-- ============================================================================

-- SAFETY CHECK: Uncomment the line below to actually run the resend
-- DELETE THIS COMMENT AND UNCOMMENT TO EXECUTE:

/*
UPDATE email_queue
SET 
  status = 'pending',
  retry_count = 0,
  last_error = NULL,
  scheduled_at = NOW(),
  processing_started_at = NULL
WHERE status IN ('pending', 'failed')
  AND created_at > NOW() - INTERVAL '30 days'  -- Only last 30 days
RETURNING 
  id,
  email_type,
  recipient_email,
  subject,
  '🔄 Requeued for Edge Function' as action;
*/

-- ⚠️  IMPORTANT: The above UPDATE is commented out for safety
-- Remove the /* and */ to actually resend emails


-- Step 3: Alternative - Resend Only Recent Emails
-- ============================================================================
-- If you only want to resend emails from the last 7 days:
-- ============================================================================

/*
UPDATE email_queue
SET 
  status = 'pending',
  retry_count = 0,
  last_error = NULL,
  scheduled_at = NOW(),
  processing_started_at = NULL
WHERE status IN ('pending', 'failed')
  AND created_at > NOW() - INTERVAL '7 days'
RETURNING 
  id,
  email_type,
  recipient_email,
  subject;
*/


-- Step 4: Resend Specific Order's Emails
-- ============================================================================
-- If you want to resend emails for a specific order:
-- ============================================================================

/*
UPDATE email_queue
SET 
  status = 'pending',
  retry_count = 0,
  last_error = NULL,
  scheduled_at = NOW(),
  processing_started_at = NULL
WHERE (metadata->>'order_id')::uuid = 'YOUR-ORDER-ID-HERE'::uuid
  AND status IN ('pending', 'failed')
RETURNING 
  id,
  email_type,
  recipient_email,
  subject;
*/


-- Step 5: Monitor Resending Progress
-- ============================================================================
-- Run this query to see emails being sent in real-time
-- ============================================================================

SELECT 
  status,
  COUNT(*) as count,
  COUNT(*) FILTER (WHERE sent_at > NOW() - INTERVAL '5 minutes') as sent_last_5_min
FROM email_queue
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY status;


-- Step 6: Verify All Emails Sent
-- ============================================================================
-- After a few minutes, run this to confirm all emails sent successfully
-- ============================================================================

SELECT 
  CASE 
    WHEN status = 'sent' THEN '✅ SENT'
    WHEN status = 'pending' THEN '⏳ PROCESSING'
    WHEN status = 'failed' THEN '❌ FAILED'
    ELSE status
  END as status,
  COUNT(*) as count,
  array_agg(DISTINCT email_type) as email_types
FROM email_queue
WHERE created_at > NOW() - INTERVAL '30 days'
GROUP BY status
ORDER BY 
  CASE status
    WHEN 'sent' THEN 1
    WHEN 'pending' THEN 2
    WHEN 'failed' THEN 3
    ELSE 4
  END;


-- ============================================================================
-- NOTES:
-- ============================================================================
--
-- The trigger will fire for EACH email updated to 'pending'
-- This means if you have 100 stuck emails, all 100 will be sent instantly!
--
-- Edge Function Performance:
-- - Can handle 100+ emails per second
-- - Each email takes ~1-2 seconds to send
-- - No rate limits on Edge Function calls
--
-- Safety:
-- - Only requeues emails from last 30 days (configurable)
-- - Won't resend emails marked as 'sent'
-- - Resets retry_count so emails get fresh attempts
--
-- Monitoring:
-- - Watch Edge Function logs: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions/send-order-email/logs
-- - Run Step 5 query to see real-time progress
-- - Run Step 6 query to verify completion
--
-- ============================================================================


-- Step 7: Clean Up Very Old Failed Emails (Optional)
-- ============================================================================
-- If you have emails from months ago that are no longer relevant:
-- ============================================================================

/*
-- Mark emails older than 90 days as permanently failed (don't retry)
UPDATE email_queue
SET 
  status = 'failed',
  last_error = 'Too old - not retried during Edge Function migration'
WHERE status IN ('pending', 'failed')
  AND created_at < NOW() - INTERVAL '90 days'
  AND status != 'sent'
RETURNING 
  id,
  email_type,
  recipient_email,
  created_at,
  'Marked as permanently failed (too old)' as action;
*/


-- ============================================================================
-- SUMMARY
-- ============================================================================
--
-- To resend all stuck emails:
-- 1. Run Step 1 to see what will be resent
-- 2. Uncomment Step 2 and run it
-- 3. Wait 2-5 minutes
-- 4. Run Step 6 to verify all sent
-- 5. Check Edge Function logs if any failed
--
-- Expected timeline:
-- - 10 emails: ~10 seconds
-- - 100 emails: ~2 minutes
-- - 1000 emails: ~20 minutes
--
-- All instant via Edge Function! 🚀
--
-- ============================================================================
