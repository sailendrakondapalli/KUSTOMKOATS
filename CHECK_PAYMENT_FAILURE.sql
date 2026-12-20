-- ================================================================
-- DIAGNOSE PAYMENT FAILURE
-- Run this in Supabase SQL Editor to check your latest payment
-- ================================================================

-- 1. Check the most recent order (should be the failed payment)
SELECT 
  id,
  payment_status,
  order_status,
  razorpay_payment_id,
  razorpay_order_id,
  razorpay_signature,
  total_amount,
  created_at,
  updated_at
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- 2. Check if the RPC function exists
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_name = 'update_order_payment_status';

-- 3. Check email queue for this order
SELECT 
  id,
  email_type,
  recipient_email,
  status,
  created_at
FROM email_queue
WHERE order_id = (SELECT id FROM orders ORDER BY created_at DESC LIMIT 1);
