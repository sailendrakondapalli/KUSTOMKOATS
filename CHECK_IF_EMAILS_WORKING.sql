-- ========================================================================
-- COMPREHENSIVE EMAIL SYSTEM CHECK
-- Run this in Supabase SQL Editor to verify everything is working
-- ========================================================================

-- ============================================
-- STEP 1: Check if email_queue table exists
-- ============================================
SELECT '
════════════════════════════════════════════════════════════
STEP 1: Checking if email_queue table exists...
════════════════════════════════════════════════════════════
' AS status;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.tables 
      WHERE table_schema = 'public' 
      AND table_name = 'email_queue'
    ) THEN '✅ email_queue table EXISTS'
    ELSE '❌ email_queue table MISSING - Create it first!'
  END AS result;

-- ============================================
-- STEP 2: Check if email trigger exists
-- ============================================
SELECT '
════════════════════════════════════════════════════════════
STEP 2: Checking if email trigger exists...
════════════════════════════════════════════════════════════
' AS status;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.triggers
      WHERE event_object_table = 'orders'
        AND trigger_name = 'send_order_emails_on_payment'
    ) THEN '✅ Email trigger EXISTS - Emails will be queued automatically'
    ELSE '❌ Email trigger MISSING - Run RESTORE_EMAILS_FIXED.sql!'
  END AS result;

-- Show trigger details if it exists
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_timing
FROM information_schema.triggers
WHERE event_object_table = 'orders'
  AND trigger_name LIKE '%email%';

-- ============================================
-- STEP 3: Check if trigger function exists
-- ============================================
SELECT '
════════════════════════════════════════════════════════════
STEP 3: Checking if trigger function exists...
════════════════════════════════════════════════════════════
' AS status;

SELECT 
  CASE 
    WHEN EXISTS (
      SELECT 1 FROM information_schema.routines
      WHERE routine_schema = 'public'
        AND routine_name = 'send_order_confirmation_emails'
    ) THEN '✅ Trigger function EXISTS'
    ELSE '❌ Trigger function MISSING - Run RESTORE_EMAILS_FIXED.sql!'
  END AS result;

-- ============================================
-- STEP 4: Check recent emails in queue
-- ============================================
SELECT '
════════════════════════════════════════════════════════════
STEP 4: Checking recent emails in queue...
════════════════════════════════════════════════════════════
' AS status;

SELECT 
  id,
  recipient_email,
  email_type,
  status,
  created_at,
  sent_at,
  error_message
FROM email_queue
ORDER BY created_at DESC
LIMIT 20;

-- ============================================
-- STEP 5: Count emails by status
-- ============================================
SELECT '
════════════════════════════════════════════════════════════
STEP 5: Email queue statistics...
════════════════════════════════════════════════════════════
' AS status;

SELECT 
  status,
  COUNT(*) as count,
  CASE 
    WHEN status = 'pending' THEN '⏳ Waiting to be sent by backend'
    WHEN status = 'processing' THEN '📤 Currently being sent'
    WHEN status = 'sent' THEN '✅ Successfully sent'
    WHEN status = 'failed' THEN '❌ Failed to send - Check error_message'
    ELSE '❓ Unknown status'
  END as description
FROM email_queue
GROUP BY status
ORDER BY 
  CASE status
    WHEN 'failed' THEN 1
    WHEN 'pending' THEN 2
    WHEN 'processing' THEN 3
    WHEN 'sent' THEN 4
    ELSE 5
  END;

-- ============================================
-- STEP 6: Check recent paid orders
-- ============================================
SELECT '
════════════════════════════════════════════════════════════
STEP 6: Checking recent paid orders...
════════════════════════════════════════════════════════════
' AS status;

SELECT 
  id,
  COALESCE(display_order_id::TEXT, id::TEXT) as order_number,
  payment_status,
  order_status,
  total_amount,
  COALESCE(guest_email, (SELECT email FROM auth.users WHERE id = orders.user_id)) as customer_email,
  created_at,
  CASE 
    WHEN payment_status = 'paid' THEN '✅ PAID - Should have emails queued'
    ELSE '⏳ NOT PAID YET'
  END as email_status
FROM orders
ORDER BY created_at DESC
LIMIT 10;

-- ============================================
-- STEP 7: Check if emails were queued for recent orders
-- ============================================
SELECT '
════════════════════════════════════════════════════════════
STEP 7: Checking if emails were queued for recent paid orders...
════════════════════════════════════════════════════════════
' AS status;

SELECT 
  o.id as order_id,
  COALESCE(o.display_order_id::TEXT, o.id::TEXT) as order_number,
  o.payment_status,
  o.created_at as order_date,
  COUNT(eq.id) as emails_queued,
  CASE 
    WHEN COUNT(eq.id) = 0 AND o.payment_status = 'paid' 
      THEN '❌ NO EMAILS - Trigger might be missing!'
    WHEN COUNT(eq.id) > 0 AND o.payment_status = 'paid'
      THEN '✅ Emails queued (' || COUNT(eq.id)::TEXT || ' emails)'
    ELSE '⏳ Order not paid yet'
  END as status
FROM orders o
LEFT JOIN email_queue eq ON (eq.metadata->>'order_id')::TEXT = o.id::TEXT
WHERE o.created_at > NOW() - INTERVAL '7 days'
GROUP BY o.id, o.display_order_id, o.payment_status, o.created_at
ORDER BY o.created_at DESC
LIMIT 10;

-- ============================================
-- STEP 8: Check failed emails (if any)
-- ============================================
SELECT '
════════════════════════════════════════════════════════════
STEP 8: Checking for failed emails...
════════════════════════════════════════════════════════════
' AS status;

SELECT 
  id,
  recipient_email,
  email_type,
  status,
  error_message,
  created_at,
  metadata->>'order_id' as order_id
FROM email_queue
WHERE status = 'failed'
ORDER BY created_at DESC
LIMIT 10;

-- ============================================
-- FINAL SUMMARY
-- ============================================
SELECT '
════════════════════════════════════════════════════════════
FINAL SUMMARY
════════════════════════════════════════════════════════════
' AS status;

SELECT 
  '1. Email Queue Table' as component,
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'email_queue')
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING'
  END as status
UNION ALL
SELECT 
  '2. Email Trigger',
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.triggers WHERE trigger_name = 'send_order_emails_on_payment')
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING - RUN RESTORE_EMAILS_FIXED.sql'
  END
UNION ALL
SELECT 
  '3. Trigger Function',
  CASE 
    WHEN EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'send_order_confirmation_emails')
    THEN '✅ EXISTS' 
    ELSE '❌ MISSING - RUN RESTORE_EMAILS_FIXED.sql'
  END
UNION ALL
SELECT 
  '4. Recent Paid Orders',
  COALESCE((SELECT COUNT(*)::TEXT FROM orders WHERE payment_status = 'paid' AND created_at > NOW() - INTERVAL '7 days'), '0') || ' orders'
UNION ALL
SELECT 
  '5. Emails in Queue',
  COALESCE((SELECT COUNT(*)::TEXT FROM email_queue), '0') || ' emails'
UNION ALL
SELECT 
  '6. Pending Emails',
  COALESCE((SELECT COUNT(*)::TEXT FROM email_queue WHERE status = 'pending'), '0') || ' emails (waiting to be sent)'
UNION ALL
SELECT 
  '7. Sent Emails',
  COALESCE((SELECT COUNT(*)::TEXT FROM email_queue WHERE status = 'sent'), '0') || ' emails (✅ successfully sent!)'
UNION ALL
SELECT 
  '8. Failed Emails',
  COALESCE((SELECT COUNT(*)::TEXT FROM email_queue WHERE status = 'failed'), '0') || ' emails (❌ check error messages)';

SELECT '
════════════════════════════════════════════════════════════
📋 INTERPRETATION GUIDE
════════════════════════════════════════════════════════════

✅ ALL GOOD IF:
- Email trigger EXISTS
- Trigger function EXISTS  
- Recent paid orders have emails queued
- Status = "sent" (emails successfully delivered)

❌ PROBLEMS IF:
- Email trigger MISSING → Run RESTORE_EMAILS_FIXED.sql
- Paid orders but NO emails queued → Trigger not working
- Status = "pending" for long time → Backend not running
- Status = "failed" → Check SMTP credentials in backend/.env

⏳ WAITING IF:
- Status = "pending" → Wait 60 seconds for backend to process
- Status = "processing" → Emails being sent right now

🚀 NEXT STEPS:
1. If trigger missing: Run RESTORE_EMAILS_FIXED.sql
2. If emails pending: Wait 60 seconds, then re-run this check
3. If emails failed: Check backend logs and .env SMTP settings
4. Test with new order: Place order → Complete payment → Wait 60 sec → Check emails

════════════════════════════════════════════════════════════
' AS guide;
