-- Add main product categories to the database
-- Run this in Supabase SQL Editor

-- Insert Xtreme Kolorz category
INSERT INTO categories (name, slug, description, is_active, display_order)
VALUES (
  'Xtreme Kolorz',
  'xtreme-kolorz',
  'Premium automotive grade pearl pigments for custom finishes',
  true,
  1
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;

-- Insert Xtreme Wrap category
INSERT INTO categories (name, slug, description, is_active, display_order)
VALUES (
  'Xtreme Wrap',
  'xtreme-wrap',
  'High-quality vinyl wrap films for vehicle customization',
  true,
  2
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;

-- Insert Accessories category
INSERT INTO categories (name, slug, description, is_active, display_order)
VALUES (
  'Accessories',
  'accessories',
  'Professional automotive finishing tools and accessories',
  true,
  3
)
ON CONFLICT (slug) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  is_active = EXCLUDED.is_active,
  display_order = EXCLUDED.display_order;

-- Verify the categories were added
SELECT id, name, slug, description, is_active, display_order, created_at
FROM categories
ORDER BY display_order;
