-- Add GSTIN column to wholesale_applications table

-- Check if column exists first
DO $$ 
BEGIN
    IF NOT EXISTS (
        SELECT 1 
        FROM information_schema.columns 
        WHERE table_name='wholesale_applications' 
        AND column_name='gstin'
    ) THEN
        ALTER TABLE wholesale_applications 
        ADD COLUMN gstin VARCHAR(15);
    END IF;
END $$;

-- Add comment to the column
COMMENT ON COLUMN wholesale_applications.gstin IS 'GST Identification Number (15 characters)';

-- Verify the column was added
SELECT column_name, data_type, character_maximum_length
FROM information_schema.columns
WHERE table_name = 'wholesale_applications'
  AND column_name IN ('gstin', 'application_type');
