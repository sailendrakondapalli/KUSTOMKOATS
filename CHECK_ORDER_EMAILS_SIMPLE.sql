-- Simple check for order 13f7fec2-2fb8-41d5-9db9-a1ee9325ac50

-- 1. Check if order exists
SELECT 
    id,
    display_order_id,
    user_id,
    guest_email,
    total_amount,
    payment_status,
    order_status,
    created_at
FROM orders 
WHERE id = '13f7fec2-2fb8-41d5-9db9-a1ee9325ac50';

-- 2. Check ALL columns in email_queue for this order
SELECT *
FROM email_queue
WHERE related_order_id = '13f7fec2-2fb8-41d5-9db9-a1ee9325ac50'
ORDER BY created_at DESC;

-- 3. Check user email
SELECT 
    u.id,
    u.email,
    u.name
FROM orders o
LEFT JOIN users u ON o.user_id = u.id
WHERE o.id = '13f7fec2-2fb8-41d5-9db9-a1ee9325ac50';

-- 4. Check last 5 emails in queue (any order)
SELECT *
FROM email_queue
ORDER BY created_at DESC
LIMIT 5;
