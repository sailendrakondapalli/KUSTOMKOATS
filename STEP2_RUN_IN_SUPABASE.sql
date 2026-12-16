-- ✅ WORKING VERSION - Run in Supabase SQL Editor (STEP 2)
-- Recovers stuck orders

-- See stuck orders
SELECT 
  o.id,
  o.total_amount,
  o.payment_status,
  o.order_status,
  o.razorpay_payment_id,
  o.created_at,
  u.email
FROM orders o
JOIN auth.users u ON o.user_id = u.id
WHERE o.payment_status = 'pending'
  AND o.razorpay_payment_id IS NOT NULL
ORDER BY o.created_at DESC;

-- ============================================
-- If stuck orders exist, continue below
-- ============================================

-- Update stuck orders
UPDATE orders
SET 
  payment_status = 'paid',
  order_status = 'confirmed'
WHERE payment_status = 'pending'
  AND razorpay_payment_id IS NOT NULL;

-- Queue customer emails
INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
SELECT 
  u.email,
  u.email,
  'order_confirmation',
  1,
  jsonb_build_object(
    'order_id', o.id,
    'user_id', o.user_id,
    'total_amount', o.total_amount,
    'order_number', o.id::text
  )
FROM orders o
JOIN auth.users u ON o.user_id = u.id
WHERE o.payment_status = 'paid'
  AND o.razorpay_payment_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM email_queue eq 
    WHERE eq.metadata->>'order_id' = o.id::text 
    AND eq.email_type = 'order_confirmation'
  );

-- Queue business emails
INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
SELECT 
  'orders@kustomkoats.in',
  'Kustom Koats Orders',
  'order_notification_business',
  1,
  jsonb_build_object(
    'order_id', o.id,
    'user_id', o.user_id,
    'total_amount', o.total_amount,
    'order_number', o.id::text,
    'customer_email', u.email,
    'customer_name', u.email
  )
FROM orders o
JOIN auth.users u ON o.user_id = u.id
WHERE o.payment_status = 'paid'
  AND o.razorpay_payment_id IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM email_queue eq 
    WHERE eq.metadata->>'order_id' = o.id::text 
    AND eq.email_type = 'order_notification_business'
  );

-- Queue admin emails
INSERT INTO email_queue (recipient_email, recipient_name, email_type, priority, metadata)
SELECT 
  au.email,
  au.email,
  'order_notification_admin',
  1,
  jsonb_build_object(
    'order_id', o.id,
    'user_id', o.user_id,
    'total_amount', o.total_amount,
    'order_number', o.id::text,
    'customer_email', u.email,
    'customer_name', u.email,
    'admin_email', au.email
  )
FROM orders o
JOIN auth.users u ON o.user_id = u.id
CROSS JOIN auth.users au
WHERE o.payment_status = 'paid'
  AND o.razorpay_payment_id IS NOT NULL
  AND au.id IN (SELECT user_id FROM admin_users WHERE role = 'admin')
  AND NOT EXISTS (
    SELECT 1 FROM email_queue eq 
    WHERE eq.metadata->>'order_id' = o.id::text 
    AND eq.email_type = 'order_notification_admin'
    AND eq.recipient_email = au.email
  );

-- Verify results
SELECT 
  COUNT(*) as recovered_orders,
  SUM(total_amount) as recovered_amount
FROM orders
WHERE payment_status = 'paid'
  AND razorpay_payment_id IS NOT NULL
  AND created_at >= NOW() - INTERVAL '24 hours';

-- Check queued emails
SELECT 
  email_type,
  COUNT(*) as count,
  status
FROM email_queue
WHERE created_at >= NOW() - INTERVAL '5 minutes'
GROUP BY email_type, status
ORDER BY email_type;
