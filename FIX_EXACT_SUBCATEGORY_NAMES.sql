-- Fix subcategories by EXACT name match
-- This is more precise than ILIKE pattern matching

-- First, see exact names
SELECT id, name, subcategory_code
FROM subcategories
ORDER BY name;

-- Then update by exact name (adjust names based on what you see above)

-- If you see "PRISM-X" exactly:
UPDATE subcategories SET subcategory_code = 'PX' WHERE name = 'PRISM-X';

-- If you see "Prism X" exactly:
UPDATE subcategories SET subcategory_code = 'PX' WHERE name = 'Prism X';

-- If you see "MONO-X" exactly:
UPDATE subcategories SET subcategory_code = 'MX' WHERE name = 'MONO-X';

-- If you see "Mono X" exactly:
UPDATE subcategories SET subcategory_code = 'MX' WHERE name = 'Mono X';

-- If you see "METAL-X" exactly:
UPDATE subcategories SET subcategory_code = 'ML' WHERE name = 'METAL-X';

-- If you see "Metal X" exactly:
UPDATE subcategories SET subcategory_code = 'ML' WHERE name = 'Metal X';

-- If you see "HYPER-X" exactly:
UPDATE subcategories SET subcategory_code = 'HX' WHERE name = 'HYPER-X';

-- If you see "Hyper X" exactly:
UPDATE subcategories SET subcategory_code = 'HX' WHERE name = 'Hyper X';

-- Verify after update
SELECT name, subcategory_code
FROM subcategories
WHERE name IN ('PRISM-X', 'Prism X', 'MONO-X', 'Mono X', 'METAL-X', 'Metal X', 'HYPER-X', 'Hyper X')
ORDER BY name;
