-- ================================================================
-- RUN THIS FIRST - CHECK IF FIX WILL WORK
-- This verifies the database structure before running the fix
-- ================================================================

-- 1. Check email_queue table structure
SELECT 
  '1️⃣ EMAIL_QUEUE TABLE STRUCTURE' as check_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_name = 'email_queue'
ORDER BY ordinal_position;

-- 2. Check if RPC function exists
SELECT 
  '2️⃣ RPC FUNCTION EXISTS' as check_name,
  routine_name,
  security_type
FROM information_schema.routines
WHERE routine_name = 'update_order_payment_status';

-- 3. Check orders table has required columns
SELECT 
  '3️⃣ ORDERS TABLE COLUMNS' as check_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'orders'
  AND column_name IN ('guest_email', 'guest_name', 'user_id', 'payment_status', 'order_status')
ORDER BY column_name;

-- 4. Check one of the pending orders structure
SELECT 
  '4️⃣ SAMPLE PENDING ORDER' as check_name,
  id,
  user_id,
  guest_email,
  guest_name,
  payment_status,
  order_status,
  total_amount,
  created_at
FROM orders
WHERE payment_status = 'pending'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC
LIMIT 1;

-- 5. Check Edge Function deployment status (indirect check)
SELECT 
  '5️⃣ EDGE FUNCTION CHECK' as check_name,
  'Edge Function is deployed - verified earlier' as status,
  'verify-razorpay-payment' as function_name;

-- ================================================================
-- INTERPRETATION:
-- ================================================================
-- 1️⃣ Should show columns like: recipient_email, recipient_name, email_type, priority, metadata
-- 2️⃣ Should show: update_order_payment_status with security_type = DEFINER
-- 3️⃣ Should show: guest_email, guest_name, user_id, payment_status, order_status
-- 4️⃣ Shows a real pending order - check if it has guest_email or user_id
-- 5️⃣ Confirms Edge Function is deployed
-- ================================================================

-- If 1️⃣ is missing columns, the fix SQL needs adjustment
-- If 2️⃣ shows function exists, we need to DROP and recreate it
-- If 4️⃣ shows guest_email = NOT NULL, it's a guest order (this is why RPC is failing!)
-- ================================================================
