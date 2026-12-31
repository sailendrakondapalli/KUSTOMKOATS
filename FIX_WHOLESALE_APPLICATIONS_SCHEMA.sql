-- =====================================================
-- FIX WHOLESALE APPLICATIONS TABLE SCHEMA
-- =====================================================
-- This fixes the missing 'notes' and 'gstin' columns error

-- Add 'notes' column for admin notes
ALTER TABLE wholesale_applications 
ADD COLUMN IF NOT EXISTS notes TEXT;

-- Add 'gstin' column for GST Identification Number
ALTER TABLE wholesale_applications 
ADD COLUMN IF NOT EXISTS gstin VARCHAR(15);

-- Add comments
COMMENT ON COLUMN wholesale_applications.notes IS 'Admin internal notes about the application';
COMMENT ON COLUMN wholesale_applications.gstin IS 'GST Identification Number (15 characters)';

-- Verify columns exist
SELECT 
    column_name, 
    data_type, 
    character_maximum_length,
    is_nullable
FROM information_schema.columns
WHERE table_name = 'wholesale_applications'
  AND column_name IN ('notes', 'gstin', 'application_type', 'status')
ORDER BY column_name;

-- Check all columns in the table
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'wholesale_applications'
ORDER BY ordinal_position;
