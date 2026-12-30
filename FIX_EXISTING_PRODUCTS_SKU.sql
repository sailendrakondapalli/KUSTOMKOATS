-- =====================================================
-- FIX EXISTING PRODUCTS SKU AND PRODUCT ID
-- =====================================================
-- This script updates existing products to use the new
-- subcategory code system for SKUs and Product IDs
-- =====================================================

-- STEP 1: First, ensure all subcategory codes are set
-- (Run UPDATE_SUBCATEGORY_CODES.sql first if not done)

-- STEP 2: Backup existing data (view current state)
SELECT 
    id,
    name,
    custom_id as old_sku,
    product_id as old_product_id,
    category,
    subcategory_id,
    s.name as subcategory_name,
    s.subcategory_code
FROM products p
LEFT JOIN subcategories s ON p.subcategory_id = s.id
ORDER BY p.category, s.subcategory_code, p.name;

-- STEP 3: Create a temporary function to generate new SKUs
-- This generates sequential SKUs per subcategory
CREATE OR REPLACE FUNCTION generate_new_sku(p_subcategory_id UUID, p_category TEXT)
RETURNS TEXT AS $$
DECLARE
    v_code TEXT;
    v_count INTEGER;
    v_new_sku TEXT;
BEGIN
    -- Get the subcategory code or category code
    IF p_subcategory_id IS NOT NULL THEN
        SELECT subcategory_code INTO v_code 
        FROM subcategories 
        WHERE id = p_subcategory_id;
    ELSE
        -- Fallback to category code for products without subcategory
        SELECT category_code INTO v_code 
        FROM categories 
        WHERE name = p_category;
    END IF;
    
    IF v_code IS NULL THEN
        RETURN NULL;
    END IF;
    
    -- Count existing products with this code (for sequential numbering)
    IF p_subcategory_id IS NOT NULL THEN
        SELECT COUNT(*) INTO v_count 
        FROM products 
        WHERE subcategory_id = p_subcategory_id;
    ELSE
        SELECT COUNT(*) INTO v_count 
        FROM products 
        WHERE category = p_category AND subcategory_id IS NULL;
    END IF;
    
    -- Generate new SKU with format: CODE-NNN
    v_new_sku := v_code || '-' || LPAD((v_count + 1)::TEXT, 3, '0');
    
    RETURN v_new_sku;
END;
$$ LANGUAGE plpgsql;

-- STEP 4: Preview the changes (DO NOT RUN UPDATE YET - Review first!)
WITH numbered_products AS (
    SELECT 
        p.id,
        p.name,
        p.custom_id as old_sku,
        p.product_id as old_product_id,
        p.category,
        p.subcategory_id,
        s.name as subcategory_name,
        s.subcategory_code,
        c.category_code,
        -- Generate new sequential number per subcategory
        ROW_NUMBER() OVER (
            PARTITION BY COALESCE(p.subcategory_id::TEXT, p.category) 
            ORDER BY p.created_at NULLS LAST, p.id
        ) as seq_num
    FROM products p
    LEFT JOIN subcategories s ON p.subcategory_id = s.id
    LEFT JOIN categories c ON p.category = c.name
)
SELECT 
    id,
    name,
    old_sku,
    old_product_id,
    category,
    subcategory_name,
    -- New SKU: Use subcategory_code or category_code
    COALESCE(subcategory_code, category_code) || '-' || LPAD(seq_num::TEXT, 3, '0') as new_sku,
    -- New Product ID: category_code + SKU
    category_code || '-' || COALESCE(subcategory_code, category_code) || '-' || LPAD(seq_num::TEXT, 3, '0') as new_product_id
FROM numbered_products
ORDER BY category, subcategory_code, seq_num;

-- =====================================================
-- STEP 5: ACTUAL UPDATE - Run this after reviewing above preview
-- =====================================================
-- WARNING: This will UPDATE existing products!
-- Make sure to review the preview results first
-- =====================================================

-- Update SKU (custom_id) and Product ID for all products
WITH numbered_products AS (
    SELECT 
        p.id,
        p.category,
        p.subcategory_id,
        s.subcategory_code,
        c.category_code,
        ROW_NUMBER() OVER (
            PARTITION BY COALESCE(p.subcategory_id::TEXT, p.category) 
            ORDER BY p.created_at NULLS LAST, p.id
        ) as seq_num
    FROM products p
    LEFT JOIN subcategories s ON p.subcategory_id = s.id
    LEFT JOIN categories c ON p.category = c.name
)
UPDATE products p
SET 
    custom_id = COALESCE(np.subcategory_code, np.category_code) || '-' || LPAD(np.seq_num::TEXT, 3, '0'),
    product_id = np.category_code || '-' || COALESCE(np.subcategory_code, np.category_code) || '-' || LPAD(np.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM numbered_products np
WHERE p.id = np.id
  AND np.subcategory_code IS NOT NULL; -- Only update products with valid subcategory codes

-- Update products without subcategory (using category code only)
WITH numbered_products AS (
    SELECT 
        p.id,
        p.category,
        c.category_code,
        ROW_NUMBER() OVER (
            PARTITION BY p.category 
            ORDER BY p.created_at NULLS LAST, p.id
        ) as seq_num
    FROM products p
    LEFT JOIN categories c ON p.category = c.name
    WHERE p.subcategory_id IS NULL
)
UPDATE products p
SET 
    custom_id = np.category_code || '-' || LPAD(np.seq_num::TEXT, 3, '0'),
    product_id = np.category_code || '-' || LPAD(np.seq_num::TEXT, 3, '0'),
    updated_at = NOW()
FROM numbered_products np
WHERE p.id = np.id
  AND np.category_code IS NOT NULL;

-- =====================================================
-- STEP 6: Verify the updates
-- =====================================================
SELECT 
    p.id,
    p.name,
    p.custom_id as new_sku,
    p.product_id as new_product_id,
    p.category,
    s.name as subcategory_name,
    s.subcategory_code,
    c.category_code
FROM products p
LEFT JOIN subcategories s ON p.subcategory_id = s.id
LEFT JOIN categories c ON p.category = c.name
ORDER BY p.category, s.subcategory_code, p.custom_id;

-- =====================================================
-- STEP 7: Check for any products that still need fixing
-- =====================================================
SELECT 
    p.id,
    p.name,
    p.custom_id,
    p.product_id,
    p.category,
    p.subcategory_id
FROM products p
WHERE p.custom_id IS NULL 
   OR p.product_id IS NULL 
   OR p.custom_id NOT LIKE '%-%'
   OR p.product_id NOT LIKE '%-%'
ORDER BY p.category, p.name;

-- =====================================================
-- STEP 8: Clean up temporary function
-- =====================================================
DROP FUNCTION IF EXISTS generate_new_sku(UUID, TEXT);

-- =====================================================
-- SUMMARY STATISTICS
-- =====================================================
SELECT 
    p.category,
    s.subcategory_code,
    COUNT(*) as product_count,
    MIN(p.custom_id) as first_sku,
    MAX(p.custom_id) as last_sku
FROM products p
LEFT JOIN subcategories s ON p.subcategory_id = s.id
GROUP BY p.category, s.subcategory_code
ORDER BY p.category, s.subcategory_code;
