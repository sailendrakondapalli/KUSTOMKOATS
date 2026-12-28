-- =============================================
-- Fix Orders with NULL display_order_id
-- =============================================
-- This script assigns proper KK-OI-### IDs to orders
-- that were created without display_order_id
-- =============================================

-- Step 1: Show orders with NULL display_order_id
SELECT 
  'BEFORE FIX' as status,
  id,
  display_order_id,
  order_status,
  payment_status,
  created_at
FROM orders
WHERE display_order_id IS NULL
ORDER BY created_at DESC;

-- Step 2: Get the highest existing order number
SELECT 
  'CURRENT MAX' as info,
  MAX(CAST(SUBSTRING(display_order_id FROM 'KK-OI-(\d+)') AS INTEGER)) as max_order_number
FROM orders
WHERE display_order_id LIKE 'KK-OI-%';

-- Step 3: Assign display_order_id to NULL orders based on creation order
-- Start from the next available number after existing orders
WITH 
  max_existing AS (
    SELECT COALESCE(MAX(CAST(SUBSTRING(display_order_id FROM 'KK-OI-(\d+)') AS INTEGER)), 0) as max_num
    FROM orders
    WHERE display_order_id LIKE 'KK-OI-%'
  ),
  null_orders AS (
    SELECT 
      id,
      ROW_NUMBER() OVER (ORDER BY created_at ASC) as row_num
    FROM orders
    WHERE display_order_id IS NULL
  )
UPDATE orders o
SET display_order_id = 'KK-OI-' || LPAD((me.max_num + no.row_num)::TEXT, 3, '0')
FROM max_existing me, null_orders no
WHERE o.id = no.id;

-- Step 4: Verify the fix
SELECT 
  'AFTER FIX' as status,
  id,
  display_order_id,
  order_status,
  payment_status,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 15;

-- Step 5: Confirm no NULL display_order_id remains
SELECT 
  'FINAL CHECK' as check_name,
  COUNT(*) as null_count
FROM orders
WHERE display_order_id IS NULL;

-- =============================================
-- NOTES:
-- =============================================
-- This script will:
-- 1. Find all orders with NULL display_order_id
-- 2. Get the highest existing KK-OI-### number
-- 3. Assign sequential numbers to NULL orders
-- 4. Preserve creation order
--
-- Example:
-- If highest existing order is KK-OI-127
-- NULL orders will become KK-OI-128, KK-OI-129, KK-OI-130
-- =============================================
