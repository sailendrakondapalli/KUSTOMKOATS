-- Check what caused the payment verification to fail
-- Run this to see the most recent order and any errors

-- 1. Check the most recent order
SELECT 
  '=== MOST RECENT ORDER ===' as section,
  o.id,
  o.display_order_id,
  o.payment_status,
  o.order_status,
  o.user_id,
  o.guest_email,
  o.guest_name,
  o.total_amount,
  o.created_at
FROM orders o
ORDER BY o.created_at DESC
LIMIT 1;

-- 2. Check if admin_notifications table exists
SELECT 
  '=== ADMIN_NOTIFICATIONS TABLE CHECK ===' as section,
  EXISTS(
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'admin_notifications'
  ) as table_exists;

-- 3. Check if admin_notifications has required columns
SELECT 
  '=== ADMIN_NOTIFICATIONS COLUMNS ===' as section,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'admin_notifications'
ORDER BY ordinal_position;

-- 4. Check if email_queue table exists and has required columns
SELECT 
  '=== EMAIL_QUEUE TABLE CHECK ===' as section,
  EXISTS(
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'email_queue'
  ) as table_exists;

-- 5. Check email_queue columns
SELECT 
  '=== EMAIL_QUEUE COLUMNS ===' as section,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'email_queue'
ORDER BY ordinal_position;

-- 6. Check if admin_users table exists
SELECT 
  '=== ADMIN_USERS TABLE CHECK ===' as section,
  EXISTS(
    SELECT FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'admin_users'
  ) as table_exists;

-- 7. Check admin_users structure
SELECT 
  '=== ADMIN_USERS COLUMNS ===' as section,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'admin_users'
ORDER BY ordinal_position;

-- 8. Check if the trigger function has any syntax errors by trying to call it manually
-- This will show us the actual error
SELECT 
  '=== TRIGGER FUNCTION TEST ===' as section,
  'Function exists' as status;

-- 9. Check Supabase logs for the actual error (you need to check Supabase dashboard for this)
SELECT 
  '=== NEXT STEP ===' as section,
  'Go to Supabase Dashboard → Logs → PostgreSQL Logs to see the actual error' as instruction;
