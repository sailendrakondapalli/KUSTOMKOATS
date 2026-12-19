-- First, let's check what columns exist in the email_queue table

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'email_queue'
ORDER BY ordinal_position;

-- Also show a sample row to see what data we have
SELECT * FROM email_queue ORDER BY created_at DESC LIMIT 1;
