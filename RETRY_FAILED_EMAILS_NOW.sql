-- SQL to retry all failed emails after fixing the email service

-- Step 1: Check current status
SELECT 
    status,
    COUNT(*) as count,
    COUNT(DISTINCT related_order_id) as orders_affected
FROM email_queue
WHERE last_error LIKE '%Connection timeout%' OR last_error LIKE '%SMTP%'
GROUP BY status;

-- Step 2: Reset failed emails to pending so they retry
UPDATE email_queue
SET 
    status = 'pending',
    retry_count = 0,
    scheduled_at = NOW(),
    last_error = NULL,
    sent_at = NULL,
    failed_at = NULL
WHERE (status IN ('sent', 'failed', 'pending'))
AND (last_error LIKE '%Connection timeout%' OR last_error LIKE '%SMTP%');

-- Step 3: Verify the update
SELECT 
    id,
    recipient_email,
    email_type,
    status,
    retry_count,
    last_error
FROM email_queue
WHERE (last_error LIKE '%Connection timeout%' OR last_error LIKE '%SMTP%' OR last_error IS NULL)
ORDER BY created_at DESC
LIMIT 10;
