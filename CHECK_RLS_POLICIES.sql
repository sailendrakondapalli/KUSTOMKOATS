-- Check RLS status and policies for all relevant tables

-- 1. Check which tables have RLS enabled
SELECT 
  schemaname,
  tablename,
  rowsecurity as "RLS Enabled"
FROM pg_tables 
WHERE schemaname = 'public'
  AND tablename IN ('products', 'orders', 'order_items', 'users')
ORDER BY tablename;

-- 2. Check all policies on products table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd as "Command",
  qual as "USING expression",
  with_check as "WITH CHECK expression"
FROM pg_policies
WHERE tablename = 'products'
ORDER BY policyname;

-- 3. Check all policies on orders table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd as "Command",
  qual as "USING expression"
FROM pg_policies
WHERE tablename = 'orders'
ORDER BY policyname;

-- 4. Check all policies on order_items table
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd as "Command",
  qual as "USING expression"
FROM pg_policies
WHERE tablename = 'order_items'
ORDER BY policyname;

-- 5. Quick test: Check if products are accessible
SELECT 
  COUNT(*) as total_products,
  COUNT(CASE WHEN status = 'Active' THEN 1 END) as active_products
FROM products;
