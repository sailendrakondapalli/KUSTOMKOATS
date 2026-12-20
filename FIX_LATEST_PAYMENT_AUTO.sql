-- ================================================================
-- AUTOMATICALLY FIX THE LATEST STUCK PAYMENT
-- Just run this - no manual copy-paste needed!
-- ================================================================

-- Update the most recent "pending" order to "paid" and "confirmed"
UPDATE orders
SET 
  payment_status = 'paid',
  order_status = 'confirmed'
WHERE id = (
  SELECT id FROM orders 
  WHERE payment_status = 'pending' 
  ORDER BY created_at DESC 
  LIMIT 1
);

-- Queue customer confirmation email
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
SELECT 
  o.id,
  'customer_confirmation',
  COALESCE(o.guest_email, u.email),
  'pending'
FROM orders o
LEFT JOIN users u ON o.user_id = u.id
WHERE o.id = (
  SELECT id FROM orders 
  WHERE payment_status = 'paid' 
  ORDER BY created_at DESC 
  LIMIT 1
);

-- Queue business notification email
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
SELECT 
  id,
  'business_notification',
  'kustomkoats@gmail.com',
  'pending'
FROM orders
WHERE id = (
  SELECT id FROM orders 
  WHERE payment_status = 'paid' 
  ORDER BY created_at DESC 
  LIMIT 1
);

-- Queue admin notification email
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
SELECT 
  id,
  'admin_notification',
  'kustomkoats@gmail.com',
  'pending'
FROM orders
WHERE id = (
  SELECT id FROM orders 
  WHERE payment_status = 'paid' 
  ORDER BY created_at DESC 
  LIMIT 1
);

-- Show the fixed order
SELECT 
  id, 
  payment_status, 
  order_status,
  total_amount,
  created_at
FROM orders
WHERE payment_status = 'paid'
ORDER BY created_at DESC
LIMIT 1;

-- Show the queued emails
SELECT 
  email_type,
  recipient_email,
  status,
  created_at
FROM email_queue
WHERE order_id = (
  SELECT id FROM orders 
  WHERE payment_status = 'paid' 
  ORDER BY created_at DESC 
  LIMIT 1
)
ORDER BY created_at DESC;
