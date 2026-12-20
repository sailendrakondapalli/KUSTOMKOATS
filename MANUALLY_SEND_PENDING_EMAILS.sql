-- SQL to manually trigger the send-order-email Edge Function for pending emails
-- This is needed because the trigger only fires on INSERT, not UPDATE

-- OPTION 1: Check if automatic trigger works by inserting a test email
-- (Don't run this - just for reference)
-- The trigger should fire automatically on INSERT when status='pending'

-- OPTION 2: Manually trigger each pending email via the Edge Function
-- You need to call the Edge Function directly for each pending email

-- First, let's see all pending emails that need to be sent:
SELECT 
    id,
    recipient_email,
    recipient_name,
    subject,
    email_type,
    status,
    created_at
FROM email_queue
WHERE status = 'pending'
ORDER BY created_at ASC;

-- To manually trigger these emails, you have 2 options:

-- OPTION A: Use Supabase Dashboard -> Edge Functions -> send-order-email -> Invoke
-- Call it once for each email_id above with this payload:
/*
{
  "email_id": "9e898c80-e4ce-4d26-9c46-75a685c21779",
  "recipient_email": "jayasrisrinivas1715@gmail.com",
  "recipient_name": "jaysri",
  "subject": "Order Confirmation - Kustom Koats (Order #13F7FEC2)",
  "html_content": "<h1>Thank you for your order!</h1><p>Your order #13F7FEC2 has been confirmed.</p><p>Amount: ₹1</p>"
}
*/

-- OPTION B: Create a one-time trigger to process all pending emails
-- This will automatically call the Edge Function for each pending email

-- First, we need to get the full email data
SELECT 
    id as email_id,
    recipient_email,
    recipient_name,
    subject,
    html_content
FROM email_queue
WHERE status = 'pending'
ORDER BY created_at ASC;
