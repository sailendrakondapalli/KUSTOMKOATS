-- ================================================================
-- FIX YOUR STUCK PAYMENT - RUN THIS IN SUPABASE SQL EDITOR
-- ================================================================

-- STEP 1: Find your stuck order (should be the latest one)
SELECT 
  id, 
  payment_status, 
  order_status,
  razorpay_payment_id,
  total_amount,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- Copy the order ID from the result above, then replace <ORDER_ID> below


-- STEP 2: Update the stuck order to "paid" and "confirmed"
-- Replace <ORDER_ID> with the actual UUID from Step 1
UPDATE orders
SET 
  payment_status = 'paid',
  order_status = 'confirmed'
WHERE id = '<ORDER_ID>';


-- STEP 3: Queue the 3 emails for this order
-- Replace <ORDER_ID> with the same UUID

-- Customer confirmation email
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
SELECT 
  o.id,
  'customer_confirmation',
  COALESCE(o.guest_email, u.email),
  'pending'
FROM orders o
LEFT JOIN users u ON o.user_id = u.id
WHERE o.id = '<ORDER_ID>';

-- Business notification email
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
VALUES ('<ORDER_ID>', 'business_notification', 'kustomkoats@gmail.com', 'pending');

-- Admin notification email
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
VALUES ('<ORDER_ID>', 'admin_notification', 'kustomkoats@gmail.com', 'pending');


-- STEP 4: Verify the fix
SELECT 
  id, 
  payment_status, 
  order_status
FROM orders
WHERE id = '<ORDER_ID>';

-- Check emails were queued
SELECT 
  email_type,
  recipient_email,
  status
FROM email_queue
WHERE order_id = '<ORDER_ID>';


-- ================================================================
-- DONE! Your stuck payment is now fixed.
-- ================================================================
