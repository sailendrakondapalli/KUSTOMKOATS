-- Update subcategory codes for auto SKU generation
-- These codes will be used as prefixes in product SKUs

-- Kustom Signature
UPDATE subcategories 
SET subcategory_code = 'KS' 
WHERE name ILIKE '%Kustom Signature%' OR name ILIKE '%Kustom Sigunatures%';

-- Real Candy
UPDATE subcategories 
SET subcategory_code = 'RC' 
WHERE name ILIKE '%Real Candy%';

-- Mono X
UPDATE subcategories 
SET subcategory_code = 'MX' 
WHERE name ILIKE '%Mono%X%' OR name ILIKE '%MONO-X%';

-- Metal X
UPDATE subcategories 
SET subcategory_code = 'ML' 
WHERE name ILIKE '%Metal%X%' OR name ILIKE '%METAL-X%';

-- Prism X
UPDATE subcategories 
SET subcategory_code = 'PX' 
WHERE name ILIKE '%Prism%X%' OR name ILIKE '%PRISM-X%';

-- Carbon X
UPDATE subcategories 
SET subcategory_code = 'CX' 
WHERE name ILIKE '%Carbon%X%' OR name ILIKE '%CARBON-X%';

-- Shift X
UPDATE subcategories 
SET subcategory_code = 'SX' 
WHERE name ILIKE '%Shift%X%' OR name ILIKE '%SHIFT-X%';

-- OEM X
UPDATE subcategories 
SET subcategory_code = 'OX' 
WHERE name ILIKE '%OEM%X%' OR name ILIKE '%OEM-X%';

-- Hyper X
UPDATE subcategories 
SET subcategory_code = 'HX' 
WHERE name ILIKE '%Hyper%X%' OR name ILIKE '%HYPER-X%';

-- Verify the updates
SELECT id, name, subcategory_code, category_id 
FROM subcategories 
WHERE subcategory_code IS NOT NULL
ORDER BY subcategory_code;
