-- =====================================================
-- FIX SKU FOR PRISM X AND SHIFT X ONLY
-- =====================================================
-- This script updates only Prism X (PX) and Shift X (SX) products
-- =====================================================

-- =====================================================
-- STEP 1: View current Prism X and Shift X products
-- =====================================================
SELECT 
    p.id,
    p.name,
    p.custom_id as current_sku,
    p.display_product_id as current_product_id,
    p.category,
    s.name as subcategory_name,
    s.subcategory_code,
    c.category_code
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
JOIN categories c ON p.category = c.name
WHERE s.subcategory_code IN ('PX', 'SX')
ORDER BY s.subcategory_code, p.created_at, p.name;

-- =====================================================
-- STEP 2: Preview NEW SKUs for Prism X and Shift X
-- =====================================================
WITH numbered_products AS (
    SELECT 
        p.id,
        p.name,
        p.custom_id as old_sku,
        p.display_product_id as old_product_id,
        s.name as subcategory_name,
        s.subcategory_code,
        c.category_code,
        ROW_NUMBER() OVER (
            PARTITION BY p.subcategory_id 
            ORDER BY p.created_at, p.id
        ) as seq_num
    FROM products p
    JOIN subcategories s ON p.subcategory_id = s.id
    JOIN categories c ON p.category = c.name
    WHERE s.subcategory_code IN ('PX', 'SX')
)
SELECT 
    name,
    old_sku,
    old_product_id,
    subcategory_name,
    subcategory_code,
    subcategory_code || '-' || LPAD(seq_num::TEXT, 3, '0') as new_sku,
    category_code || '-' || subcategory_code || '-' || LPAD(seq_num::TEXT, 3, '0') as new_product_id
FROM numbered_products
ORDER BY subcategory_code, seq_num;

-- =====================================================
-- STEP 3: Update Prism X products (PX)
-- =====================================================
WITH px_products AS (
    SELECT 
        p.id,
        c.category_code,
        ROW_NUMBER() OVER (ORDER BY p.created_at, p.id) as seq_num
    FROM products p
    JOIN subcategories s ON p.subcategory_id = s.id
    JOIN categories c ON p.category = c.name
    WHERE s.subcategory_code = 'PX'
)
UPDATE products p
SET 
    custom_id = 'PX-' || LPAD(px.seq_num::TEXT, 3, '0'),
    display_product_id = px.category_code || '-PX-' || LPAD(px.seq_num::TEXT, 3, '0')
FROM px_products px
WHERE p.id = px.id;

-- Verify Prism X updates
SELECT 
    p.name, 
    p.custom_id, 
    p.display_product_id,
    s.name as subcategory
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.subcategory_code = 'PX'
ORDER BY p.custom_id;

-- =====================================================
-- STEP 4: Update Shift X products (SX)
-- =====================================================
WITH sx_products AS (
    SELECT 
        p.id,
        c.category_code,
        ROW_NUMBER() OVER (ORDER BY p.created_at, p.id) as seq_num
    FROM products p
    JOIN subcategories s ON p.subcategory_id = s.id
    JOIN categories c ON p.category = c.name
    WHERE s.subcategory_code = 'SX'
)
UPDATE products p
SET 
    custom_id = 'SX-' || LPAD(sx.seq_num::TEXT, 3, '0'),
    display_product_id = sx.category_code || '-SX-' || LPAD(sx.seq_num::TEXT, 3, '0')
FROM sx_products sx
WHERE p.id = sx.id;

-- Verify Shift X updates
SELECT 
    p.name, 
    p.custom_id, 
    p.display_product_id,
    s.name as subcategory
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.subcategory_code = 'SX'
ORDER BY p.custom_id;

-- =====================================================
-- STEP 5: Final verification - Both Prism X and Shift X
-- =====================================================
SELECT 
    s.subcategory_code,
    s.name as subcategory_name,
    COUNT(p.id) as total_products,
    MIN(p.custom_id) as first_sku,
    MAX(p.custom_id) as last_sku,
    string_agg(p.custom_id, ', ' ORDER BY p.custom_id) as all_skus
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.subcategory_code IN ('PX', 'SX')
GROUP BY s.subcategory_code, s.name
ORDER BY s.subcategory_code;

-- =====================================================
-- STEP 6: Check if any Prism X or Shift X have issues
-- =====================================================
SELECT 
    p.id,
    p.name,
    p.custom_id,
    p.display_product_id,
    s.name as subcategory
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.subcategory_code IN ('PX', 'SX')
  AND (p.custom_id IS NULL 
       OR p.custom_id = ''
       OR p.display_product_id IS NULL
       OR p.display_product_id = '')
ORDER BY s.subcategory_code, p.name;

-- =====================================================
-- EXECUTION GUIDE
-- =====================================================
/*
1. Run STEP 1 - See current Prism X and Shift X products
2. Run STEP 2 - Preview what changes will be made
3. Review the preview carefully
4. Run STEP 3 - Update Prism X products
5. Run STEP 4 - Update Shift X products
6. Run STEP 5 - Verify all updates
7. Run STEP 6 - Check for any issues

Expected Results:
- Prism X: PX-001, PX-002, PX-003... (SKU)
- Prism X: XK-PX-001, XK-PX-002... (Product ID)
- Shift X: SX-001, SX-002, SX-003... (SKU)
- Shift X: XK-SX-001, XK-SX-002... (Product ID)
*/
