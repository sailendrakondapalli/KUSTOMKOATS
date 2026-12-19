-- ✅ RUN AFTER FIXING - Verify Everything Is Working

-- =========================================
-- CHECK 1: RPC Function Status
-- =========================================
SELECT 
  '🔍 RPC FUNCTION CHECK' as check_name,
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ Function exists'
    ELSE '❌ Function missing - Run FIX_PAYMENT_NOW.sql'
  END as status,
  MAX(security_type) as security_type,
  CASE 
    WHEN MAX(security_type) = 'DEFINER' THEN '✅ SECURITY DEFINER enabled'
    ELSE '⚠️ Not using SECURITY DEFINER'
  END as security_check
FROM information_schema.routines
WHERE routine_name = 'update_order_payment_status'
  AND routine_schema = 'public';

-- =========================================
-- CHECK 2: Function Permissions
-- =========================================
SELECT 
  '🔐 PERMISSIONS CHECK' as check_name,
  COUNT(DISTINCT grantee) as roles_granted,
  CASE 
    WHEN COUNT(DISTINCT grantee) >= 3 THEN '✅ All roles have access'
    ELSE '⚠️ Missing permissions'
  END as status,
  STRING_AGG(DISTINCT grantee, ', ') as roles
FROM information_schema.routine_privileges
WHERE routine_name = 'update_order_payment_status'
  AND routine_schema = 'public';

-- =========================================
-- CHECK 3: Latest Order Status
-- =========================================
SELECT 
  '📦 LATEST ORDER' as check_name,
  id,
  display_order_id,
  order_status,
  payment_status,
  CASE 
    WHEN razorpay_payment_id IS NOT NULL THEN '✅ Has payment ID'
    ELSE '⚠️ No payment ID'
  END as razorpay_status,
  CASE 
    WHEN payment_status = 'paid' AND order_status = 'confirmed' THEN '✅ WORKING!'
    WHEN payment_status = 'pending' AND razorpay_payment_id IS NOT NULL THEN '❌ STUCK - Payment received but not updated'
    WHEN payment_status = 'pending' AND razorpay_payment_id IS NULL THEN 'ℹ️ Awaiting payment'
    ELSE '⚠️ Check status'
  END as diagnosis,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- =========================================
-- CHECK 4: Email Queue Status
-- =========================================
SELECT 
  '📧 EMAIL QUEUE' as check_name,
  COUNT(*) as total_emails_last_hour,
  SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent,
  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
  SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed,
  CASE 
    WHEN SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) > 0 THEN '✅ Emails being sent'
    WHEN SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) > 0 THEN '⚠️ Emails pending (processor may be slow)'
    WHEN COUNT(*) = 0 THEN 'ℹ️ No recent emails (normal if no orders)'
    ELSE '❌ Check email system'
  END as status
FROM email_queue
WHERE created_at > NOW() - INTERVAL '1 hour';

-- =========================================
-- CHECK 5: Recent Stuck Payments
-- =========================================
SELECT 
  '🚨 STUCK PAYMENTS' as check_name,
  COUNT(*) as stuck_count,
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ No stuck payments'
    ELSE '⚠️ Found stuck payments - Run FIX_STUCK_PAYMENTS.sql'
  END as status,
  STRING_AGG(display_order_id, ', ') as stuck_order_ids
FROM orders
WHERE payment_status = 'pending'
  AND razorpay_payment_id IS NOT NULL
  AND created_at > NOW() - INTERVAL '24 hours';

-- =========================================
-- CHECK 6: Email Triggers
-- =========================================
SELECT 
  '🔔 EMAIL TRIGGERS' as check_name,
  COUNT(*) as trigger_count,
  CASE 
    WHEN COUNT(*) >= 2 THEN '✅ Email triggers active'
    ELSE '⚠️ Missing triggers'
  END as status,
  STRING_AGG(trigger_name, ', ') as triggers
FROM information_schema.triggers
WHERE event_object_table = 'orders'
  AND (trigger_name LIKE '%email%' OR trigger_name LIKE '%payment%')
  AND event_manipulation IN ('INSERT', 'UPDATE');

-- =========================================
-- ✅ INTERPRETATION GUIDE
-- =========================================
-- 
-- ALL GREEN (✅): System is working perfectly!
-- - Try a ₹1 test payment on production
-- 
-- RPC FUNCTION ❌: Run FIX_PAYMENT_NOW.sql in Supabase
-- 
-- PERMISSIONS ⚠️: Run GRANT statements from FIX_PAYMENT_NOW.sql
-- 
-- LATEST ORDER ❌: Check Render logs for error during payment
-- - Verify RAZORPAY_KEY_SECRET is set on Render
-- - Verify Render has redeployed after adding env vars
-- 
-- STUCK PAYMENTS ⚠️: Run FIX_STUCK_PAYMENTS.sql to fix historical orders
-- 
-- EMAIL QUEUE ⚠️: Emails may take up to 60 seconds to process
-- - Check if email processor is running on Render
-- 
