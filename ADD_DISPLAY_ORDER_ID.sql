-- Add display_order_id column to orders table if it doesn't exist
-- This creates human-readable order IDs like KK-OI-001, KK-OI-002, etc.

DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name = 'orders' 
        AND column_name = 'display_order_id'
    ) THEN
        ALTER TABLE orders ADD COLUMN display_order_id TEXT UNIQUE;
        
        -- Create index for faster lookups
        CREATE INDEX idx_orders_display_order_id ON orders(display_order_id);
        
        RAISE NOTICE 'Column display_order_id added successfully';
    ELSE
        RAISE NOTICE 'Column display_order_id already exists';
    END IF;
END $$;

-- Optional: Update existing orders with display_order_id if they don't have one
-- This will assign KK-OI-001, KK-OI-002, etc. based on creation date
DO $$
DECLARE
    order_record RECORD;
    counter INT := 1;
BEGIN
    FOR order_record IN 
        SELECT id FROM orders 
        WHERE display_order_id IS NULL 
        ORDER BY created_at ASC
    LOOP
        UPDATE orders 
        SET display_order_id = 'KK-OI-' || LPAD(counter::TEXT, 3, '0')
        WHERE id = order_record.id;
        
        counter := counter + 1;
    END LOOP;
    
    RAISE NOTICE 'Updated % existing orders with display_order_id', counter - 1;
END $$;
