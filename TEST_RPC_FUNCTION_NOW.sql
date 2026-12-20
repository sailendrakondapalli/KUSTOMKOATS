-- ================================================================
-- TEST THE RPC FUNCTION DIRECTLY
-- This simulates what the Edge Function does
-- ================================================================

-- First, let's see the latest order details
SELECT 
  'LATEST ORDER DETAILS' as info,
  id as order_id,
  user_id,
  guest_email,
  guest_name,
  payment_status,
  order_status,
  total_amount,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 1;

-- ================================================================
-- NOW TEST THE RPC FUNCTION
-- Replace the ORDER_ID below with the UUID from the query above
-- ================================================================

-- Test 1: Check if function exists and can be executed
SELECT 
  'RPC FUNCTION TEST' as test_name,
  update_order_payment_status(
    'REPLACE_WITH_YOUR_ORDER_ID'::uuid,  -- ⚠️ REPLACE THIS
    'paid',
    'confirmed',
    'test_razorpay_payment_id',
    'test_razorpay_order_id',
    'test_signature'
  ) as result;

-- ================================================================
-- TROUBLESHOOTING GUIDE:
-- ================================================================
-- If you get error: "Order not found"
--   → You didn't replace the ORDER_ID, or the UUID is wrong
--
-- If you get error: "Failed to update order"
--   → RPC function logic issue - permissions or RLS policy blocking
--
-- If you get error about "auth.users"
--   → Your order is a GUEST order (no user_id), but RPC tries to join auth.users
--   → This is the likely problem!
--
-- If you get error about "email_queue"
--   → email_queue table columns don't match what RPC function expects
--
-- If it WORKS:
--   → RPC function is fine, problem is in Edge Function or secrets
-- ================================================================
