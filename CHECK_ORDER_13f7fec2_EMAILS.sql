-- Check emails for order 13f7fec2-2fb8-41d5-9db9-a1ee9325ac50

-- 1. Check if order exists and payment status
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

-- 2. Check email queue for this order
SELECT 
    id,
    email_type,
    recipient_email,
    subject,
    status,
    sent_at,
    error_message,
    created_at,
    related_order_id
FROM email_queue
WHERE related_order_id = '13f7fec2-2fb8-41d5-9db9-a1ee9325ac50'
ORDER BY created_at DESC;

-- 3. Check user email if user_id exists
SELECT 
    u.id,
    u.email,
    u.name
FROM orders o
LEFT JOIN users u ON o.user_id = u.id
WHERE o.id = '13f7fec2-2fb8-41d5-9db9-a1ee9325ac50';

-- 4. Check if any emails were queued at all (last 10 emails)
SELECT 
    id,
    email_type,
    recipient_email,
    subject,
    status,
    sent_at,
    error_message,
    created_at,
    related_order_id
FROM email_queue
ORDER BY created_at DESC
LIMIT 10;
