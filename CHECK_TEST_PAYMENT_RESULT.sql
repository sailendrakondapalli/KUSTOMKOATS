-- ========================================================================
-- CHECK TEST PAYMENT RESULT
-- Run this AFTER completing the test payment
-- ========================================================================

-- Get the most recent order
SELECT 
  id,
  COALESCE(display_order_id, id::TEXT) AS order_number,
  order_status,
  payment_status,
  total_amount,
  razorpay_payment_id,
  razorpay_order_id,
  CASE 
    WHEN razorpay_signature IS NOT NULL THEN '(present)' 
    ELSE '(missing)' 
  END AS signature_status,
  COALESCE(guest_email, (SELECT email FROM auth.users WHERE id = orders.user_id)) AS customer_email,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- Check if emails were queued for this order
SELECT 
  email_type,
  recipient_email,
  status,
  subject,
  created_at
FROM email_queue
WHERE metadata->>'order_id' = (
  SELECT id::TEXT FROM orders ORDER BY created_at DESC LIMIT 1
)
ORDER BY created_at;

-- Summary
SELECT 
  CASE 
    WHEN o.order_status = 'confirmed' AND o.payment_status = 'paid' THEN '✅ PAYMENT TEST PASSED!'
    WHEN o.order_status = 'pending' AND o.payment_status = 'pending' THEN '❌ PAYMENT TEST FAILED - Order not updated'
    ELSE '⚠️  PARTIAL SUCCESS - Check details'
  END AS test_result,
  o.order_status,
  o.payment_status,
  COUNT(eq.id) AS emails_queued
FROM orders o
LEFT JOIN email_queue eq ON eq.metadata->>'order_id' = o.id::TEXT
WHERE o.id = (SELECT id FROM orders ORDER BY created_at DESC LIMIT 1)
GROUP BY o.id, o.order_status, o.payment_status;
