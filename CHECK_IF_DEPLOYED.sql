-- ================================================================
-- CHECK IF PAYMENT SYSTEM IS READY
-- Run this in Supabase SQL Editor to verify setup
-- ================================================================

-- 1. Check if RPC function exists (required by Edge Function)
SELECT 
  'RPC Function Status' as check_name,
  CASE 
    WHEN COUNT(*) > 0 THEN '✅ EXISTS - update_order_payment_status function found'
    ELSE '❌ MISSING - Run migration046_fix_payment_update_improved.sql'
  END as status
FROM information_schema.routines 
WHERE routine_name = 'update_order_payment_status';

-- 2. Check orders table structure
SELECT 
  'Orders Table Columns' as check_name,
  string_agg(column_name, ', ') as columns
FROM information_schema.columns 
WHERE table_name = 'orders'
GROUP BY table_name;

-- 3. Check email_queue table structure  
SELECT 
  'Email Queue Columns' as check_name,
  string_agg(column_name, ', ') as columns
FROM information_schema.columns 
WHERE table_name = 'email_queue'
GROUP BY table_name;

-- 4. Check latest orders
SELECT 
  'Latest Orders' as info,
  id,
  payment_status,
  order_status,
  total_amount,
  razorpay_payment_id,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 5;

-- 5. Check pending orders (stuck payments)
SELECT 
  'Stuck Pending Orders' as info,
  COUNT(*) as count,
  SUM(total_amount) as total_amount_stuck
FROM orders
WHERE payment_status = 'pending' 
  AND created_at > NOW() - INTERVAL '24 hours';

-- 6. Check email queue status
SELECT 
  'Email Queue Status' as info,
  COUNT(*) as total_queued
FROM email_queue
WHERE status = 'pending';

-- ================================================================
-- INTERPRETATION:
-- ================================================================
-- ✅ RPC function should exist
-- ✅ Orders table should have: payment_status, order_status, razorpay_payment_id
-- ✅ Email_queue table should exist with columns
-- ⚠️  Any pending orders from last 24 hours = stuck payments needing manual fix
-- ⚠️  Pending emails in queue = waiting to be sent
-- ================================================================
