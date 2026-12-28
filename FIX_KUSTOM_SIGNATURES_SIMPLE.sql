-- =============================================
-- Simple Fix: Change GUN to KS for Kustom Signatures
-- =============================================

-- Step 1: Update subcategory code
UPDATE subcategories
SET subcategory_code = 'KS'
WHERE name = 'Kustom Sigunatures';

-- Step 2: Get the subcategory ID
SELECT id, name, subcategory_code 
FROM subcategories 
WHERE name = 'Kustom Sigunatures';

-- Step 3: Update all products - Replace GUN with KS in SKU and Product ID
UPDATE products
SET 
  custom_id = REPLACE(custom_id, 'GUN', 'KS'),
  display_product_id = REPLACE(display_product_id, 'GUN', 'KS')
WHERE subcategory_id = (
  SELECT id FROM subcategories WHERE name = 'Kustom Sigunatures'
)
AND (custom_id LIKE 'GUN-%' OR display_product_id LIKE '%GUN-%');

-- Step 4: Verify the changes
SELECT 
  name,
  custom_id as sku,
  display_product_id as product_id,
  category
FROM products
WHERE subcategory_id = (
  SELECT id FROM subcategories WHERE name = 'Kustom Sigunatures'
)
ORDER BY custom_id;

-- =============================================
-- This will change:
-- GUN-003 → KS-003
-- GUN-004 → KS-004
-- XK-GUN-003 → XK-KS-003
-- XK-GUN-004 → XK-KS-004
-- =============================================
