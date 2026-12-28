-- =============================================
-- Setup Subcategory Codes for Auto SKU Generation
-- =============================================
-- This script adds subcategory_code column and sets codes for subcategories
-- SKU will auto-generate as: SUBCATEGORY_CODE-###
-- Product ID will be: CATEGORY_CODE-SUBCATEGORY_CODE-###
-- Example: XK-RC-001 (Xtreme Kolors - Real Candy - Product 001)

-- Step 1: Add subcategory_code column if it doesn't exist
ALTER TABLE subcategories 
ADD COLUMN IF NOT EXISTS subcategory_code VARCHAR(10);

-- Add comment explaining the column
COMMENT ON COLUMN subcategories.subcategory_code IS 'Short code for subcategory used in SKU generation (e.g., RC for Real Candy, HX for Hyper-X)';

-- Step 2: View all current subcategories to decide codes
SELECT 
  s.id,
  c.name as category,
  c.category_code,
  s.name as subcategory,
  s.subcategory_code,
  s.slug
FROM subcategories s
JOIN categories c ON s.category_id = c.id
ORDER BY c.name, s.sort_order;

-- =============================================
-- Step 3: Set subcategory codes
-- =============================================
-- IMPORTANT: Review the query results above and update these statements
-- based on your actual subcategory names!

-- Example codes for common subcategory names:
-- (Uncomment and modify based on your actual data)

-- Xtreme Kolorz subcategories:
UPDATE subcategories SET subcategory_code = 'RC' 
WHERE LOWER(name) LIKE '%real candy%' 
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'HX' 
WHERE LOWER(name) LIKE '%hyper-x%' OR LOWER(name) LIKE '%hyper x%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'MX' 
WHERE LOWER(name) LIKE '%mono-x%' OR LOWER(name) LIKE '%mono x%' OR LOWER(name) LIKE '%monox%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'CR' 
WHERE LOWER(name) LIKE '%chrome%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'PR' 
WHERE LOWER(name) LIKE '%pearl%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'CL' 
WHERE LOWER(name) LIKE '%chameleon%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'MT' 
WHERE LOWER(name) LIKE '%metallic%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'FL' 
WHERE LOWER(name) LIKE '%flip%' OR LOWER(name) LIKE '%color flip%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz' LIMIT 1);

-- Xtreme Wrap subcategories:
UPDATE subcategories SET subcategory_code = 'PPF' 
WHERE LOWER(name) LIKE '%ppf%' OR LOWER(name) LIKE '%protection%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Wrap' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'VW' 
WHERE LOWER(name) LIKE '%vinyl%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Wrap' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'CW' 
WHERE LOWER(name) LIKE '%chrome wrap%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Wrap' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'MW' 
WHERE LOWER(name) LIKE '%matte%'
AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Wrap' LIMIT 1);

-- Accessories subcategories:
UPDATE subcategories SET subcategory_code = 'TOOL' 
WHERE LOWER(name) LIKE '%tool%'
AND category_id = (SELECT id FROM categories WHERE name = 'Accessories' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'GUN' 
WHERE LOWER(name) LIKE '%gun%' OR LOWER(name) LIKE '%spray%'
AND category_id = (SELECT id FROM categories WHERE name = 'Accessories' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'GEAR' 
WHERE LOWER(name) LIKE '%protective%' OR LOWER(name) LIKE '%safety%' OR LOWER(name) LIKE '%gear%'
AND category_id = (SELECT id FROM categories WHERE name = 'Accessories' LIMIT 1);

UPDATE subcategories SET subcategory_code = 'TAPE' 
WHERE LOWER(name) LIKE '%tape%' OR LOWER(name) LIKE '%masking%'
AND category_id = (SELECT id FROM categories WHERE name = 'Accessories' LIMIT 1);

-- Step 4: Verify the updates
SELECT 
  c.name as category,
  c.category_code,
  s.name as subcategory,
  s.subcategory_code,
  s.slug,
  CASE 
    WHEN s.subcategory_code IS NOT NULL THEN '✓ Code Set'
    ELSE '⚠️ No Code'
  END as status
FROM subcategories s
JOIN categories c ON s.category_id = c.id
ORDER BY c.name, s.sort_order;

-- Step 5: Check for subcategories without codes
SELECT 
  c.name as category,
  s.name as subcategory,
  s.slug
FROM subcategories s
JOIN categories c ON s.category_id = c.id
WHERE s.subcategory_code IS NULL
ORDER BY c.name, s.name;

-- =============================================
-- How Auto-SKU Generation Works:
-- =============================================
-- 
-- Example 1: Subcategory with code
-- - Category: Xtreme Kolorz (XK)
-- - Subcategory: Real Candy (RC)
-- - Existing products: 2
-- - Generated SKU: RC-003
-- - Final Product ID: XK-RC-003
-- 
-- Example 2: No subcategory selected
-- - Category: Xtreme Kolorz (XK)
-- - Subcategory: (none)
-- - Existing products: 5
-- - Generated SKU: XK-006
-- - Final Product ID: XK-XK-006 (can be simplified to XK-006 in code)
-- 
-- =============================================
-- Manual Code Setting Template:
-- =============================================
-- If you need to set codes for specific subcategories manually:
-- 
-- UPDATE subcategories 
-- SET subcategory_code = 'YOUR_CODE' 
-- WHERE id = 'subcategory-uuid-here';
-- 
-- Or by name:
-- UPDATE subcategories 
-- SET subcategory_code = 'YOUR_CODE' 
-- WHERE name = 'Your Subcategory Name'
-- AND category_id = (SELECT id FROM categories WHERE name = 'Your Category');
-- 
-- =============================================

