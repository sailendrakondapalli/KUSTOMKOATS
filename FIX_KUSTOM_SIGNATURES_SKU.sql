-- =============================================
-- Fix Kustom Signatures Products - Change GUN to KS
-- =============================================
-- This script updates all "Kustom Signatures" products
-- from GUN-### format to KS-### format
-- =============================================

-- Step 1: First, let's see what we're changing
SELECT 
  'BEFORE UPDATE' as status,
  p.id,
  p.name,
  p.custom_id as old_sku,
  p.display_product_id as old_product_id,
  s.name as subcategory
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.name ILIKE '%kustom%signature%'
  OR s.name ILIKE '%custom%signature%'
ORDER BY p.created_at;

-- Step 2: Update the subcategory code to KS (if not already set)
UPDATE subcategories
SET subcategory_code = 'KS'
WHERE name ILIKE '%kustom%signature%'
  OR name ILIKE '%custom%signature%';

-- Step 3: Update all products in Kustom Signatures subcategory
-- Renumber them based on creation order: KS-001, KS-002, KS-003, etc.
WITH ranked_products AS (
  SELECT 
    p.id,
    p.category,
    s.id as subcategory_id,
    s.name as subcategory_name,
    c.category_code,
    -- Rank products by creation date
    ROW_NUMBER() OVER (
      PARTITION BY s.id 
      ORDER BY p.created_at ASC
    ) as product_number
  FROM products p
  JOIN subcategories s ON p.subcategory_id = s.id
  JOIN categories c ON c.name = p.category
  WHERE s.name ILIKE '%kustom%signature%'
     OR s.name ILIKE '%custom%signature%'
)
UPDATE products p
SET 
  custom_id = 'KS-' || LPAD(rp.product_number::TEXT, 3, '0'),
  display_product_id = rp.category_code || '-KS-' || LPAD(rp.product_number::TEXT, 3, '0')
FROM ranked_products rp
WHERE p.id = rp.id;

-- Step 4: Verify the changes
SELECT 
  'AFTER UPDATE' as status,
  p.id,
  p.name,
  p.custom_id as new_sku,
  p.display_product_id as new_product_id,
  s.name as subcategory,
  p.created_at
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.name ILIKE '%kustom%signature%'
  OR s.name ILIKE '%custom%signature%'
ORDER BY p.created_at;

-- Step 5: Summary
SELECT 
  'SUMMARY' as info,
  COUNT(*) as total_products_updated,
  MIN(p.custom_id) as first_sku,
  MAX(p.custom_id) as last_sku
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.name ILIKE '%kustom%signature%'
  OR s.name ILIKE '%custom%signature%';

-- =============================================
-- NOTES:
-- =============================================
-- This script will:
-- 1. Set subcategory_code to 'KS' for Kustom Signatures
-- 2. Update all existing products from GUN-### to KS-###
-- 3. Renumber based on creation order (oldest = KS-001)
-- 4. Update Product IDs accordingly (XK-KS-001, XK-KS-002, etc.)
--
-- Example transformation:
-- GUN-007 → KS-001 (if it was the first created)
-- GUN-008 → KS-002 (if it was the second created)
-- XK-GUN-007 → XK-KS-001
-- XK-GUN-008 → XK-KS-002
--
-- New products will continue as KS-003, KS-004, etc.
-- =============================================
