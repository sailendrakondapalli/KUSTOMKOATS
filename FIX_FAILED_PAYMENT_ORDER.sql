-- =============================================
-- Fix Failed Payment Orders
-- =============================================
-- This script updates orders that show "Failed" but
-- payment actually succeeded on Razorpay
-- =============================================

-- Step 1: Find orders with payment_status = 'failed' but have valid Razorpay payment IDs
SELECT 
  id,
  display_order_id,
  total_amount,
  payment_status,
  order_status,
  razorpay_payment_id,
  created_at
FROM orders
WHERE payment_status = 'failed'
  AND razorpay_payment_id IS NOT NULL
  AND razorpay_payment_id != ''
ORDER BY created_at DESC;

-- Step 2: Update the specific order (replace with your order UUID)
-- Example: UPDATE orders SET payment_status = 'paid', order_status = 'confirmed' WHERE id = 'YOUR-ORDER-UUID';

-- For the order in the screenshot (07ed790d-ba2b-4a41-8a72-62af3e2a9595):
UPDATE orders
SET 
  payment_status = 'paid',
  order_status = 'confirmed'
WHERE id = '07ed790d-ba2b-4a41-8a72-62af3e2a9595'
  AND payment_status = 'failed';

-- Step 3: Verify the update
SELECT 
  id,
  display_order_id,
  total_amount,
  payment_status,
  order_status,
  razorpay_payment_id,
  created_at
FROM orders
WHERE id = '07ed790d-ba2b-4a41-8a72-62af3e2a9595';

-- =============================================
-- IMPORTANT: Root Cause
-- =============================================
-- The issue is that the Supabase Edge Function 
-- 'verify-razorpay-payment' is either:
-- 1. Not deployed
-- 2. Failing during execution
-- 3. Not being called properly
--
-- To fix permanently, you need to:
-- 1. Deploy the edge function
-- 2. Or switch to backend API verification
-- =============================================
