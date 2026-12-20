-- Fix: Store addresses as JSONB to preserve all fields needed for Shiprocket

-- Step 1: Add new JSONB column for structured address data
ALTER TABLE addresses ADD COLUMN IF NOT EXISTS address_data JSONB;

-- Step 2: Create index on JSONB column for better query performance
CREATE INDEX IF NOT EXISTS idx_addresses_address_data ON addresses USING GIN (address_data);

-- Step 3: Keep the old 'address' TEXT column for backward compatibility (formatted display string)
-- No action needed - it will continue to exist

-- Step 4: Update any existing addresses with NULL address_data to have empty JSON
UPDATE addresses 
SET address_data = '{}'::jsonb 
WHERE address_data IS NULL;

-- Step 5: Verify the changes
SELECT 
  'Addresses table updated' as status,
  COUNT(*) as total_addresses,
  COUNT(CASE WHEN address_data IS NOT NULL THEN 1 END) as addresses_with_data
FROM addresses;

-- Step 6: Check a sample address to see the structure
SELECT id, address, address_data, created_at 
FROM addresses 
ORDER BY created_at DESC 
LIMIT 3;
