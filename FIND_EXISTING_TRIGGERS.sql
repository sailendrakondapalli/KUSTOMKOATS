-- FIND ALL EXISTING TRIGGERS
-- Run this to see what triggers currently exist

SELECT 
  trigger_name,
  event_object_table as table_name,
  action_timing,
  event_manipulation as event_type,
  action_statement as function_called
FROM information_schema.triggers
WHERE event_object_schema = 'public'
ORDER BY trigger_name;
