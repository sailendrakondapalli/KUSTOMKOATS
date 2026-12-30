-- Add new variant system columns to products table
-- This supports the new base pricing, discount rules, and auto-calculated variants system

-- Add base_price column (JSONB to store base_quantity_ml, original_price, wholesale_price, dealer_price, sale_price)
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS base_price JSONB DEFAULT '{"base_quantity_ml": null, "original_price": null, "wholesale_price": null, "dealer_price": null, "sale_price": null}'::jsonb;

-- Add discount_rules column (JSONB array to store up to 2 discount rules)
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS discount_rules JSONB DEFAULT '[]'::jsonb;

-- Update existing products to have the new structure
-- Migrate existing pricing fields to base_price
UPDATE products 
SET base_price = jsonb_build_object(
  'base_quantity_ml', NULL, -- Will need to be set manually for existing products
  'original_price', original_price,
  'wholesale_price', wholesale_price,
  'dealer_price', dealer_price,
  'sale_price', COALESCE(price, 0)
)
WHERE base_price IS NULL OR base_price = '{}'::jsonb;

-- Initialize discount_rules as empty array for existing products
UPDATE products 
SET discount_rules = '[]'::jsonb
WHERE discount_rules IS NULL;

-- Add comment to document the columns
COMMENT ON COLUMN products.base_price IS 'Base pricing structure: {base_quantity_ml (reference size), original_price, wholesale_price, dealer_price, sale_price}';
COMMENT ON COLUMN products.discount_rules IS 'Array of discount rules: [{quantity_ml, discount_percent}] - max 2 rules';

-- Note: The 'variants' column should already exist as JSONB
-- If not, uncomment the following line:
-- ALTER TABLE products ADD COLUMN IF NOT EXISTS variants JSONB DEFAULT '[]'::jsonb;

-- Verify the changes
SELECT 
  column_name, 
  data_type, 
  column_default,
  is_nullable
FROM information_schema.columns 
WHERE table_name = 'products' 
  AND column_name IN ('base_price', 'discount_rules', 'variants')
ORDER BY column_name;

-- Success message
DO $$
BEGIN
  RAISE NOTICE 'New variant system columns added successfully!';
  RAISE NOTICE 'base_price: Stores base quantity (ML) and all price types';
  RAISE NOTICE '  - base_quantity_ml: Reference size for proportional calculation';
  RAISE NOTICE '  - original_price, wholesale_price, dealer_price, sale_price';
  RAISE NOTICE 'discount_rules: Stores quantity-based discount rules (max 2)';
  RAISE NOTICE 'variants: Already exists - stores calculated variant prices';
  RAISE NOTICE '';
  RAISE NOTICE 'Example: If base is 250ml = ₹1000, then:';
  RAISE NOTICE '  - 100ml = ₹400 (proportionally)';
  RAISE NOTICE '  - 500ml = ₹2000 (proportionally)';
  RAISE NOTICE '  - 1000ml (1L) = ₹4000 (proportionally)';
  RAISE NOTICE '  - Discounts applied after proportional calculation';
END $$;
