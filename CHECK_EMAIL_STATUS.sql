-- ========================================================================
-- CHECK EMAIL SYSTEM STATUS
-- Run this in Supabase SQL Editor to verify everything is set up
-- ========================================================================

-- 1. Check if email_queue table exists
SELECT 'Checking email_queue table...' AS status;
SELECT 
  EXISTS(
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'email_queue'
  ) AS email_queue_exists;

-- 2. Check if email trigger exists
SELECT 'Checking email triggers...' AS status;
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE event_object_table = 'orders'
  AND trigger_name LIKE '%email%';

-- 3. Check if trigger function exists
SELECT 'Checking trigger functions...' AS status;
SELECT 
  routine_name,
  routine_type
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name LIKE '%email%';

-- 4. Check recent emails in queue
SELECT 'Checking recent emails in queue...' AS status;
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
LIMIT 10;

-- 5. Count emails by status
SELECT 'Email queue statistics...' AS status;
SELECT 
  status,
  COUNT(*) as count
FROM email_queue
GROUP BY status;

-- 6. Check recent paid orders
SELECT 'Checking recent paid orders...' AS status;
SELECT 
  id,
  COALESCE(display_order_id::TEXT, id::TEXT) as order_number,
  payment_status,
  order_status,
  total_amount,
  COALESCE(guest_email, (SELECT email FROM auth.users WHERE id = orders.user_id)) as customer_email,
  created_at
FROM orders
WHERE payment_status = 'paid'
ORDER BY created_at DESC
LIMIT 5;

-- 7. Check if there are admin users
SELECT 'Checking admin users...' AS status;
SELECT 
  au.email,
  adu.role
FROM auth.users au
JOIN admin_users adu ON adu.user_id = au.id
WHERE adu.role = 'admin';

SELECT '✅ Email system check complete!' AS result;
