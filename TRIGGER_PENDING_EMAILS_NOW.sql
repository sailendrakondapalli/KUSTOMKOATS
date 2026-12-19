-- ============================================================================
-- MANUALLY TRIGGER PENDING EMAILS
-- ============================================================================
-- This forces the trigger to fire by temporarily changing status
-- Run this in Supabase SQL Editor AFTER running ADD_MISSING_EMAIL_FIELDS.sql
-- ============================================================================

-- Step 1: Check what we're about to trigger
SELECT 
  'Before Trigger' as status,
  id,
  email_type,
  recipient_email,
  status,
  subject,
  CASE WHEN html_content IS NOT NULL THEN 'Has content' ELSE 'Missing content' END as content_status
FROM email_queue
WHERE status = 'pending'
ORDER BY created_at DESC
LIMIT 10;

-- Step 2: For emails that are stuck as 'pending', we need to delete and re-insert
-- to trigger the AFTER INSERT trigger

-- First, save the pending emails to a temp table
CREATE TEMP TABLE pending_emails_backup AS
SELECT * FROM email_queue WHERE status = 'pending';

-- Delete the pending emails
DELETE FROM email_queue WHERE status = 'pending';

-- Re-insert them (this will fire the trigger!)
INSERT INTO email_queue (
  recipient_email,
  recipient_name,
  email_type,
  priority,
  metadata,
  subject,
  html_content,
  status
)
SELECT 
  recipient_email,
  recipient_name,
  email_type,
  priority,
  metadata,
  COALESCE(
    subject,
    CASE email_type
      WHEN 'order_confirmation' THEN 'Order Confirmation - Kustom Koats'
      WHEN 'order_notification_business' THEN 'New Order Received' 
      WHEN 'order_notification_admin' THEN 'New Order - Admin Notification'
      ELSE 'Notification from Kustom Koats'
    END
  ),
  COALESCE(
    html_content,
    '<html><body style="font-family: Arial, sans-serif;"><h1>Order Notification</h1><p><strong>Type:</strong> ' || email_type || '</p><p><strong>Order ID:</strong> ' || (metadata->>'order_id') || '</p><p><strong>Total Amount:</strong> ₹' || (metadata->>'total_amount') || '</p><p>Thank you for your business!</p><p>- Kustom Koats Team</p></body></html>'
  ),
  'pending'
FROM pending_emails_backup;

-- Step 3: Wait a moment for the trigger to process
-- Then check if emails are being sent
SELECT pg_sleep(2);

-- Step 4: Check the results
SELECT 
  'After Trigger' as status,
  email_type,
  recipient_email,
  status,
  sent_at,
  last_error,
  created_at
FROM email_queue
ORDER BY created_at DESC
LIMIT 10;

-- Step 5: Clean up temp table
DROP TABLE IF EXISTS pending_emails_backup;

-- ============================================================================
-- ✅ CHECK RESULTS
-- ============================================================================
-- You should now see:
-- - Some emails with status = 'sent' or 'processing'
-- - sent_at timestamps
-- - If still 'pending', check last_error column for clues
-- ============================================================================
