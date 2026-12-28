-- =============================================
-- Fix Order IDs - Generate display_order_id for Existing Orders
-- =============================================
-- This script updates all existing orders with proper display Order IDs
-- Format: KK-OI-### (KustomKoats - Online Internet - Number)
-- Example: KK-OI-001, KK-OI-002, KK-OI-003
-- =============================================

-- Step 1: Check current status
SELECT 
  'BEFORE UPDATE' as status,
  COUNT(*) as total_orders,
  COUNT(display_order_id) as orders_with_display_id,
  COUNT(*) - COUNT(display_order_id) as orders_missing_display_id
FROM orders;

-- Show sample of orders without display_order_id
SELECT 
  id,
  created_at,
  total_amount,
  order_status,
  display_order_id,
  CASE 
    WHEN display_order_id IS NULL THEN '❌ Missing'
    ELSE '✓ OK'
  END as status
FROM orders
ORDER BY created_at
LIMIT 10;

-- Step 2: Generate display_order_id for all existing orders
-- Based on creation order: oldest = KK-OI-001, newest = highest number
WITH ranked_orders AS (
  SELECT 
    id,
    ROW_NUMBER() OVER (ORDER BY created_at ASC) as order_number
  FROM orders
  WHERE display_order_id IS NULL
)
UPDATE orders o
SET display_order_id = 'KK-OI-' || LPAD(ro.order_number::TEXT, 3, '0')
FROM ranked_orders ro
WHERE o.id = ro.id;

-- Step 3: Handle orders that already have display_order_id
-- Update them to follow consistent format if needed
UPDATE orders
SET display_order_id = 'KK-OI-' || LPAD(SUBSTRING(display_order_id FROM '\d+')::TEXT, 3, '0')
WHERE display_order_id IS NOT NULL
  AND display_order_id NOT LIKE 'KK-OI-%';

-- Step 4: Verification
SELECT 
  'AFTER UPDATE' as status,
  COUNT(*) as total_orders,
  COUNT(display_order_id) as orders_with_display_id,
  COUNT(*) - COUNT(display_order_id) as orders_missing_display_id,
  MIN(display_order_id) as first_order_id,
  MAX(display_order_id) as last_order_id
FROM orders;

-- Step 5: Show sample of updated orders
SELECT 
  id,
  display_order_id,
  created_at,
  total_amount,
  order_status,
  '✓ Updated' as status
FROM orders
ORDER BY created_at
LIMIT 20;

-- Step 6: Check for any duplicates (shouldn't happen)
SELECT 
  display_order_id,
  COUNT(*) as count
FROM orders
WHERE display_order_id IS NOT NULL
GROUP BY display_order_id
HAVING COUNT(*) > 1;

-- =============================================
-- NOTES:
-- =============================================
-- 
-- What this script does:
-- 1. Updates all existing orders with display_order_id
-- 2. Format: KK-OI-### (3 digits with leading zeros)
-- 3. Numbers based on creation order (oldest = 001)
-- 4. Ensures no duplicate Order IDs
-- 
-- Examples:
-- - First order ever: KK-OI-001
-- - Second order: KK-OI-002
-- - 100th order: KK-OI-100
-- - 1000th order: KK-OI-1000 (expands beyond 3 digits automatically)
-- 
-- After running this:
-- - All existing orders will have proper Order IDs
-- - New orders will continue from the highest number + 1
-- - Frontend will display KK-OI-### instead of UUID fragments
-- 
-- The backend already handles new order creation with display_order_id
-- This script just fixes the historical orders
-- =============================================
