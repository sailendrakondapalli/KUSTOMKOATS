-- FIX STUCK PAYMENTS FROM PRODUCTION
-- Run this in Supabase SQL Editor to manually verify stuck orders

-- Step 1: Check orders that are paid but stuck in pending
SELECT 
  id,
  display_order_id,
  total_amount,
  payment_status,
  order_status,
  razorpay_payment_id,
  created_at
FROM orders
WHERE payment_status = 'pending'
  AND razorpay_payment_id IS NOT NULL
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;

-- Step 2: If you see stuck orders above, manually verify them
-- Replace 'ORDER_ID_HERE' with the actual order ID
/*
SELECT update_order_payment_status(
  'ORDER_ID_HERE'::uuid,  -- p_order_id
  'paid',                  -- p_payment_status
  'confirmed',            -- p_order_status
  'RAZORPAY_PAYMENT_ID',  -- p_razorpay_payment_id (from above query)
  'RAZORPAY_ORDER_ID',    -- p_razorpay_order_id (get from razorpay dashboard)
  NULL                     -- p_razorpay_signature (optional since we're manually fixing)
);
*/

-- Step 3: Verify the fix worked
/*
SELECT 
  id,
  display_order_id,
  payment_status,
  order_status,
  total_amount
FROM orders
WHERE id = 'ORDER_ID_HERE'::uuid;
*/
