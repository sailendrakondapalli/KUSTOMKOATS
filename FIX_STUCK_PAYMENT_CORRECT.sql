-- ================================================================
-- FIX STUCK PAYMENT - CORRECT VERSION
-- This version properly handles UUID format and checks email_queue columns
-- ================================================================

-- STEP 1: Find your stuck payment
-- Look for the order with payment_status = 'pending' from today
SELECT 
  '🔍 STUCK PAYMENTS' as info,
  id,
  payment_status,
  order_status,
  total_amount,
  razorpay_payment_id,
  razorpay_order_id,
  created_at,
  CASE 
    WHEN guest_email IS NOT NULL THEN guest_email
    ELSE (SELECT email FROM users WHERE users.id = orders.user_id)
  END as customer_email
FROM orders
WHERE payment_status = 'pending'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- ================================================================
-- ⚠️ STOP HERE FIRST! ⚠️
-- Look at the results above. Find the order that matches your payment.
-- Copy the FULL UUID (like: f3a6aaac-1234-5678-90ab-cdef12345678)
-- Then REPLACE 'YOUR_FULL_ORDER_UUID_HERE' below with that UUID
-- ================================================================

-- STEP 2: Update the order to paid and confirmed
UPDATE orders
SET 
  payment_status = 'paid',
  order_status = 'confirmed'
WHERE id = 'YOUR_FULL_ORDER_UUID_HERE'::uuid;

-- STEP 3: Queue customer confirmation email
-- Get customer email from order or user table
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
SELECT 
  o.id,
  'customer_confirmation',
  CASE 
    WHEN o.guest_email IS NOT NULL THEN o.guest_email
    ELSE u.email
  END,
  'pending'
FROM orders o
LEFT JOIN users u ON o.user_id = u.id
WHERE o.id = 'YOUR_FULL_ORDER_UUID_HERE'::uuid;

-- STEP 4: Queue business notification email
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
VALUES 
  ('YOUR_FULL_ORDER_UUID_HERE'::uuid, 'business_notification', 'kustomkoats@gmail.com', 'pending');

-- STEP 5: Queue admin notification email  
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
VALUES 
  ('YOUR_FULL_ORDER_UUID_HERE'::uuid, 'admin_notification', 'kustomkoats@gmail.com', 'pending');

-- ================================================================
-- STEP 6: VERIFY THE FIX
-- ================================================================

-- Check order is now paid and confirmed
SELECT 
  '✅ ORDER STATUS' as check_name,
  id, 
  payment_status, 
  order_status,
  total_amount
FROM orders
WHERE id = 'YOUR_FULL_ORDER_UUID_HERE'::uuid;

-- Check emails are queued
SELECT 
  '📧 QUEUED EMAILS' as check_name,
  email_type,
  recipient_email,
  status,
  created_at
FROM email_queue
WHERE order_id = 'YOUR_FULL_ORDER_UUID_HERE'::uuid
ORDER BY created_at DESC;

-- ================================================================
-- EXPECTED RESULTS:
-- ================================================================
-- Order should show:
--   payment_status = 'paid' ✅
--   order_status = 'confirmed' ✅
-- 
-- Should see 3 emails queued:
--   1. customer_confirmation → customer email
--   2. business_notification → kustomkoats@gmail.com
--   3. admin_notification → kustomkoats@gmail.com
-- ================================================================

-- ================================================================
-- TROUBLESHOOTING:
-- ================================================================
-- If you get error: "column does not exist in email_queue"
-- Run this to see actual columns:
/*
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'email_queue'
ORDER BY ordinal_position;
*/

-- If email_queue has different columns, let me know and I'll adjust!
-- ================================================================
