-- =============================================
-- Check and Fix All Subcategory Codes
-- =============================================
-- This script checks all subcategories and their products
-- to ensure codes match the subcategory names properly
-- =============================================

-- Step 1: Check current subcategory codes and products
SELECT 
  s.name as subcategory_name,
  s.subcategory_code as current_code,
  COUNT(p.id) as product_count,
  MIN(p.custom_id) as first_product_sku,
  MAX(p.custom_id) as last_product_sku,
  -- Suggested code based on name
  CASE 
    WHEN s.name ILIKE '%kustom%signature%' OR s.name ILIKE '%custom%signature%' THEN 'KS'
    WHEN s.name ILIKE '%hyper%x%' THEN 'HX'
    WHEN s.name ILIKE '%mono%x%' THEN 'MX'
    WHEN s.name ILIKE '%real%candy%' THEN 'RC'
    WHEN s.name ILIKE '%chrome%' THEN 'CR'
    WHEN s.name ILIKE '%pearl%' THEN 'PR'
    WHEN s.name ILIKE '%chameleon%' THEN 'CL'
    WHEN s.name ILIKE '%metallic%' OR s.name ILIKE '%metal%x%' THEN 'MT'
    WHEN s.name ILIKE '%flip%' THEN 'FL'
    WHEN s.name ILIKE '%ppf%' OR s.name ILIKE '%protection%' THEN 'PPF'
    WHEN s.name ILIKE '%vinyl%' THEN 'VW'
    WHEN s.name ILIKE '%wrap%' THEN 'WW'
    WHEN s.name ILIKE '%tool%' THEN 'TOOL'
    WHEN s.name ILIKE '%gun%' OR s.name ILIKE '%spray%' THEN 'GUN'
    WHEN s.name ILIKE '%tape%' THEN 'TAPE'
    WHEN s.name ILIKE '%gear%' OR s.name ILIKE '%protective%' THEN 'GEAR'
    ELSE NULL
  END as suggested_code,
  CASE 
    WHEN s.subcategory_code IS NULL THEN '⚠️ No code set'
    WHEN s.name ILIKE '%kustom%signature%' AND s.subcategory_code != 'KS' THEN '❌ Wrong code (should be KS)'
    WHEN s.name ILIKE '%custom%signature%' AND s.subcategory_code != 'KS' THEN '❌ Wrong code (should be KS)'
    ELSE '✓ OK'
  END as status
FROM subcategories s
LEFT JOIN products p ON p.subcategory_id = s.id
GROUP BY s.id, s.name, s.subcategory_code
ORDER BY s.name;

-- Step 2: Check products that might have wrong SKU prefixes
SELECT 
  s.name as subcategory,
  s.subcategory_code as subcat_code,
  p.name as product_name,
  p.custom_id as current_sku,
  SUBSTRING(p.custom_id FROM 1 FOR POSITION('-' IN p.custom_id)-1) as sku_prefix,
  CASE 
    WHEN p.custom_id NOT LIKE s.subcategory_code || '-%' THEN '❌ Mismatch'
    ELSE '✓ OK'
  END as status
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.subcategory_code IS NOT NULL
  AND p.custom_id IS NOT NULL
  AND p.custom_id LIKE '%-%'
ORDER BY s.name, p.created_at;

-- Step 3: List all products in Kustom Signatures specifically
SELECT 
  'KUSTOM SIGNATURES PRODUCTS' as section,
  p.name,
  p.custom_id as sku,
  p.display_product_id as product_id,
  p.created_at,
  CASE 
    WHEN p.custom_id LIKE 'GUN-%' THEN '❌ Uses GUN (should be KS)'
    WHEN p.custom_id LIKE 'KS-%' THEN '✓ Correct (KS)'
    ELSE '⚠️ Other format'
  END as status
FROM products p
JOIN subcategories s ON p.subcategory_id = s.id
WHERE s.name ILIKE '%kustom%signature%'
   OR s.name ILIKE '%custom%signature%'
ORDER BY p.created_at;

-- =============================================
-- RECOMMENDED ACTIONS:
-- =============================================
-- 
-- 1. If Kustom Signatures shows GUN products:
--    Run: FIX_KUSTOM_SIGNATURES_SKU.sql
--
-- 2. If other subcategories have wrong codes:
--    Update them manually:
--    UPDATE subcategories SET subcategory_code = 'CORRECT_CODE' WHERE name = 'Subcategory Name';
--
-- 3. After fixing codes, run:
--    MIGRATE_EXISTING_PRODUCTS.sql (to update all product SKUs)
--
-- =============================================

-- Step 4: Generate fix statements for common issues
SELECT 
  '-- Fix ' || s.name as fix_comment,
  'UPDATE subcategories SET subcategory_code = ''' || 
  CASE 
    WHEN s.name ILIKE '%kustom%signature%' OR s.name ILIKE '%custom%signature%' THEN 'KS'
    WHEN s.name ILIKE '%hyper%x%' THEN 'HX'
    WHEN s.name ILIKE '%mono%x%' THEN 'MX'
    WHEN s.name ILIKE '%metal%' THEN 'MT'
    ELSE COALESCE(s.subcategory_code, 'FIX_ME')
  END || 
  ''' WHERE id = ''' || s.id || ''';' as fix_statement
FROM subcategories s
WHERE s.subcategory_code IS NULL 
   OR (s.name ILIKE '%kustom%signature%' AND s.subcategory_code != 'KS')
   OR (s.name ILIKE '%custom%signature%' AND s.subcategory_code != 'KS');

