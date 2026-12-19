-- RETRY FAILED OR STUCK EMAILS
-- Run this in Supabase SQL Editor

-- Step 1: Reset failed emails to pending so they can be retried
UPDATE email_queue
SET 
  status = 'pending',
  attempts = 0,
  next_retry_at = NOW(),
  updated_at = NOW()
WHERE status = 'failed'
  AND created_at > NOW() - INTERVAL '7 days'
  AND attempts < 5;  -- Only retry if not exhausted

-- Step 2: Reset stuck pending emails (created more than 30 minutes ago)
UPDATE email_queue
SET 
  next_retry_at = NOW(),
  updated_at = NOW()
WHERE status = 'pending'
  AND created_at < NOW() - INTERVAL '30 minutes'
  AND next_retry_at < NOW();

-- Step 3: Check how many emails were reset
SELECT 
  status,
  COUNT(*) as count
FROM email_queue
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY status;

-- Step 4: Manually queue missing order confirmation emails
-- (Only for orders that are paid but have no confirmation email)
INSERT INTO email_queue (
  email_type,
  recipient_email,
  recipient_name,
  subject,
  template_data,
  status,
  related_order_id,
  related_user_id,
  created_at,
  next_retry_at
)
SELECT 
  'order_confirmation' as email_type,
  p.email as recipient_email,
  p.full_name as recipient_name,
  'Order Confirmation - Kustom Koats' as subject,
  jsonb_build_object(
    'orderId', o.id::text,
    'displayOrderId', o.display_order_id,
    'customerName', p.full_name,
    'totalAmount', o.total_amount,
    'orderStatus', o.order_status
  ) as template_data,
  'pending' as status,
  o.id as related_order_id,
  o.user_id as related_user_id,
  NOW() as created_at,
  NOW() as next_retry_at
FROM orders o
INNER JOIN profiles p ON o.user_id = p.id
WHERE o.payment_status = 'paid'
  AND o.created_at > NOW() - INTERVAL '7 days'
  AND NOT EXISTS (
    SELECT 1 FROM email_queue eq 
    WHERE eq.related_order_id = o.id 
      AND eq.email_type = 'order_confirmation'
  )
ON CONFLICT DO NOTHING;

-- Step 5: Verify the emails were queued
SELECT 
  email_type,
  status,
  COUNT(*) as count
FROM email_queue
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY email_type, status
ORDER BY email_type, status;
