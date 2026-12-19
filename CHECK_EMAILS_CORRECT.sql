-- Check email status with correct column names

-- 1. Latest 10 emails
SELECT 
  email_type,
  recipient_email,
  LEFT(subject, 60) as subject,
  status,
  retry_count,
  last_error,
  created_at,
  scheduled_at
FROM email_queue
ORDER BY created_at DESC
LIMIT 10;

-- 2. Count by status
SELECT 
  status,
  COUNT(*) as count
FROM email_queue
GROUP BY status
ORDER BY count DESC;

-- 3. Emails for specific order (using metadata)
SELECT 
  email_type,
  recipient_email,
  LEFT(subject, 60) as subject,
  status,
  retry_count,
  last_error,
  metadata->>'order_id' as order_id_from_metadata,
  created_at
FROM email_queue
WHERE metadata->>'order_id' = 'a82a4abd-a016-4b73-a5f5-da7f677e32c5'
ORDER BY created_at DESC;

-- 4. Failed/pending emails with errors
SELECT 
  email_type,
  recipient_email,
  status,
  retry_count,
  last_error,
  created_at,
  scheduled_at as next_retry_at
FROM email_queue
WHERE status IN ('pending', 'failed')
  AND last_error IS NOT NULL
ORDER BY created_at DESC
LIMIT 20;
