-- CHECK IF update_order_payment_status RPC EXISTS
-- This is the function that backend calls during payment verification

SELECT 
  routine_name as function_name,
  routine_type,
  'EXISTS' as status
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'update_order_payment_status';

-- If it exists, check what it does
SELECT 
  routine_name,
  SUBSTRING(routine_definition FROM 1 FOR 500) as definition_preview
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name = 'update_order_payment_status';
