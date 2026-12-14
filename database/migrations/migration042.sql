-- Migration 042: Add video_urls column to products table for hierarchical media storage
-- This supports the new hierarchical FTP storage structure: 
-- kustom_koats/{category_uuid}/{subcategory_uuid}/{sku}/media/images/
-- kustom_koats/{category_uuid}/{subcategory_uuid}/{sku}/media/video/

-- Add video_urls column to products table (similar to images array)
ALTER TABLE products
  ADD COLUMN IF NOT EXISTS video_urls TEXT[] DEFAULT '{}';

-- Create index for better query performance
CREATE INDEX IF NOT EXISTS idx_products_video_urls ON products USING GIN(video_urls);

-- Add comments for documentation
COMMENT ON COLUMN products.video_urls IS 'Array of video URLs stored in hierarchical FTP structure: kustom_koats/{category_uuid}/{subcategory_uuid}/{sku}/media/video/';
COMMENT ON COLUMN products.images IS 'Array of image URLs stored in hierarchical FTP structure: kustom_koats/{category_uuid}/{subcategory_uuid}/{sku}/media/images/';

-- Verification query
DO $$
DECLARE
  has_video_urls BOOLEAN;
BEGIN
  SELECT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'products' AND column_name = 'video_urls'
  ) INTO has_video_urls;
  
  IF has_video_urls THEN
    RAISE NOTICE 'Migration 042 complete: video_urls column added to products table';
  ELSE
    RAISE EXCEPTION 'Migration 042 failed: video_urls column not found';
  END IF;
END $$;
