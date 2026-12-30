-- =====================================================
-- SIMPLE FIX FOR EXISTING PRODUCTS SKU AND PRODUCT ID
-- =====================================================
-- Run these queries ONE BY ONE in order
-- Review results before proceeding to next step
-- =====================================================

-- =====================================================
-- STEP 1: View current state of products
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
LEFT JOIN subcategories s ON p.subcategory_id = s.id
LEFT JOIN categories c ON p.category = c.name
ORDER BY p.category, s.name, p.name;

-- =====================================================
-- STEP 2: Preview NEW SKUs (Don't run update yet!)
-- =====================================================
WITH numbered_products AS (
    SELECT 
        p.id,
        p.name,
        p.custom_id as old_sku,
        p.display_product_id as old_product_id,
        p.category,
        s.name as subcategory_name,
        s.subcategory_code,
        c.category_code,
        ROW_NUMBER() OVER (
            PARTITION BY p.subcategory_id 
            ORDER BY p.created_at, p.id
        ) as seq_num
    FROM products p
    LEFT JOIN subcategories s ON p.subcategory_id = s.id
    LEFT JOIN categories c ON p.category = c.name
    WHERE p.subcategory_id IS NOT NULL
)
SELECT 
    name,
    old_sku,
    old_product_id,
    subcategory_name,
    subcategory_code || '-' || LPAD(seq_num::TEXT, 3, '0') as new_sku,
    category_code || '-' || subcategory_code || '-' || LPAD(seq_num::TEXT, 3, '0') as new_product_id
FROM numbered_products
ORDER BY subcategory_code, seq_num;

-- =====================================================
-- STEP 3: Update Kustom Signature products (KS)
-- =====================================================
WITH ks_products AS (
    SELECT 
        p.id,
        c.category_code,
        ROW_NUMBER() OVER (ORDER BY p.created_at, p.id) as seq_num
    FROM products p
    JOIN subcategories s ON p.subcategory_id = s.id
    JOIN categories c ON p.category = c.name
    WHERE s.subcategory_code = 'KS'
)
UPDATE products p
SET 
    custom_id = 'KS-' || LPAD(ks.seq_num::TEXT, 3, '0'),
    display_product_id = ks.category_code || '-KS-' || LPAD(ks.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM ks_products ks
WHERE p.id = ks.id;

-- Verify Kustom Signature updates
SELECT name, custom_id, display_product_id 
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.subcategory_code = 'KS'
ORDER BY custom_id;

-- =====================================================
-- STEP 4: Update Real Candy products (RC)
-- =====================================================
WITH rc_products AS (
    SELECT 
        p.id,
        c.category_code,
        ROW_NUMBER() OVER (ORDER BY p.created_at, p.id) as seq_num
    FROM products p
    JOIN subcategories s ON p.subcategory_id = s.id
    JOIN categories c ON p.category = c.name
    WHERE s.subcategory_code = 'RC'
)
UPDATE products p
SET 
    custom_id = 'RC-' || LPAD(rc.seq_num::TEXT, 3, '0'),
    display_product_id = rc.category_code || '-RC-' || LPAD(rc.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM rc_products rc
WHERE p.id = rc.id;

-- Verify Real Candy updates
SELECT name, custom_id, display_product_id 
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.subcategory_code = 'RC'
ORDER BY custom_id;

-- =====================================================
-- STEP 5: Update Mono X products (MX)
-- =====================================================
WITH mx_products AS (
    SELECT 
        p.id,
        c.category_code,
        ROW_NUMBER() OVER (ORDER BY p.created_at, p.id) as seq_num
    FROM products p
    JOIN subcategories s ON p.subcategory_id = s.id
    JOIN categories c ON p.category = c.name
    WHERE s.subcategory_code = 'MX'
)
UPDATE products p
SET 
    custom_id = 'MX-' || LPAD(mx.seq_num::TEXT, 3, '0'),
    display_product_id = mx.category_code || '-MX-' || LPAD(mx.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM mx_products mx
WHERE p.id = mx.id;

-- =====================================================
-- STEP 6: Update Metal X products (ML)
-- =====================================================
WITH ml_products AS (
    SELECT 
        p.id,
        c.category_code,
        ROW_NUMBER() OVER (ORDER BY p.created_at, p.id) as seq_num
    FROM products p
    JOIN subcategories s ON p.subcategory_id = s.id
    JOIN categories c ON p.category = c.name
    WHERE s.subcategory_code = 'ML'
)
UPDATE products p
SET 
    custom_id = 'ML-' || LPAD(ml.seq_num::TEXT, 3, '0'),
    display_product_id = ml.category_code || '-ML-' || LPAD(ml.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM ml_products ml
WHERE p.id = ml.id;

-- =====================================================
-- STEP 7: Update Prism X products (PX)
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
    display_product_id = px.category_code || '-PX-' || LPAD(px.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM px_products px
WHERE p.id = px.id;

-- =====================================================
-- STEP 8: Update Carbon X products (CX)
-- =====================================================
WITH cx_products AS (
    SELECT 
        p.id,
        c.category_code,
        ROW_NUMBER() OVER (ORDER BY p.created_at, p.id) as seq_num
    FROM products p
    JOIN subcategories s ON p.subcategory_id = s.id
    JOIN categories c ON p.category = c.name
    WHERE s.subcategory_code = 'CX'
)
UPDATE products p
SET 
    custom_id = 'CX-' || LPAD(cx.seq_num::TEXT, 3, '0'),
    display_product_id = cx.category_code || '-CX-' || LPAD(cx.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM cx_products cx
WHERE p.id = cx.id;

-- =====================================================
-- STEP 9: Update Shift X products (SX)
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
    display_product_id = sx.category_code || '-SX-' || LPAD(sx.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM sx_products sx
WHERE p.id = sx.id;

-- =====================================================
-- STEP 10: Update OEM X products (OX)
-- =====================================================
WITH ox_products AS (
    SELECT 
        p.id,
        c.category_code,
        ROW_NUMBER() OVER (ORDER BY p.created_at, p.id) as seq_num
    FROM products p
    JOIN subcategories s ON p.subcategory_id = s.id
    JOIN categories c ON p.category = c.name
    WHERE s.subcategory_code = 'OX'
)
UPDATE products p
SET 
    custom_id = 'OX-' || LPAD(ox.seq_num::TEXT, 3, '0'),
    display_product_id = ox.category_code || '-OX-' || LPAD(ox.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM ox_products ox
WHERE p.id = ox.id;

-- =====================================================
-- STEP 11: Update Hyper X products (HX)
-- =====================================================
WITH hx_products AS (
    SELECT 
        p.id,
        c.category_code,
        ROW_NUMBER() OVER (ORDER BY p.created_at, p.id) as seq_num
    FROM products p
    JOIN subcategories s ON p.subcategory_id = s.id
    JOIN categories c ON p.category = c.name
    WHERE s.subcategory_code = 'HX'
)
UPDATE products p
SET 
    custom_id = 'HX-' || LPAD(hx.seq_num::TEXT, 3, '0'),
    display_product_id = hx.category_code || '-HX-' || LPAD(hx.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM hx_products hx
WHERE p.id = hx.id;

-- =====================================================
-- STEP 12: Final verification - Check all products
-- =====================================================
SELECT 
    p.category,
    s.name as subcategory,
    s.subcategory_code as code,
    COUNT(*) as total_products,
    MIN(p.custom_id) as first_sku,
    MAX(p.custom_id) as last_sku,
    string_agg(p.custom_id, ', ' ORDER BY p.custom_id) as all_skus
FROM products p
LEFT JOIN subcategories s ON p.subcategory_id = s.id
GROUP BY p.category, s.name, s.subcategory_code
ORDER BY p.category, s.subcategory_code;

-- =====================================================
-- STEP 13: Check for any products with missing/invalid SKUs
-- =====================================================
SELECT 
    p.id,
    p.name,
    p.custom_id,
    p.display_product_id,
    p.category,
    s.name as subcategory
FROM products p
LEFT JOIN subcategories s ON p.subcategory_id = s.id
WHERE p.custom_id IS NULL 
   OR p.custom_id = ''
   OR p.display_product_id IS NULL
   OR p.display_product_id = ''
ORDER BY p.category, s.name;

-- =====================================================
-- STEP 14: Show summary with examples
-- =====================================================
SELECT 
    s.subcategory_code,
    s.name as subcategory_name,
    c.category_code,
    COUNT(p.id) as product_count,
    string_agg(DISTINCT p.custom_id, ', ' ORDER BY p.custom_id LIMIT 5) as example_skus,
    string_agg(DISTINCT p.display_product_id, ', ' ORDER BY p.display_product_id LIMIT 5) as example_product_ids
FROM subcategories s
LEFT JOIN products p ON s.id = p.subcategory_id
LEFT JOIN categories c ON s.category_id = c.id
WHERE s.subcategory_code IS NOT NULL
GROUP BY s.subcategory_code, s.name, c.category_code
ORDER BY s.subcategory_code;
