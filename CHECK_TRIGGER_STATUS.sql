-- CHECK IF DATABASE TRIGGER EXISTS AND IS ENABLED
-- Run this in Supabase SQL Editor

-- 1. Check if trigger exists
SELECT 
  '🔍 TRIGGER EXISTS?' as check_name,
  trigger_name,
  event_object_table as table_name,
  action_timing,
  event_manipulation as trigger_event,
  action_statement as trigger_function
FROM information_schema.triggers
WHERE trigger_name LIKE '%notify%' OR trigger_name LIKE '%email%' OR trigger_name LIKE '%payment%'
ORDER BY trigger_name;

-- 2. Check if the RPC function exists
SELECT 
  '🔍 RPC FUNCTION EXISTS?' as check_name,
  routine_name as function_name,
  routine_type as type,
  routine_definition as definition_preview
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND (routine_name LIKE '%notify%' OR routine_name LIKE '%email%' OR routine_name LIKE '%payment%')
ORDER BY routine_name;

-- 3. Check recent orders and their payment status
SELECT 
  '📦 RECENT ORDERS' as check_name,
  id,
  display_order_id,
  order_status,
  payment_status,
  created_at,
  -- Check if ANY emails were queued for this order
  (SELECT COUNT(*) FROM email_queue WHERE related_order_id = orders.id) as emails_queued
FROM orders
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 10;

-- 4. Check if migration044 was applied
SELECT 
  '📋 MIGRATION044 STATUS?' as check_name,
  EXISTS (
    SELECT 1 
    FROM information_schema.triggers 
    WHERE trigger_name = 'notify_admin_payment_success'
  ) as trigger_exists,
  EXISTS (
    SELECT 1 
    FROM information_schema.routines 
    WHERE routine_name = 'notify_admin_payment_success'
  ) as function_exists;
