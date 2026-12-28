-- Add social_media_links column to products table
-- This stores Instagram, Facebook, and YouTube links for product demo videos

-- Check if column exists, if not add it
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'products' 
    AND column_name = 'social_media_links'
  ) THEN
    ALTER TABLE products 
    ADD COLUMN social_media_links JSONB DEFAULT '{"instagram": null, "facebook": null, "youtube": null}'::jsonb;
    
    COMMENT ON COLUMN products.social_media_links IS 'Social media links for product demo/how-to-use videos (Instagram reels, Facebook videos, YouTube videos)';
    
    RAISE NOTICE 'Column social_media_links added successfully';
  ELSE
    RAISE NOTICE 'Column social_media_links already exists';
  END IF;
END $$;

-- Update existing products to have the default structure if the column was just added
UPDATE products 
SET social_media_links = '{"instagram": null, "facebook": null, "youtube": null}'::jsonb
WHERE social_media_links IS NULL;

-- Example of how the data will look:
-- {
--   "instagram": "https://www.instagram.com/reel/abc123",
--   "facebook": "https://www.facebook.com/watch?v=123456",
--   "youtube": "https://www.youtube.com/watch?v=abc123xyz"
-- }
