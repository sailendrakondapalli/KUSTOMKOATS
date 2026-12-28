-- Migration: Add category_code to categories table for Product ID generation
-- This allows automatic Product ID generation in format: CATEGORY_CODE-SKU_NUMBER
-- Example: XK-HX-001 (where XK is Xtreme Kolors category code)

-- Add category_code column to categories table
ALTER TABLE categories 
ADD COLUMN IF NOT EXISTS category_code VARCHAR(10) UNIQUE;

-- Add comment explaining the column
COMMENT ON COLUMN categories.category_code IS 'Short code for category used in Product ID generation (e.g., XK for Xtreme Kolors)';

-- Optional: Add some default category codes for existing categories
-- Uncomment and modify these based on your existing categories
-- UPDATE categories SET category_code = 'XK' WHERE name = 'Xtreme Kolors';
-- UPDATE categories SET category_code = 'HX' WHERE name = 'Hyper-X';
-- UPDATE categories SET category_code = 'CC' WHERE name = 'Custom Coats';

-- Note: Run these UPDATE statements manually after checking your actual category names
