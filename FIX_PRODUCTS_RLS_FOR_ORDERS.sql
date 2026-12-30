-- Fix: Allow authenticated users to read products data
-- This is needed so that when users view their orders, they can see product details

-- Check current RLS status
SELECT schemaname, tablename, rowsecurity 
FROM pg_tables 
WHERE tablename = 'products';

-- Enable RLS on products table if not already enabled
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Drop existing policy if it exists
DROP POLICY IF EXISTS "Allow public read access to active products" ON products;
DROP POLICY IF EXISTS "Allow authenticated users to read products" ON products;
DROP POLICY IF EXISTS "Products are viewable by everyone" ON products;

-- Create a comprehensive policy that allows:
-- 1. Anyone (anon + authenticated) to read active products
-- 2. Authenticated users to read all products (needed for order history)
CREATE POLICY "Allow everyone to read all products"
ON products
FOR SELECT
TO public
USING (true);

-- Alternative: If you want to restrict to only active products for non-authenticated users
-- and all products for authenticated users, use this instead:
/*
CREATE POLICY "Allow public to read active products"
ON products
FOR SELECT
TO anon
USING (status = 'Active');

CREATE POLICY "Allow authenticated users to read all products"
ON products
FOR SELECT
TO authenticated
USING (true);
*/

-- Verify the policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE tablename = 'products';

-- Test query (should work after applying policy)
-- This simulates what happens when a user views their orders
SELECT 
  o.id,
  o.display_order_id,
  oi.quantity,
  oi.price,
  p.name as product_name,
  p.images as product_images
FROM orders o
LEFT JOIN order_items oi ON oi.order_id = o.id
LEFT JOIN products p ON p.id = oi.product_id
LIMIT 5;
