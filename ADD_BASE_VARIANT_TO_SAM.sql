-- Add base variant (100ml) to "sam" product
-- This adds the missing base variant with correct prices

UPDATE products 
SET variants = jsonb_insert(
  COALESCE(variants, '[]'::jsonb),
  '{0}',
  jsonb_build_object(
    'name', '100ml',
    'price', 100,
    'original_price', 1000,
    'wholesale_price', 900,
    'dealer_price', 850
  ),
  true
)
WHERE name = 'sam';

-- Verify the update
SELECT 
  id,
  name,
  jsonb_pretty(variants) as variants
FROM products
WHERE name = 'sam';
