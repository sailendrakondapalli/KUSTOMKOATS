-- Check and Fix Product SKU
-- Product ID: b70ae451-022b-4f0a-b474-5da0c593da88

-- Step 1: Check if the product exists and has a SKU
SELECT 
  id,
  name,
  sku,
  custom_id,
  category,
  subcategory_id,
  created_at
FROM products
WHERE id = 'b70ae451-022b-4f0a-b474-5da0c593da88';

-- Step 2: If SKU is NULL, you can manually set it here
-- Uncomment and modify this line to add a SKU:
-- UPDATE products 
-- SET sku = 'YOUR-SKU-HERE', updated_at = NOW()
-- WHERE id = 'b70ae451-022b-4f0a-b474-5da0c593da88';

-- Step 3: Check all products without SKU
SELECT 
  id,
  name,
  sku,
  custom_id,
  category,
  created_at
FROM products
WHERE sku IS NULL
ORDER BY created_at DESC
LIMIT 20;

-- Step 4: Summary
DO $$
DECLARE
  products_without_sku INTEGER;
  total_products INTEGER;
BEGIN
  SELECT COUNT(*) INTO products_without_sku FROM products WHERE sku IS NULL;
  SELECT COUNT(*) INTO total_products FROM products;
  
  RAISE NOTICE '📊 Product SKU Summary:';
  RAISE NOTICE '   Total products: %', total_products;
  RAISE NOTICE '   Products without SKU: %', products_without_sku;
  
  IF products_without_sku > 0 THEN
    RAISE NOTICE '⚠️  Some products have no SKU. Image uploads will fail for these products.';
    RAISE NOTICE '   Solution: Edit each product and add a SKU, then save.';
  END IF;
END $$;
