-- CHECK IF EMAIL TRIGGER FUNCTIONS EXIST AND WORK

-- 1. Check if notify_admin_payment_success function exists
SELECT 
  'notify_admin_payment_success' as function_name,
  routine_type,
  CASE WHEN routine_name IS NOT NULL THEN 'EXISTS' ELSE 'MISSING' END as status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'notify_admin_payment_success';

-- 2. Check if send_order_confirmation_emails function exists  
SELECT 
  'send_order_confirmation_emails' as function_name,
  routine_type,
  CASE WHEN routine_name IS NOT NULL THEN 'EXISTS' ELSE 'MISSING' END as status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'send_order_confirmation_emails';

-- 3. Check if update_order_payment_status RPC exists (called by backend)
SELECT 
  'update_order_payment_status' as function_name,
  routine_type,
  CASE WHEN routine_name IS NOT NULL THEN 'EXISTS' ELSE 'MISSING' END as status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'update_order_payment_status';
