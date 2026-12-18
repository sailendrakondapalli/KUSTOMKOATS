-- Check status of test emails
SELECT 
  recipient_email,
  email_type,
  status,
  sent_at,
  created_at
FROM email_queue
WHERE metadata->>'test_email' = 'true'
ORDER BY created_at DESC;
