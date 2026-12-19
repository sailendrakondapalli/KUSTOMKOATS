-- DIAGNOSE LATEST PAYMENT FAILURE
-- Run this to see exactly what happened with the most recent order

-- 1. Get the most recent order and its details
SELECT 
  '📦 LATEST ORDER DETAILS' as check_name,
  id as order_id,
  display_order_id,
  user_id,
  order_status,
  payment_status,
  razorpay_order_id,
  razorpay_payment_id,
  razorpay_signature,
  total_amount,
  created_at,
  CASE 
    WHEN payment_status = 'pending' AND razorpay_payment_id IS NOT NULL THEN '⚠️ Payment received but not verified'
    WHEN payment_status = 'paid' THEN '✅ Payment successful'
    WHEN payment_status = 'pending' AND razorpay_payment_id IS NULL THEN 'ℹ️ Payment not yet attempted'
    ELSE '❌ Unknown status'
  END as diagnosis
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- 2. Check if ANY emails were queued for this order
SELECT 
  '📧 EMAILS FOR LATEST ORDER' as check_name,
  COUNT(*) as total_emails,
  SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
  SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed
FROM email_queue
WHERE related_order_id = (SELECT id FROM orders ORDER BY created_at DESC LIMIT 1);

-- 3. Get all recent orders from last 10 minutes to see the pattern
SELECT 
  '📊 RECENT ORDERS (LAST 10 MIN)' as check_name,
  id as order_id,
  display_order_id,
  order_status,
  payment_status,
  CASE WHEN razorpay_payment_id IS NOT NULL THEN 'YES' ELSE 'NO' END as has_razorpay_id,
  created_at,
  EXTRACT(EPOCH FROM (NOW() - created_at))/60 as minutes_ago
FROM orders
WHERE created_at > NOW() - INTERVAL '10 minutes'
ORDER BY created_at DESC;
