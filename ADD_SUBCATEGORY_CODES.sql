-- =============================================
-- Add Subcategory Codes for Auto SKU Generation
-- =============================================
-- This script adds subcategory_code column to subcategories table
-- SKU will auto-generate as: SUBCATEGORY_CODE-###
-- Product ID will be: CATEGORY_CODE-SUBCATEGORY_CODE-###
-- Example: XK-RC-001 (Xtreme Kolors - Real Candy - 001)

-- Add subcategory_code column to subcategories table
ALTER TABLE subcategories 
ADD COLUMN IF NOT EXISTS subcategory_code VARCHAR(10);

-- Add comment explaining the column
COMMENT ON COLUMN subcategories.subcategory_code IS 'Short code for subcategory used in SKU generation (e.g., RC for Real Candy)';

-- Note: We don't add UNIQUE constraint because multiple categories might have same subcategory names
-- The uniqueness will be enforced at the (category_id, subcategory_code) level in the application

-- =============================================
-- Example Subcategory Codes for Xtreme Kolorz
-- =============================================
-- You'll need to set these codes manually based on your actual subcategories
-- Run this query first to see your subcategories:

SELECT s.id, c.name as category, s.name as subcategory, s.slug
FROM subcategories s
JOIN categories c ON s.category_id = c.id
ORDER BY c.name, s.sort_order;

-- Then update each subcategory with appropriate codes:
-- Examples (uncomment and modify based on your actual data):

-- Xtreme Kolorz subcategories:
-- UPDATE subcategories SET subcategory_code = 'RC' WHERE name = 'Real Candy' AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz');
-- UPDATE subcategories SET subcategory_code = 'HX' WHERE name = 'Hyper-X' AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz');
-- UPDATE subcategories SET subcategory_code = 'MX' WHERE name = 'MONO-X' AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz');
-- UPDATE subcategories SET subcategory_code = 'CR' WHERE name = 'Chrome' AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz');
-- UPDATE subcategories SET subcategory_code = 'PR' WHERE name = 'Pearl' AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Kolorz');

-- Xtreme Wrap subcategories:
-- UPDATE subcategories SET subcategory_code = 'PPF' WHERE name LIKE '%PPF%' AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Wrap');
-- UPDATE subcategories SET subcategory_code = 'VW' WHERE name LIKE '%Vinyl%' AND category_id = (SELECT id FROM categories WHERE name = 'Xtreme Wrap');

-- Accessories subcategories:
-- UPDATE subcategories SET subcategory_code = 'TOOL' WHERE name LIKE '%Tool%' AND category_id = (SELECT id FROM categories WHERE name = 'Accessories');
-- UPDATE subcategories SET subcategory_code = 'GUN' WHERE name LIKE '%Gun%' AND category_id = (SELECT id FROM categories WHERE name = 'Accessories');

-- Verify the updates
SELECT 
  c.name as category,
  c.category_code,
  s.name as subcategory,
  s.subcategory_code,
  s.slug
FROM subcategories s
JOIN categories c ON s.category_id = c.id
ORDER BY c.name, s.sort_order;

-- =============================================
-- How Auto-SKU Generation Will Work:
-- =============================================
-- 1. Admin selects category (e.g., Xtreme Kolorz)
-- 2. Admin selects subcategory (e.g., Real Candy with code RC)
-- 3. System counts existing products in that subcategory
-- 4. System generates SKU: RC-001, RC-002, RC-003, etc.
-- 5. System generates Product ID: XK-RC-001, XK-RC-002, etc.
--
-- If no subcategory is selected:
-- 1. System uses category code only
-- 2. System counts products in that category (no subcategory)
-- 3. System generates SKU: XK-001, XK-002, etc.
-- 4. Product ID will be: XK-XK-001 (or we can simplify to XK-001)
-- =============================================
