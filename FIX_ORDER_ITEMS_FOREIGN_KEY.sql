-- Check and fix foreign key relationship between order_items and products

-- 1. Check current foreign keys on order_items table
SELECT
    tc.table_name, 
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'order_items' 
    AND tc.constraint_type = 'FOREIGN KEY';

-- 2. Check if product_id column exists in order_items
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'order_items' 
    AND column_name = 'product_id';

-- 3. Check if there are any orphaned order_items (items pointing to non-existent products)
SELECT 
    oi.id as order_item_id,
    oi.product_id,
    oi.order_id,
    CASE 
        WHEN p.id IS NULL THEN 'ORPHANED - Product does not exist'
        ELSE 'OK'
    END as status
FROM order_items oi
LEFT JOIN products p ON p.id = oi.product_id
WHERE p.id IS NULL
LIMIT 10;

-- 4. If foreign key doesn't exist, create it
-- First, clean up any orphaned records (if any exist)
-- BE CAREFUL: This deletes order items that point to deleted products
-- DELETE FROM order_items WHERE product_id NOT IN (SELECT id FROM products);

-- Now add the foreign key constraint if it doesn't exist
DO $$ 
BEGIN
    -- Check if foreign key already exists
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.table_constraints 
        WHERE constraint_name = 'order_items_product_id_fkey' 
        AND table_name = 'order_items'
    ) THEN
        -- Add foreign key constraint
        ALTER TABLE order_items
        ADD CONSTRAINT order_items_product_id_fkey
        FOREIGN KEY (product_id)
        REFERENCES products(id)
        ON DELETE RESTRICT; -- Prevent deleting products that have orders
        
        RAISE NOTICE 'Foreign key constraint added successfully';
    ELSE
        RAISE NOTICE 'Foreign key constraint already exists';
    END IF;
END $$;

-- 5. Verify the foreign key was created
SELECT
    tc.constraint_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'order_items' 
    AND tc.constraint_type = 'FOREIGN KEY'
    AND kcu.column_name = 'product_id';

-- 6. Test the nested query
SELECT 
    o.id,
    o.display_order_id,
    json_agg(
        json_build_object(
            'id', oi.id,
            'quantity', oi.quantity,
            'price', oi.price,
            'product', json_build_object(
                'id', p.id,
                'name', p.name,
                'images', p.images,
                'display_product_id', p.display_product_id
            )
        )
    ) as items
FROM orders o
LEFT JOIN order_items oi ON oi.order_id = o.id
LEFT JOIN products p ON p.id = oi.product_id
WHERE o.user_id = (SELECT user_id FROM orders LIMIT 1)
GROUP BY o.id, o.display_order_id
LIMIT 1;
