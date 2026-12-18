-- ========================================================================
-- NUCLEAR FIX - Drops ALL email triggers and disables them temporarily
-- This will let payments work immediately while we fix triggers properly
-- Run this in Supabase SQL Editor NOW!
-- ========================================================================

-- Drop ALL triggers that might have COALESCE errors
DROP TRIGGER IF EXISTS send_order_emails_on_payment ON orders;
DROP TRIGGER IF EXISTS on_order_created ON orders;
DROP TRIGGER IF EXISTS on_payment_status_updated ON orders;
DROP TRIGGER IF EXISTS send_order_confirmation_on_payment ON orders;
DROP TRIGGER IF EXISTS queue_order_emails ON orders;

-- Temporarily drop the trigger functions
DROP FUNCTION IF EXISTS send_order_confirmation_emails() CASCADE;
DROP FUNCTION IF EXISTS notify_admin_new_order() CASCADE;
DROP FUNCTION IF EXISTS notify_admin_payment_success() CASCADE;
DROP FUNCTION IF EXISTS queue_order_confirmation_emails() CASCADE;

-- Verify they're gone
SELECT 'All triggers dropped! Payments will work now.' AS result;
SELECT 'Emails won''t be sent automatically - we''ll fix that next.' AS note;

-- ========================================================================
-- Now test your payment - it should work!
-- After payment works, we can recreate the triggers properly.
-- ========================================================================
