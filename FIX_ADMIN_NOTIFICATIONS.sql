-- Fix for admin_notifications table
-- This script adds the missing 'type' column or renames 'event_type' to 'type'

-- Option 1: If the table uses 'event_type' but trigger expects 'type', add an alias
-- Check what columns exist
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'admin_notifications'
ORDER BY ordinal_position;

-- Option 2: Add 'type' column if it doesn't exist (as alias or copy of event_type)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'admin_notifications' 
    AND column_name = 'type'
  ) THEN
    -- Add type column
    ALTER TABLE admin_notifications 
    ADD COLUMN type TEXT;
    
    -- If event_type exists, copy its value
    IF EXISTS (
      SELECT 1 FROM information_schema.columns 
      WHERE table_name = 'admin_notifications' 
      AND column_name = 'event_type'
    ) THEN
      UPDATE admin_notifications SET type = event_type WHERE type IS NULL;
    END IF;
    
    RAISE NOTICE 'Column type added to admin_notifications';
  ELSE
    RAISE NOTICE 'Column type already exists';
  END IF;
END $$;

-- Option 3: Check and list all triggers on wholesale_applications table
SELECT 
  trigger_name,
  event_manipulation,
  action_statement
FROM information_schema.triggers
WHERE event_object_table = 'wholesale_applications';

-- To temporarily disable a trigger (if you identify it):
-- ALTER TABLE wholesale_applications DISABLE TRIGGER trigger_name_here;

-- To re-enable later:
-- ALTER TABLE wholesale_applications ENABLE TRIGGER trigger_name_here;
