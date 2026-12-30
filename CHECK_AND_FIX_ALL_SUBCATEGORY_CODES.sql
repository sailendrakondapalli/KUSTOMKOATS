-- =====================================================
-- CHECK AND FIX ALL SUBCATEGORY CODES
-- =====================================================

-- STEP 1: Check current subcategory codes
SELECT 
    id,
    name,
    subcategory_code,
    category_id
FROM subcategories
ORDER BY name;

-- STEP 2: Update ALL subcategory codes correctly
-- This will fix Prism X, Mono X, Metal X, Hyper X, etc.

-- Kustom Signature
UPDATE subcategories 
SET subcategory_code = 'KS' 
WHERE name ILIKE '%Kustom%Signature%' 
   OR name ILIKE '%Kustom%Sigunatures%'
   OR name = 'Kustom Signature'
   OR name = 'Kustom Sigunatures';

-- Real Candy
UPDATE subcategories 
SET subcategory_code = 'RC' 
WHERE name ILIKE '%Real%Candy%'
   OR name = 'Real Candy';

-- Mono X (MX not MON)
UPDATE subcategories 
SET subcategory_code = 'MX' 
WHERE name ILIKE '%Mono%'
   OR name ILIKE '%MONO-X%'
   OR name = 'MONO-X';

-- Metal X (ML not MET)
UPDATE subcategories 
SET subcategory_code = 'ML' 
WHERE name ILIKE '%Metal%'
   OR name ILIKE '%METAL-X%'
   OR name = 'METAL-X';

-- Prism X (PX not PRI)
UPDATE subcategories 
SET subcategory_code = 'PX' 
WHERE name ILIKE '%Prism%'
   OR name ILIKE '%PRISM-X%'
   OR name = 'PRISM-X';

-- Carbon X
UPDATE subcategories 
SET subcategory_code = 'CX' 
WHERE name ILIKE '%Carbon%'
   OR name ILIKE '%CARBON-X%'
   OR name = 'CARBON-X';

-- Shift X
UPDATE subcategories 
SET subcategory_code = 'SX' 
WHERE name ILIKE '%Shift%'
   OR name ILIKE '%SHIFT-X%'
   OR name = 'SHIFT-X';

-- OEM X (OX not OEM)
UPDATE subcategories 
SET subcategory_code = 'OX' 
WHERE name ILIKE '%OEM%'
   OR name ILIKE '%OEM-X%'
   OR name = 'OEM-X';

-- Hyper X (HX not HYP)
UPDATE subcategories 
SET subcategory_code = 'HX' 
WHERE name ILIKE '%Hyper%'
   OR name ILIKE '%HYPER-X%'
   OR name = 'HYPER-X';

-- STEP 3: Verify all updates
SELECT 
    id,
    name,
    subcategory_code,
    CASE 
        WHEN subcategory_code IN ('KS', 'RC', 'MX', 'ML', 'PX', 'CX', 'SX', 'OX', 'HX') THEN '✓ Correct'
        WHEN subcategory_code IS NULL THEN '✗ Missing'
        ELSE '⚠ Check manually'
    END as status
FROM subcategories
ORDER BY subcategory_code;

-- STEP 4: Show which subcategories still need codes
SELECT 
    id,
    name,
    subcategory_code,
    category_id
FROM subcategories
WHERE subcategory_code IS NULL
   OR subcategory_code NOT IN ('KS', 'RC', 'MX', 'ML', 'PX', 'CX', 'SX', 'OX', 'HX');

-- STEP 5: Check exact names (case-sensitive) to debug
SELECT DISTINCT name, subcategory_code
FROM subcategories
WHERE name LIKE '%X%'
   OR name LIKE '%Signature%'
   OR name LIKE '%Candy%'
ORDER BY name;
