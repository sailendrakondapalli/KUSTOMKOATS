-- Add missing columns to promo_codes table and create WELCOME10 promo
-- This migration adds support for minimum order value, max discount amount, and first-time user restriction

-- Step 1: Add missing columns if they don't exist
ALTER TABLE promo_codes 
ADD COLUMN IF NOT EXISTS min_order_value NUMERIC DEFAULT 0;

ALTER TABLE promo_codes 
ADD COLUMN IF NOT EXISTS max_discount_amount NUMERIC DEFAULT NULL;

ALTER TABLE promo_codes 
ADD COLUMN IF NOT EXISTS first_time_user_only BOOLEAN DEFAULT FALSE;

ALTER TABLE promo_codes 
ADD COLUMN IF NOT EXISTS valid_from TIMESTAMP WITH TIME ZONE DEFAULT NOW();

ALTER TABLE promo_codes 
ADD COLUMN IF NOT EXISTS valid_until TIMESTAMP WITH TIME ZONE DEFAULT NULL;

-- Step 2: Create or update the WELCOME10 promo code for first-time users
INSERT INTO promo_codes (
    code, 
    discount_type, 
    discount_value, 
    min_order_value,
    max_discount_amount,
    description, 
    is_active,
    first_time_user_only,
    valid_from,
    valid_until,
    max_uses
)
VALUES (
    'WELCOME10',
    'percentage',
    10,
    0,
    NULL,
    'First purchase discount - 10% off for new customers',
    TRUE,
    TRUE,
    NOW(),
    NOW() + INTERVAL '10 years',
    NULL  -- Unlimited uses, but restricted to first-time users
)
ON CONFLICT (code) 
DO UPDATE SET
    discount_type = EXCLUDED.discount_type,
    discount_value = EXCLUDED.discount_value,
    min_order_value = EXCLUDED.min_order_value,
    max_discount_amount = EXCLUDED.max_discount_amount,
    description = EXCLUDED.description,
    is_active = EXCLUDED.is_active,
    first_time_user_only = EXCLUDED.first_time_user_only,
    valid_from = EXCLUDED.valid_from,
    valid_until = EXCLUDED.valid_until;

-- Step 3: Verify the columns were added
SELECT column_name, data_type, column_default
FROM information_schema.columns 
WHERE table_name = 'promo_codes' 
AND column_name IN ('min_order_value', 'max_discount_amount', 'first_time_user_only', 'valid_from', 'valid_until')
ORDER BY column_name;
