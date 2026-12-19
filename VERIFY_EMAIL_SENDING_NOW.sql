-- Run this in Supabase to verify emails are being sent after SMTP config was added
-- Fixed to work with actual email_queue table schema

-- 1. Check recent email queue status
SELECT 
  'RECENT EMAILS (LAST 10)' as section,
  id,
  email_type,
  recipient_email,
  subject,
  status,
  created_at
FROM email_queue
ORDER BY created_at DESC
LIMIT 10;

-- 2. Check email statistics by status
SELECT 
  'EMAIL STATUS SUMMARY' as section,
  status,
  COUNT(*) as count,
  COUNT(DISTINCT order_id) as unique_orders,
  MIN(created_at) as oldest,
  MAX(created_at) as newest
FROM email_queue
GROUP BY status
ORDER BY count DESC;

-- 3. Check failed emails (if any)
SELECT 
  'FAILED EMAILS (IF ANY)' as section,
  id,
  email_type,
  recipient_email,
  subject,
  status,
  created_at
FROM email_queue
WHERE status = 'failed'
ORDER BY created_at DESC
LIMIT 10;

-- 4. Check emails that are still pending
SELECT 
  'PENDING EMAILS' as section,
  id,
  email_type,
  recipient_email,
  subject,
  status,
  created_at,
  EXTRACT(EPOCH FROM (NOW() - created_at))/60 as minutes_waiting
FROM email_queue
WHERE status = 'pending'
ORDER BY created_at DESC
LIMIT 10;

-- 5. Check successfully sent emails (if sent_at column exists)
SELECT 
  'SUCCESSFULLY SENT EMAILS' as section,
  id,
  email_type,
  recipient_email,
  subject,
  status,
  created_at
FROM email_queue
WHERE status = 'sent'
ORDER BY created_at DESC
LIMIT 10;

-- 6. Check the test payment order emails specifically
SELECT 
  'TEST PAYMENT ORDER (4413aa60...)' as section,
  id,
  email_type,
  recipient_email,
  subject,
  status,
  created_at
FROM email_queue
WHERE order_id = '4413aa60-6d6d-47c8-ad61-b6b54b4445fd'
ORDER BY created_at DESC;
