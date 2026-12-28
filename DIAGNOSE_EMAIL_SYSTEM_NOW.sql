-- Comprehensive Email System Diagnostic
-- Run this to understand why emails are or aren't being sent after payment

-- ============================================
-- 1. CHECK RECENT ORDERS AND THEIR PAYMENT STATUS
-- ============================================
SELECT 
  '=== RECENT ORDERS ===' as section,
  o.id as order_id,
  o.display_order_id,
  o.payment_status,
  o.order_status,
  o.total_amount,
  o.guest_email,
  o.guest_name,
  o.created_at
FROM orders o
ORDER BY o.created_at DESC
LIMIT 5;

-- ============================================
-- 2. CHECK IF EMAIL QUEUE TABLE EXISTS
-- ============================================
SELECT 
  '=== EMAIL QUEUE TABLE CHECK ===' as section,
  EXISTS(
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'email_queue'
  ) as email_queue_exists;

-- ============================================
-- 3. CHECK EMAIL QUEUE ENTRIES FOR RECENT ORDERS
-- ============================================
SELECT 
  '=== EMAIL QUEUE ENTRIES ===' as section,
  eq.id,
  eq.recipient_email,
  eq.email_type,
  eq.subject,
  eq.status,
  eq.priority,
  eq.retry_count,
  eq.created_at,
  eq.sent_at,
  eq.failed_at,
  eq.error_message,
  eq.related_order_id
FROM email_queue eq
ORDER BY eq.created_at DESC
LIMIT 20;

-- ============================================
-- 4. CHECK TRIGGERS ON ORDERS TABLE
-- ============================================
SELECT 
  '=== TRIGGERS ON ORDERS TABLE ===' as section,
  tgname as trigger_name,
  tgenabled as enabled_status,
  CASE tgtype
    WHEN 1 THEN 'BEFORE EACH ROW'
    WHEN 3 THEN 'BEFORE STATEMENT'
    WHEN 5 THEN 'AFTER EACH ROW'
    WHEN 7 THEN 'AFTER STATEMENT'
    ELSE 'UNKNOWN'
  END as trigger_timing
FROM pg_trigger
WHERE tgrelid = 'orders'::regclass
  AND NOT tgisinternal
ORDER BY tgname;

-- ============================================
-- 5. CHECK IF notify_admin_payment_success FUNCTION EXISTS
-- ============================================
SELECT 
  '=== PAYMENT TRIGGER FUNCTION ===' as section,
  proname as function_name,
  prokind as function_kind,
  prosecdef as is_security_definer,
  provolatile as volatility
FROM pg_proc
WHERE proname = 'notify_admin_payment_success'
  OR proname = 'update_order_payment_status';

-- ============================================
-- 6. COUNT EMAILS BY STATUS
-- ============================================
SELECT 
  '=== EMAIL STATUS SUMMARY ===' as section,
  status,
  COUNT(*) as count
FROM email_queue
GROUP BY status
ORDER BY count DESC;

-- ============================================
-- 7. CHECK EMAILS BY TYPE
-- ============================================
SELECT 
  '=== EMAILS BY TYPE ===' as section,
  email_type,
  COUNT(*) as count,
  SUM(CASE WHEN status = 'sent' THEN 1 ELSE 0 END) as sent_count,
  SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending_count,
  SUM(CASE WHEN status = 'failed' THEN 1 ELSE 0 END) as failed_count
FROM email_queue
GROUP BY email_type
ORDER BY count DESC;

-- ============================================
-- 8. CHECK RECENT FAILED EMAILS
-- ============================================
SELECT 
  '=== RECENT FAILED EMAILS ===' as section,
  eq.id,
  eq.recipient_email,
  eq.email_type,
  eq.error_message,
  eq.retry_count,
  eq.created_at,
  eq.failed_at
FROM email_queue eq
WHERE eq.status = 'failed'
ORDER BY eq.failed_at DESC
LIMIT 10;

-- ============================================
-- 9. CHECK IF RPC FUNCTION HAS CORRECT PERMISSIONS
-- ============================================
SELECT 
  '=== RPC FUNCTION PERMISSIONS ===' as section,
  routine_name,
  routine_type,
  security_type
FROM information_schema.routines
WHERE routine_name = 'update_order_payment_status'
  AND routine_schema = 'public';

-- ============================================
-- 10. CHECK ADMIN NOTIFICATIONS
-- ============================================
SELECT 
  '=== RECENT ADMIN NOTIFICATIONS ===' as section,
  an.id,
  an.event_type,
  an.severity,
  an.title,
  an.message,
  an.related_order_id,
  an.created_at,
  (an.metadata->>'trigger_emails')::boolean as should_trigger_emails
FROM admin_notifications an
ORDER BY an.created_at DESC
LIMIT 10;

-- ============================================
-- 11. TEST: Check if emails were queued for the most recent paid order
-- ============================================
WITH most_recent_paid_order AS (
  SELECT id, payment_status, created_at
  FROM orders
  WHERE payment_status = 'paid'
  ORDER BY created_at DESC
  LIMIT 1
)
SELECT 
  '=== EMAILS FOR MOST RECENT PAID ORDER ===' as section,
  o.id as order_id,
  o.payment_status,
  o.created_at as order_created,
  COUNT(eq.id) as emails_queued,
  array_agg(eq.email_type) as email_types,
  array_agg(eq.status) as email_statuses
FROM most_recent_paid_order o
LEFT JOIN email_queue eq ON eq.related_order_id = o.id
GROUP BY o.id, o.payment_status, o.created_at;

-- ============================================
-- 12. SUMMARY VERDICT
-- ============================================
SELECT 
  '=== DIAGNOSTIC SUMMARY ===' as section,
  CASE 
    WHEN NOT EXISTS(SELECT FROM information_schema.tables WHERE table_name = 'email_queue') 
    THEN '❌ email_queue table does not exist'
    WHEN NOT EXISTS(SELECT FROM pg_trigger WHERE tgname = 'on_payment_status_updated')
    THEN '❌ Payment trigger is missing on orders table'
    WHEN NOT EXISTS(SELECT FROM pg_proc WHERE proname = 'notify_admin_payment_success')
    THEN '❌ notify_admin_payment_success function does not exist'
    WHEN (SELECT COUNT(*) FROM email_queue WHERE status = 'pending') > 0
    THEN '⚠️  Emails are queued but not being sent (backend processor may be down)'
    WHEN (SELECT COUNT(*) FROM email_queue WHERE status = 'failed') > 10
    THEN '⚠️  Many failed emails - check SMTP configuration'
    WHEN (SELECT COUNT(*) FROM email_queue WHERE related_order_id IN (
      SELECT id FROM orders WHERE payment_status = 'paid' ORDER BY created_at DESC LIMIT 5
    )) = 0
    THEN '❌ No emails queued for recent paid orders - trigger may not be working'
    ELSE '✅ System appears to be working - check individual email statuses'
  END as verdict;
