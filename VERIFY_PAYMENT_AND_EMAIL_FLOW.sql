-- ============================================
-- COMPREHENSIVE PAYMENT & EMAIL FLOW CHECK
-- Run this in Supabase SQL Editor
-- ============================================

-- ============================================
-- STEP 1: Check if Edge Function is deployed
-- ============================================
-- You need to check this in Supabase Dashboard → Edge Functions
-- Look for: verify-razorpay-payment
-- Status should be: Deployed


-- ============================================
-- STEP 2: Check RPC Function Configuration
-- ============================================
SELECT 
  'RPC Function Check' as test_name,
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ PASS: RPC function exists'
    ELSE '❌ FAIL: RPC function missing'
  END as status,
  COUNT(*) as function_count
FROM pg_proc 
WHERE proname = 'update_order_payment_status';

SELECT 
  'Security Definer Check' as test_name,
  CASE 
    WHEN prosecdef THEN '✅ PASS: SECURITY DEFINER enabled'
    ELSE '❌ FAIL: SECURITY DEFINER missing'
  END as status
FROM pg_proc 
WHERE proname = 'update_order_payment_status';


-- ============================================
-- STEP 3: Check Recent Orders
-- ============================================
SELECT 
  'Recent Orders Check' as test_name,
  COUNT(*) as total_orders,
  COUNT(CASE WHEN payment_status = 'paid' THEN 1 END) as paid_orders,
  COUNT(CASE WHEN payment_status = 'pending' THEN 1 END) as pending_orders,
  COUNT(CASE WHEN order_status = 'confirmed' THEN 1 END) as confirmed_orders
FROM orders
WHERE created_at > NOW() - INTERVAL '24 hours';

-- Show last 5 orders with details
SELECT 
  id,
  user_id,
  guest_email,
  total_amount,
  payment_status,
  order_status,
  payment_method,
  razorpay_payment_id,
  razorpay_order_id,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 5;


-- ============================================
-- STEP 4: Check Email Queue
-- ============================================
SELECT 
  'Email Queue Check' as test_name,
  COUNT(*) as total_emails,
  COUNT(CASE WHEN status = 'pending' THEN 1 END) as pending_emails,
  COUNT(CASE WHEN status = 'sent' THEN 1 END) as sent_emails,
  COUNT(CASE WHEN status = 'failed' THEN 1 END) as failed_emails
FROM email_queue
WHERE created_at > NOW() - INTERVAL '24 hours';

-- Show last 10 emails
SELECT 
  id,
  recipient_email,
  email_type,
  status,
  priority,
  metadata->>'order_id' as order_id,
  created_at,
  sent_at,
  error_message
FROM email_queue
ORDER BY created_at DESC
LIMIT 10;


-- ============================================
-- STEP 5: Check Email Triggers for Latest Order
-- ============================================
WITH latest_order AS (
  SELECT id, payment_status, order_status, created_at
  FROM orders
  ORDER BY created_at DESC
  LIMIT 1
)
SELECT 
  'Latest Order Email Triggers' as test_name,
  o.id as order_id,
  o.payment_status,
  o.order_status,
  COUNT(eq.id) as emails_queued,
  ARRAY_AGG(DISTINCT eq.email_type) as email_types,
  ARRAY_AGG(DISTINCT eq.status) as email_statuses
FROM latest_order o
LEFT JOIN email_queue eq ON (eq.metadata->>'order_id')::uuid = o.id
GROUP BY o.id, o.payment_status, o.order_status;


-- ============================================
-- STEP 6: Simulate Payment Update (TEST ONLY)
-- ============================================
-- ⚠️ UNCOMMENT THIS SECTION TO TEST THE FLOW
-- This will update the most recent pending order and trigger emails

/*
-- Get the most recent pending order
WITH recent_pending AS (
  SELECT id
  FROM orders
  WHERE payment_status = 'pending'
  ORDER BY created_at DESC
  LIMIT 1
)
SELECT 
  'Test Payment Update' as action,
  rp.id as order_id,
  update_order_payment_status(
    rp.id,
    'paid',
    'confirmed',
    'test_pay_' || rp.id::text,
    'test_order_' || rp.id::text,
    'test_signature_' || rp.id::text
  ) as result
FROM recent_pending rp;

-- Check if emails were created
SELECT 
  'Emails After Test Update' as check_name,
  COUNT(*) as emails_queued,
  ARRAY_AGG(email_type) as types
FROM email_queue
WHERE created_at > NOW() - INTERVAL '1 minute';
*/


-- ============================================
-- STEP 7: Check Email Webhook/Processor Setup
-- ============================================
-- Check if you have edge function for email sending
-- You should have: send-email or similar Edge Function
-- Check in Supabase Dashboard → Edge Functions


-- ============================================
-- STEP 8: Payment Flow Diagnostic
-- ============================================
WITH payment_stats AS (
  SELECT 
    COUNT(*) as total_orders_today,
    COUNT(CASE WHEN payment_status = 'paid' THEN 1 END) as successful_payments,
    COUNT(CASE WHEN payment_status = 'pending' THEN 1 END) as pending_payments,
    COUNT(CASE WHEN payment_status = 'failed' THEN 1 END) as failed_payments,
    AVG(CASE WHEN payment_status = 'paid' THEN total_amount END) as avg_payment_amount
  FROM orders
  WHERE created_at > CURRENT_DATE
),
email_stats AS (
  SELECT 
    COUNT(*) as total_emails_today,
    COUNT(CASE WHEN status = 'sent' THEN 1 END) as emails_sent,
    COUNT(CASE WHEN status = 'failed' THEN 1 END) as emails_failed
  FROM email_queue
  WHERE created_at > CURRENT_DATE
)
SELECT 
  '📊 Today\'s Stats' as summary,
  ps.total_orders_today,
  ps.successful_payments,
  ps.pending_payments,
  ps.failed_payments,
  ROUND(ps.avg_payment_amount::numeric, 2) as avg_payment_amount,
  es.total_emails_today,
  es.emails_sent,
  es.emails_failed,
  CASE 
    WHEN ps.successful_payments > 0 AND es.emails_sent >= (ps.successful_payments * 3) 
    THEN '✅ Email flow working (3+ emails per order)'
    WHEN ps.successful_payments > 0 AND es.total_emails_today > 0 
    THEN '⚠️ Partial: Emails queued but may not be sending'
    WHEN ps.successful_payments > 0 AND es.total_emails_today = 0 
    THEN '❌ Emails NOT being queued'
    ELSE 'ℹ️ No payments today yet'
  END as email_flow_status
FROM payment_stats ps, email_stats es;


-- ============================================
-- STEP 9: Troubleshooting Checklist
-- ============================================
SELECT 
  'Troubleshooting Checklist' as section,
  ARRAY[
    '1. Check Edge Function deployed: Supabase Dashboard → Edge Functions → verify-razorpay-payment',
    '2. Check RAZORPAY_KEY_SECRET set: Run `supabase secrets list` in terminal',
    '3. Check RPC function exists: See Step 2 above',
    '4. Check orders table: See Step 3 above',
    '5. Check email_queue table: See Step 4 above',
    '6. Check email sending Edge Function: Dashboard → Edge Functions → send-email',
    '7. Test payment on website and monitor logs'
  ] as steps;


-- ============================================
-- STEP 10: Final Recommendation
-- ============================================
SELECT 
  '🎯 Next Steps' as recommendation,
  CASE 
    WHEN EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_order_payment_status' AND prosecdef = true)
    THEN 'RPC function is properly configured. Deploy Edge Function and test payment.'
    ELSE 'RPC function missing or misconfigured. Run migration046 first.'
  END as action_needed;

