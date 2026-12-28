-- =============================================
-- Migrate Existing Products - Auto-Generate SKU & Product IDs
-- =============================================
-- This script updates ALL existing products with proper SKU and Product IDs
-- based on their subcategory, category, and creation order
-- 
-- IMPORTANT: Run this AFTER setting up category and subcategory codes!
-- =============================================

-- Step 1: Verify category and subcategory codes are set
SELECT 
  'CATEGORY CODES CHECK' as check_type,
  COUNT(*) as total_categories,
  COUNT(category_code) as categories_with_codes
FROM categories;

SELECT 
  'SUBCATEGORY CODES CHECK' as check_type,
  COUNT(*) as total_subcategories,
  COUNT(subcategory_code) as subcategories_with_codes
FROM subcategories;

-- If the above shows missing codes, STOP and run SETUP_CATEGORY_CODES.sql and SETUP_SUBCATEGORY_CODES.sql first!

-- =============================================
-- Step 2: Create a temporary function to generate SKU codes from names
-- =============================================
CREATE OR REPLACE FUNCTION generate_code_from_name(name_text TEXT)
RETURNS TEXT AS $$
DECLARE
  words TEXT[];
  code TEXT;
BEGIN
  -- Split name by spaces and take first letter of each word
  words := string_to_array(UPPER(name_text), ' ');
  
  IF array_length(words, 1) = 1 THEN
    -- Single word: take first 2-3 characters
    code := SUBSTRING(words[1], 1, 3);
  ELSE
    -- Multiple words: take first letter of each
    code := '';
    FOR i IN 1..LEAST(array_length(words, 1), 5) LOOP
      code := code || SUBSTRING(words[i], 1, 1);
    END LOOP;
  END IF;
  
  RETURN code;
END;
$$ LANGUAGE plpgsql;

-- =============================================
-- Step 3: Update Products with Subcategories
-- =============================================
-- This handles products that have a subcategory assigned

WITH ranked_products AS (
  SELECT 
    p.id,
    p.category,
    p.subcategory_id,
    s.name as subcategory_name,
    s.subcategory_code,
    c.category_code,
    -- Generate subcategory code if missing
    COALESCE(
      s.subcategory_code, 
      generate_code_from_name(s.name)
    ) as effective_subcat_code,
    -- Rank products by creation date within each subcategory
    ROW_NUMBER() OVER (
      PARTITION BY p.subcategory_id 
      ORDER BY p.created_at ASC
    ) as product_number
  FROM products p
  LEFT JOIN subcategories s ON p.subcategory_id = s.id
  LEFT JOIN categories c ON c.name = p.category
  WHERE p.subcategory_id IS NOT NULL
)
UPDATE products p
SET 
  custom_id = rp.effective_subcat_code || '-' || LPAD(rp.product_number::TEXT, 3, '0'),
  display_product_id = rp.category_code || '-' || rp.effective_subcat_code || '-' || LPAD(rp.product_number::TEXT, 3, '0')
FROM ranked_products rp
WHERE p.id = rp.id
  AND rp.category_code IS NOT NULL;

-- =============================================
-- Step 4: Update Products WITHOUT Subcategories
-- =============================================
-- This handles products that only have a category (no subcategory)

WITH ranked_products AS (
  SELECT 
    p.id,
    p.category,
    c.category_code,
    -- Rank products by creation date within each category (no subcategory)
    ROW_NUMBER() OVER (
      PARTITION BY p.category, (p.subcategory_id IS NULL)
      ORDER BY p.created_at ASC
    ) as product_number
  FROM products p
  LEFT JOIN categories c ON c.name = p.category
  WHERE p.subcategory_id IS NULL
    AND c.category_code IS NOT NULL
)
UPDATE products p
SET 
  custom_id = rp.category_code || '-' || LPAD(rp.product_number::TEXT, 3, '0'),
  display_product_id = rp.category_code || '-' || rp.category_code || '-' || LPAD(rp.product_number::TEXT, 3, '0')
FROM ranked_products rp
WHERE p.id = rp.id;

-- =============================================
-- Step 5: Handle Products with Missing Category Codes
-- =============================================
-- This generates codes for any products where category doesn't have a code set

WITH products_needing_codes AS (
  SELECT 
    p.id,
    p.category,
    generate_code_from_name(p.category) as generated_cat_code,
    ROW_NUMBER() OVER (
      PARTITION BY p.category, p.subcategory_id
      ORDER BY p.created_at ASC
    ) as product_number
  FROM products p
  LEFT JOIN categories c ON c.name = p.category
  WHERE c.category_code IS NULL
    OR c.id IS NULL
)
UPDATE products p
SET 
  custom_id = pnc.generated_cat_code || '-' || LPAD(pnc.product_number::TEXT, 3, '0'),
  display_product_id = pnc.generated_cat_code || '-' || pnc.generated_cat_code || '-' || LPAD(pnc.product_number::TEXT, 3, '0')
FROM products_needing_codes pnc
WHERE p.id = pnc.id;

-- =============================================
-- Step 6: Verification - Check the results
-- =============================================

-- Check products by subcategory
SELECT 
  c.name as category,
  s.name as subcategory,
  s.subcategory_code,
  COUNT(p.id) as product_count,
  MIN(p.custom_id) as first_sku,
  MAX(p.custom_id) as last_sku,
  MIN(p.display_product_id) as first_product_id,
  MAX(p.display_product_id) as last_product_id
FROM products p
LEFT JOIN subcategories s ON p.subcategory_id = s.id
LEFT JOIN categories c ON c.name = p.category
WHERE p.subcategory_id IS NOT NULL
GROUP BY c.name, s.name, s.subcategory_code
ORDER BY c.name, s.name;

-- Check products without subcategory
SELECT 
  c.name as category,
  c.category_code,
  'No Subcategory' as subcategory,
  COUNT(p.id) as product_count,
  MIN(p.custom_id) as first_sku,
  MAX(p.custom_id) as last_sku,
  MIN(p.display_product_id) as first_product_id,
  MAX(p.display_product_id) as last_product_id
FROM products p
LEFT JOIN categories c ON c.name = p.category
WHERE p.subcategory_id IS NULL
GROUP BY c.name, c.category_code
ORDER BY c.name;

-- Check for any products that still don't have SKU/Product ID
SELECT 
  id,
  name,
  category,
  custom_id,
  display_product_id,
  CASE 
    WHEN custom_id IS NULL THEN '❌ Missing SKU'
    WHEN display_product_id IS NULL THEN '❌ Missing Product ID'
    ELSE '✓ OK'
  END as status
FROM products
WHERE custom_id IS NULL OR display_product_id IS NULL;

-- Summary statistics
SELECT 
  COUNT(*) as total_products,
  COUNT(custom_id) as products_with_sku,
  COUNT(display_product_id) as products_with_product_id,
  COUNT(*) - COUNT(custom_id) as missing_sku,
  COUNT(*) - COUNT(display_product_id) as missing_product_id
FROM products;

-- =============================================
-- Step 7: Drop the temporary function
-- =============================================
DROP FUNCTION IF EXISTS generate_code_from_name(TEXT);

-- =============================================
-- NOTES:
-- =============================================
-- 
-- What this script does:
-- 1. Updates ALL existing products with proper SKU format (CODE-###)
-- 2. Updates ALL existing products with proper Product ID (CATEGORY-SKU)
-- 3. Maintains creation order (001, 002, 003 based on when products were added)
-- 4. Groups products by subcategory (or category if no subcategory)
-- 5. Handles products with missing category/subcategory codes
-- 
-- Examples of generated IDs:
-- - Real Candy products: RC-001, RC-002, RC-003 → XK-RC-001, XK-RC-002, XK-RC-003
-- - MONO-X products: MX-001, MX-002 → XK-MX-001, XK-MX-002
-- - Products without subcategory: XK-001, XK-002 → XK-XK-001, XK-XK-002
-- 
-- IMPORTANT:
-- - This will OVERWRITE existing custom_id and display_product_id values
-- - Make a backup before running if you need to preserve current IDs
-- - Run category and subcategory code setup scripts FIRST
-- - This is a ONE-TIME migration script
-- 
-- After running:
-- - All existing products will have proper format
-- - New products will continue to auto-generate correctly
-- - Product numbers are based on creation order, not random
-- =============================================
