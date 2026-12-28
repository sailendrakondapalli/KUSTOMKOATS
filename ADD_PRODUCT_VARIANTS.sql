-- Add variants column to products table
-- This will store an array of variant objects with name and multiple prices
-- Example: [
--   {
--     "name": "50ml", 
--     "original_price": 1000, 
--     "price": 900, 
--     "wholesale_price": 850, 
--     "dealer_price": 800
--   }
-- ]

ALTER TABLE products 
ADD COLUMN IF NOT EXISTS variants JSONB DEFAULT '[]'::jsonb;

-- Add has_variants boolean flag
ALTER TABLE products 
ADD COLUMN IF NOT EXISTS has_variants BOOLEAN DEFAULT false;

-- Add comments for documentation
COMMENT ON COLUMN products.variants IS 'Array of variant objects with name and prices: [{"name": "50ml", "original_price": 1000, "price": 900, "wholesale_price": 850, "dealer_price": 800}]';
COMMENT ON COLUMN products.has_variants IS 'Flag indicating if product uses variant-based pricing (true) or standard pricing (false)';

