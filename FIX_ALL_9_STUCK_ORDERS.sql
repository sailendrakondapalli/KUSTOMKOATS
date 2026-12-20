-- ================================================================
-- FIX ALL 9 STUCK ORDERS AT ONCE
-- Run this AFTER you've run QUICK_FIX_RUN_THIS_NOW.sql
-- ================================================================

-- Step 1: First, run the RPC fix
-- Go back and run QUICK_FIX_RUN_THIS_NOW.sql if you haven't already!

-- Step 2: View all 9 stuck orders
SELECT 
  '📋 ALL 9 STUCK ORDERS' as info,
  id,
  CASE 
    WHEN guest_email IS NOT NULL THEN guest_email
    ELSE (SELECT email FROM auth.users WHERE id = orders.user_id)
  END as customer_email,
  CASE 
    WHEN guest_name IS NOT NULL THEN guest_name
    ELSE (SELECT email FROM auth.users WHERE id = orders.user_id)
  END as customer_name,
  total_amount,
  razorpay_order_id,
  razorpay_payment_id,
  created_at
FROM orders
WHERE payment_status = 'pending'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at ASC;

-- ================================================================
-- Step 3: FIX ALL 9 ORDERS AUTOMATICALLY
-- This uses the fixed RPC function to update all pending orders
-- ================================================================

DO $$
DECLARE
  v_order RECORD;
  v_count INTEGER := 0;
  v_result JSONB;
BEGIN
  -- Loop through all pending orders from last 24 hours
  FOR v_order IN 
    SELECT id, razorpay_payment_id, razorpay_order_id
    FROM orders
    WHERE payment_status = 'pending'
      AND created_at > NOW() - INTERVAL '24 hours'
    ORDER BY created_at ASC
  LOOP
    BEGIN
      -- Call the fixed RPC function for each order
      SELECT update_order_payment_status(
        v_order.id,
        'paid',
        'confirmed',
        COALESCE(v_order.razorpay_payment_id, 'manual_fix_' || v_order.id::text),
        COALESCE(v_order.razorpay_order_id, 'manual_fix_' || v_order.id::text),
        'manual_fix_signature'
      ) INTO v_result;
      
      v_count := v_count + 1;
      RAISE NOTICE '✅ Fixed order % (% of 9)', v_order.id, v_count;
      
    EXCEPTION WHEN OTHERS THEN
      RAISE NOTICE '❌ Failed to fix order %: %', v_order.id, SQLERRM;
    END;
  END LOOP;
  
  RAISE NOTICE '🎉 Fixed % out of 9 orders!', v_count;
END $$;

-- ================================================================
-- Step 4: VERIFY ALL ORDERS ARE FIXED
-- ================================================================

SELECT 
  '✅ FIXED ORDERS' as status,
  id,
  payment_status,
  order_status,
  total_amount,
  CASE 
    WHEN guest_email IS NOT NULL THEN guest_email
    ELSE (SELECT email FROM auth.users WHERE id = orders.user_id)
  END as customer_email,
  created_at
FROM orders
WHERE payment_status = 'paid'
  AND order_status = 'confirmed'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at ASC;

-- Step 5: Check how many are still pending (should be 0)
SELECT 
  '⚠️ STILL PENDING' as status,
  COUNT(*) as remaining_stuck_orders
FROM orders
WHERE payment_status = 'pending'
  AND created_at > NOW() - INTERVAL '24 hours';

-- Step 6: Check emails queued (should be 27 total: 3 per order × 9 orders)
SELECT 
  '📧 EMAILS QUEUED' as status,
  email_type,
  COUNT(*) as count
FROM email_queue
WHERE created_at > NOW() - INTERVAL '1 hour'
GROUP BY email_type
ORDER BY email_type;

-- ================================================================
-- EXPECTED RESULTS:
-- ================================================================
-- ✅ 9 orders should show as 'paid' and 'confirmed'
-- ⚠️ 0 orders should remain as 'pending'
-- 📧 27 emails total (9 customer + 9 business + 9 admin)
-- ================================================================
