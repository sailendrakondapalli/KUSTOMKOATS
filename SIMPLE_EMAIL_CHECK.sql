-- Simple query to check email status after SMTP config added
-- Run this in Supabase SQL Editor

-- 1. Check all emails from the test payment
SELECT 
  email_type,
  recipient_email,
  LEFT(subject, 50) as subject_preview,
  status,
  created_at
FROM email_queue
WHERE order_id = '4413aa60-6d6d-47c8-ad61-b6b54b4445fd'
ORDER BY created_at DESC;

-- 2. Check latest emails overall
SELECT 
  email_type,
  recipient_email,
  status,
  created_at
FROM email_queue
ORDER BY created_at DESC
LIMIT 20;

-- 3. Count by status
SELECT 
  status,
  COUNT(*) as count
FROM email_queue
GROUP BY status
ORDER BY count DESC;
