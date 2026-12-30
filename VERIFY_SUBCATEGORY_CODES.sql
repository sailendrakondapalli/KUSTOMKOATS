-- Verify subcategory codes are correctly set in database
SELECT 
    name,
    subcategory_code,
    CASE 
        WHEN name ILIKE '%Prism%' AND subcategory_code = 'PX' THEN '✓ Correct'
        WHEN name ILIKE '%Prism%' AND subcategory_code != 'PX' THEN '✗ WRONG - Should be PX'
        WHEN name ILIKE '%Mono%' AND subcategory_code = 'MX' THEN '✓ Correct'
        WHEN name ILIKE '%Mono%' AND subcategory_code != 'MX' THEN '✗ WRONG - Should be MX'
        WHEN name ILIKE '%Metal%' AND subcategory_code = 'ML' THEN '✓ Correct'
        WHEN name ILIKE '%Metal%' AND subcategory_code != 'ML' THEN '✗ WRONG - Should be ML'
        WHEN name ILIKE '%Hyper%' AND subcategory_code = 'HX' THEN '✓ Correct'
        WHEN name ILIKE '%Hyper%' AND subcategory_code != 'HX' THEN '✗ WRONG - Should be HX'
        ELSE 'Other subcategory'
    END as status
FROM subcategories
WHERE name ILIKE '%Prism%' 
   OR name ILIKE '%Mono%' 
   OR name ILIKE '%Metal%' 
   OR name ILIKE '%Hyper%'
ORDER BY name;

-- Show ALL subcategory codes
SELECT name, subcategory_code
FROM subcategories
ORDER BY subcategory_code;
