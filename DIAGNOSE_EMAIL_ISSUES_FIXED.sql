-- DIAGNOSE EMAIL DELIVERY ISSUES (CORRECTED FOR ACTUAL SCHEMA)
-- Run this in Supabase SQL Editor

-- Check 1: See recent orders and their email status
SELECT 
  o.id,
  o.display_order_id,
  o.order_status,
  o.payment_status,
  o.created_at,
  o.user_id,
  p.email as customer_email,
  p.full_name as customer_name,
  -- Check if emails were queued
  (SELECT COUNT(*) FROM email_queue eq WHERE eq.related_order_id = o.id) as emails_queued,
  -- Check if emails were sent
  (SELECT COUNT(*) FROM email_queue eq WHERE eq.related_order_id = o.id AND eq.status = 'sent') as emails_sent,
  -- Check if emails failed
  (SELECT COUNT(*) FROM email_queue eq WHERE eq.related_order_id = o.id AND eq.status = 'failed') as emails_failed,
  -- Check if emails are pending
  (SELECT COUNT(*) FROM email_queue eq WHERE eq.related_order_id = o.id AND eq.status = 'pending') as emails_pending
FROM orders o
LEFT JOIN profiles p ON o.user_id = p.id
WHERE o.created_at > NOW() - INTERVAL '7 days'
ORDER BY o.created_at DESC
LIMIT 50;

-- Check 2: See failed emails with error messages
SELECT 
  id,
  email_type,
  recipient_email,
  status,
  last_error,
  retry_count,
  max_retries,
  created_at,
  sent_at,
  failed_at,
  related_order_id
FROM email_queue
WHERE status = 'failed'
  AND created_at > NOW() - INTERVAL '7 days'
ORDER BY created_at DESC
LIMIT 20;

-- Check 3: See pending emails that never got processed
SELECT 
  id,
  email_type,
  recipient_email,
  status,
  retry_count,
  created_at,
  scheduled_at,
  processing_started_at,
  related_order_id,
  EXTRACT(EPOCH FROM (NOW() - created_at))/60 as minutes_waiting
FROM email_queue
WHERE status = 'pending'
  AND created_at < NOW() - INTERVAL '10 minutes'
ORDER BY created_at DESC
LIMIT 20;

-- Check 4: Email success rate summary
SELECT 
  email_type,
  COUNT(*) as total,
  SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
  SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
  SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) as processing,
  ROUND(100.0 * SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) / NULLIF(COUNT(*), 0), 2) as success_rate
FROM email_queue
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY email_type
ORDER BY total DESC;

-- Check 5: Orders missing confirmation emails
SELECT 
  o.id,
  o.display_order_id,
  o.order_status,
  o.payment_status,
  p.email,
  o.created_at,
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
ORDER BY o.created_at DESC;

-- Check 6: Recent email activity timeline
SELECT 
  email_type,
  status,
  COUNT(*) as count,
  MIN(created_at) as first_email,
  MAX(created_at) as last_email,
  AVG(EXTRACT(EPOCH FROM (COALESCE(sent_at, failed_at, NOW()) - created_at))) as avg_processing_seconds
FROM email_queue
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY email_type, status
ORDER BY last_email DESC;
