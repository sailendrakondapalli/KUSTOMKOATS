-- CHECK LATEST ORDER STATUS
-- Run this in Supabase SQL Editor to see what happened with the most recent order

-- 1. Get the most recent order
SELECT 
  '📦 LATEST ORDER' as check_name,
  id,
  display_order_id,
  order_status,
  payment_status,
  razorpay_order_id,
  razorpay_payment_id,
  created_at,
  total_amount
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- 2. Check if the RPC function exists and what it looks like
SELECT 
  '🔍 RPC FUNCTION STATUS' as check_name,
  routine_name,
  routine_type,
  CASE 
    WHEN routine_name = 'update_order_payment_status' THEN 'EXISTS'
    ELSE 'NOT FOUND'
  END as status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'update_order_payment_status';

-- 3. Check if any emails were queued for recent orders
SELECT 
  '📧 EMAILS FOR RECENT ORDERS' as check_name,
  o.display_order_id,
  o.payment_status,
  o.order_status,
  COUNT(eq.id) as emails_queued,
  STRING_AGG(eq.status, ', ') as email_statuses
FROM orders o
LEFT JOIN email_queue eq ON eq.related_order_id = o.id
WHERE o.created_at > NOW() - INTERVAL '10 minutes'
GROUP BY o.id, o.display_order_id, o.payment_status, o.order_status
ORDER BY o.created_at DESC;

-- 4. Check if trigger was created
SELECT 
  '🔍 TRIGGER STATUS' as check_name,
  EXISTS (
    SELECT 1 
    FROM information_schema.triggers 
    WHERE trigger_name LIKE '%notify%' OR trigger_name LIKE '%email%'
  ) as any_email_trigger_exists,
  EXISTS (
    SELECT 1 
    FROM information_schema.triggers 
    WHERE trigger_name = 'notify_admin_payment_success'
  ) as specific_trigger_exists;
