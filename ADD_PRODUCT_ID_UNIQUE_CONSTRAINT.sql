-- =============================================
-- ADD UNIQUE CONSTRAINT TO PRODUCT ID
-- Run this in your Supabase SQL editor
-- =============================================

-- Add unique constraint to display_product_id column
-- This ensures no two products can have the same Product ID

ALTER TABLE products 
ADD CONSTRAINT unique_display_product_id 
UNIQUE (display_product_id);

-- Add index for faster lookups by Product ID
CREATE INDEX IF NOT EXISTS idx_products_display_product_id 
ON products(display_product_id);

-- Add comment for documentation
COMMENT ON COLUMN products.display_product_id IS 'Auto-generated Product ID in format CATEGORY_CODE-SKU (e.g., XK-HX-001). Must be unique.';

-- =============================================
-- NOTES:
-- - display_product_id is now UNIQUE across all products
-- - Format: CATEGORY_CODE-SKU_NUMBER (e.g., XK-HX-001)
-- - Backend will validate uniqueness before insert/update
-- - If constraint violation occurs, user must change SKU
-- =============================================
