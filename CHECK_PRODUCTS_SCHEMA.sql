-- Check the actual products table schema
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'products'
ORDER BY ordinal_position;

-- Check what columns exist related to SKU/ID
SELECT column_name 
FROM information_schema.columns
WHERE table_name = 'products'
  AND (column_name LIKE '%id%' OR column_name LIKE '%sku%' OR column_name LIKE '%custom%')
ORDER BY column_name;
