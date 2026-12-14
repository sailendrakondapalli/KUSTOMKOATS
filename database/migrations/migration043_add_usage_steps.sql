-- Migration 043: Add usage steps to products table
-- This allows admin to add step-by-step instructions for how to use the product

-- Add usage_steps column to products table (JSONB array to store steps)
ALTER TABLE products ADD COLUMN IF NOT EXISTS usage_steps JSONB DEFAULT '[]'::jsonb;

-- Add comment
COMMENT ON COLUMN products.usage_steps IS 'Array of step-by-step usage instructions for the product. Each step is an object with step number and description.';

-- Example structure:
-- [
--   {"step": 1, "description": "Clean the surface thoroughly"},
--   {"step": 2, "description": "Apply primer and let it dry"},
--   {"step": 3, "description": "Spray the paint in thin coats"}
-- ]
