-- Check if the most recent payment succeeded
-- (The one with order ID 4413aa60-6d6d-47c8-ad61-b6b54b4445fd from logs)

SELECT 
  id,
  order_status,
  payment_status,
  total_amount,
  CASE 
    WHEN order_status = 'confirmed' AND payment_status = 'paid' 
    THEN '✅ PAYMENT WORKED!'
    ELSE '❌ Payment failed'
  END AS result,
  created_at
FROM orders
WHERE id = '4413aa60-6d6d-47c8-ad61-b6b54b4445fd'
   OR created_at > NOW() - INTERVAL '10 minutes'
ORDER BY created_at DESC;

-- Check emails that were queued
SELECT 
  email_type,
  recipient_email,
  status,
  created_at
FROM email_queue
WHERE metadata->>'order_id' = '4413aa60-6d6d-47c8-ad61-b6b54b4445fd'
ORDER BY created_at;
