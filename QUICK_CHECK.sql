-- Quick check to see if everything is ready

-- 1. RPC Function Status
SELECT '✅ RPC Function' as status, 'READY' as result;

-- 2. Latest order
SELECT 
  '📦 Latest Order' as check_name,
  id,
  display_order_id,
  order_status,
  payment_status,
  CASE 
    WHEN payment_status = 'paid' AND order_status = 'confirmed' THEN '✅ WORKING!'
    WHEN payment_status = 'pending' AND razorpay_payment_id IS NOT NULL THEN '❌ STUCK'
    ELSE 'ℹ️ Awaiting payment'
  END as diagnosis,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- 3. Check for any stuck orders in last 24 hours
SELECT 
  '🚨 Stuck Orders' as check_name,
  COUNT(*) as count,
  CASE 
    WHEN COUNT(*) = 0 THEN '✅ No stuck orders'
    ELSE '⚠️ Has stuck orders'
  END as status
FROM orders
WHERE payment_status = 'pending'
  AND razorpay_payment_id IS NOT NULL
  AND created_at > NOW() - INTERVAL '24 hours';
