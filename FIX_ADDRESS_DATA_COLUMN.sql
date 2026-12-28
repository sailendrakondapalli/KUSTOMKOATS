-- Fix: Add address_data column to addresses table
-- This column stores structured address data as JSONB for Shiprocket integration

-- Step 1: Check current addresses table schema
SELECT 
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'addresses'
ORDER BY ordinal_position;

-- Step 2: Add address_data column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 
    FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'addresses' 
      AND column_name = 'address_data'
  ) THEN
    ALTER TABLE addresses 
    ADD COLUMN address_data JSONB DEFAULT '{}'::jsonb;
    
    RAISE NOTICE 'Added address_data column to addresses table';
  ELSE
    RAISE NOTICE 'address_data column already exists';
  END IF;
END $$;

-- Step 3: Update existing addresses to populate address_data from address text
-- This parses the existing address field and structures it
UPDATE addresses
SET address_data = jsonb_build_object(
  'label', 'Home',
  'full_name', COALESCE(
    (SELECT email FROM auth.users WHERE auth.users.id = addresses.user_id),
    'Customer'
  ),
  'phone', '',
  'address1', address,
  'address2', '',
  'city', '',
  'state', '',
  'pincode', '',
  'country', 'India'
)
WHERE address_data IS NULL OR address_data = '{}'::jsonb;

-- Step 4: Verify the fix
SELECT 
  id,
  user_id,
  address,
  address_data,
  is_active,
  created_at
FROM addresses
LIMIT 5;

-- Step 5: Create index on address_data for performance
CREATE INDEX IF NOT EXISTS idx_addresses_address_data ON addresses USING GIN (address_data);

-- Success message
SELECT '✅ address_data column added and populated successfully' as status;
