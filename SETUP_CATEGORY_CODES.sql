-- =============================================
-- Setup Category Codes for Product ID Generation
-- =============================================
-- This script sets up category codes for all main categories
-- Product IDs will follow the format: CATEGORY_CODE-SKU_NUMBER
-- Example: XK-HX-001 (Xtreme Kolors category + HX-001 SKU)

-- First, ensure the category_code column exists
ALTER TABLE categories 
ADD COLUMN IF NOT EXISTS category_code VARCHAR(10) UNIQUE;

-- Add comment explaining the column
COMMENT ON COLUMN categories.category_code IS 'Short code for category used in Product ID generation (e.g., XK for Xtreme Kolors)';

-- Update Xtreme Kolorz with category code
UPDATE categories 
SET category_code = 'XK' 
WHERE name = 'Xtreme Kolorz' OR name = 'Xtreme Kolors';

-- Update Xtreme Wrap with category code
UPDATE categories 
SET category_code = 'XW' 
WHERE name = 'Xtreme Wrap';

-- Update Accessories with category code
UPDATE categories 
SET category_code = 'AC' 
WHERE name = 'Accessories';

-- Update Wholesale with category code (if exists)
UPDATE categories 
SET category_code = 'WS' 
WHERE name = 'Wholesale';

-- Verify the updates
SELECT id, name, category_code, slug, is_active
FROM categories
ORDER BY sort_order;

-- =============================================
-- IMPORTANT NOTES:
-- =============================================
-- 1. Category codes are SHORT identifiers (2-5 characters recommended)
-- 2. They must be UNIQUE across all categories
-- 3. They should be UPPERCASE letters/numbers only
-- 4. Common format: 2-letter abbreviations (XK, XW, AC, WS)
-- 
-- Product ID Format: CATEGORY_CODE-SKU_NUMBER
-- Examples:
--   - XK-HX-001 (Xtreme Kolors - Hyper-X SKU 001)
--   - XK-MX-025 (Xtreme Kolors - MONO-X SKU 025)
--   - XW-PPF-100 (Xtreme Wrap - PPF SKU 100)
--   - AC-TOOL-050 (Accessories - Tool SKU 050)
-- =============================================
