-- CHECK EMAIL STATUS NOW
-- Run this in Supabase SQL Editor to see current email queue status

-- 1. Quick Summary: How many emails in each status?
SELECT 
  '📊 EMAIL QUEUE SUMMARY' as check_name,
  status,
  COUNT(*) as count,
  MIN(created_at) as oldest_email,
  MAX(created_at) as newest_email
FROM email_queue
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY status
ORDER BY 
  CASE status
    WHEN 'pending' THEN 1
    WHEN 'processing' THEN 2
    WHEN 'failed' THEN 3
    WHEN 'sent' THEN 4
    ELSE 5
  END;

-- 2. Stuck Emails: Any emails pending for more than 5 minutes?
SELECT 
  '⚠️ STUCK EMAILS (>5 mins)' as check_name,
  id,
  email_type,
  recipient_email,
  status,
  retry_count,
  max_retries,
  created_at,
  ROUND(EXTRACT(EPOCH FROM (NOW() - created_at))/60, 1) as minutes_waiting,
  last_error
FROM email_queue
WHERE status = 'pending'
  AND created_at < NOW() - INTERVAL '5 minutes'
ORDER BY created_at ASC
LIMIT 20;

-- 3. Recent Sent Emails: Are emails being sent successfully?
SELECT 
  '✅ RECENT SENT EMAILS' as check_name,
  id,
  email_type,
  recipient_email,
  created_at,
  sent_at,
  ROUND(EXTRACT(EPOCH FROM (sent_at - created_at)), 1) as seconds_to_send
FROM email_queue
WHERE status = 'sent'
  AND sent_at > NOW() - INTERVAL '1 hour'
ORDER BY sent_at DESC
LIMIT 10;

-- 4. Failed Emails: Any emails failing repeatedly?
SELECT 
  '❌ FAILED EMAILS' as check_name,
  id,
  email_type,
  recipient_email,
  retry_count,
  max_retries,
  last_error,
  failed_at,
  created_at
FROM email_queue
WHERE status = 'failed'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY failed_at DESC
LIMIT 10;

-- 5. Processing Emails: Any stuck in 'processing' status?
SELECT 
  '🔄 PROCESSING EMAILS' as check_name,
  id,
  email_type,
  recipient_email,
  processing_started_at,
  ROUND(EXTRACT(EPOCH FROM (NOW() - processing_started_at))/60, 1) as minutes_processing,
  created_at
FROM email_queue
WHERE status = 'processing'
ORDER BY processing_started_at ASC;

-- 6. Email Success Rate: Last 24 hours
SELECT 
  '📈 24-HOUR SUCCESS RATE' as check_name,
  COUNT(*) as total_emails,
  SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
  SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
  SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing,
  ROUND(100.0 * SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 2) as success_rate_percent
FROM email_queue
WHERE created_at > NOW() - INTERVAL '24 hours';

-- 7. Orders Missing Emails: Any paid orders without sent confirmation emails?
SELECT 
  '📧 ORDERS MISSING EMAILS' as check_name,
  o.id as order_id,
  o.display_order_id,
  o.order_status,
  o.payment_status,
  o.created_at,
  p.email as customer_email,
  COALESCE(
    (SELECT string_agg(eq.email_type || ':' || eq.status, ', ')
     FROM email_queue eq 
     WHERE eq.related_order_id = o.id),
    'NO EMAILS QUEUED'
  ) as email_status
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
WHERE o.payment_status = 'paid'
  AND o.created_at > NOW() - INTERVAL '7 days'
  AND NOT EXISTS (
    SELECT 1 FROM email_queue eq 
    WHERE eq.related_order_id = o.id 
      AND eq.email_type = 'order_confirmation'
      AND eq.status = 'sent'
  )
ORDER BY o.created_at DESC
LIMIT 20;

-- 8. Diagnosis: What's the problem?
WITH email_stats AS (
  SELECT 
    COUNT(*) as total,
    SUM(CASE WHEN status = 'pending' AND created_at < NOW() - INTERVAL '5 minutes' THEN 1 ELSE 0 END) as stuck_pending,
    SUM(CASE WHEN status = 'sent' AND sent_at > NOW() - INTERVAL '10 minutes' THEN 1 ELSE 0 END) as recent_sent,
    SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
  FROM email_queue
  WHERE created_at > NOW() - INTERVAL '1 hour'
)
SELECT 
  '🔍 DIAGNOSIS' as check_name,
  CASE
    WHEN stuck_pending > 0 AND recent_sent = 0 THEN 
      '⚠️ PROCESSOR NOT RUNNING: ' || stuck_pending || ' emails stuck pending, none sent recently'
    WHEN stuck_pending > 0 AND recent_sent > 0 THEN 
      '⚠️ PARTIAL ISSUE: Some emails sending but ' || stuck_pending || ' stuck'
    WHEN failed > 0 AND recent_sent = 0 THEN 
      '❌ SMTP ISSUE: Emails failing to send (check SMTP credentials)'
    WHEN recent_sent > 0 THEN 
      '✅ WORKING: Processor is sending emails (' || recent_sent || ' sent in last 10 mins)'
    WHEN total = 0 THEN 
      'ℹ️ NO ACTIVITY: No emails in last hour (may be normal)'
    ELSE 
      '❓ UNCLEAR: Need more investigation'
  END as diagnosis,
  total as total_emails_last_hour,
  stuck_pending,
  recent_sent,
  failed
FROM email_stats;

-- INTERPRETATION GUIDE:
-- 
-- ✅ GOOD SIGNS:
--   - Recent sent emails (last 10 minutes)
--   - No emails stuck in 'pending' for >5 minutes
--   - Success rate > 90%
--
-- ⚠️ WARNING SIGNS:
--   - Emails stuck in 'pending' for >5 minutes → Processor not running
--   - Emails stuck in 'processing' for >2 minutes → Processor crashed mid-send
--   - High retry_count → SMTP connection issues
--
-- ❌ CRITICAL ISSUES:
--   - Many 'failed' emails with same error → SMTP credentials wrong
--   - No emails sent in last hour but pending exist → Processor not deployed
--   - Paid orders with 'NO EMAILS QUEUED' → Trigger not firing
