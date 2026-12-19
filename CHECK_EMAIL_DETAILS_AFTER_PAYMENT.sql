-- Check what emails are created after successful payment
-- Run this query in Supabase SQL Editor to see email details

-- 1. Check the latest order and its email queue entries
WITH latest_order AS (
  SELECT 
    id as order_id,
    user_id,
    total_amount,
    payment_status,
    order_status,
    created_at,
    razorpay_payment_id
  FROM orders
  WHERE payment_status = 'paid'
  ORDER BY created_at DESC
  LIMIT 1
)
SELECT 
  'ORDER DETAILS' as section,
  lo.order_id::text as order_id,
  lo.payment_status,
  lo.order_status,
  lo.total_amount,
  lo.created_at::text as order_created_at,
  NULL as email_type,
  NULL as recipient_email,
  NULL as subject,
  NULL as html_content,
  NULL as email_status,
  NULL as email_created_at
FROM latest_order lo

UNION ALL

SELECT 
  'EMAILS QUEUED' as section,
  eq.order_id::text as order_id,
  NULL as payment_status,
  NULL as order_status,
  NULL as total_amount,
  NULL as order_created_at,
  eq.email_type,
  eq.recipient_email,
  eq.subject,
  LEFT(eq.html_content, 100) || '...' as html_content_preview,
  eq.status as email_status,
  eq.created_at::text as email_created_at
FROM email_queue eq
JOIN latest_order lo ON eq.order_id = lo.order_id
ORDER BY section DESC, email_created_at DESC;

-- 2. Show email recipients and types for the latest paid order
SELECT 
  'EMAIL SUMMARY' as info,
  email_type,
  recipient_email,
  recipient_name,
  status,
  priority,
  attempts,
  last_attempt_at,
  error_message,
  created_at
FROM email_queue
WHERE order_id = (
  SELECT id FROM orders 
  WHERE payment_status = 'paid' 
  ORDER BY created_at DESC 
  LIMIT 1
)
ORDER BY created_at DESC;

-- 3. Check what user email is being used
SELECT 
  'CUSTOMER EMAIL' as info,
  o.id as order_id,
  o.user_id,
  u.email as customer_email,
  u.raw_user_meta_data,
  o.guest_email,
  o.guest_name,
  o.total_amount
FROM orders o
LEFT JOIN auth.users u ON o.user_id = u.id
WHERE o.payment_status = 'paid'
ORDER BY o.created_at DESC
LIMIT 1;

-- 4. Check admin users (who receives admin notifications)
SELECT 
  'ADMIN USERS' as info,
  u.id,
  u.email,
  au.role,
  au.created_at
FROM admin_users au
JOIN auth.users u ON au.user_id = u.id
WHERE au.role = 'admin';
