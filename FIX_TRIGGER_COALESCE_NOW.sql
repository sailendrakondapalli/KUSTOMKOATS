-- ========================================================================
-- FIX TRIGGER COALESCE ERROR - Drop problematic trigger
-- Run this in Supabase SQL Editor
-- ========================================================================

-- The trigger on_payment_status_updated calls notify_admin_payment_success()
-- which has COALESCE(NEW.display_order_id, NEW.id) without type casting
-- This causes "COALESCE types text and uuid cannot be matched" error

-- Drop the problematic trigger
DROP TRIGGER IF EXISTS on_payment_status_updated ON orders;

-- Verify the trigger is gone
SELECT 'Trigger on_payment_status_updated dropped!' AS status;

-- Check remaining triggers
SELECT trigger_name, event_manipulation, action_statement
FROM information_schema.triggers
WHERE event_object_table = 'orders'
ORDER BY trigger_name;
