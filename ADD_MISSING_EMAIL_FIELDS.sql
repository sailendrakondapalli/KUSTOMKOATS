-- ============================================================================
-- ADD MISSING EMAIL FIELDS TO email_queue TABLE
-- ============================================================================
-- The Edge Function needs 'subject' and 'html_content' fields
-- Run this in Supabase SQL Editor
-- ============================================================================

-- Check current schema
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'email_queue'
ORDER BY ordinal_position;

-- Add subject column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_queue' AND column_name = 'subject'
  ) THEN
    ALTER TABLE email_queue ADD COLUMN subject TEXT;
    RAISE NOTICE 'Added subject column';
  ELSE
    RAISE NOTICE 'subject column already exists';
  END IF;
END $$;

-- Add html_content column if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_queue' AND column_name = 'html_content'
  ) THEN
    ALTER TABLE email_queue ADD COLUMN html_content TEXT;
    RAISE NOTICE 'Added html_content column';
  ELSE
    RAISE NOTICE 'html_content column already exists';
  END IF;
END $$;

-- Update existing pending emails with default content
UPDATE email_queue
SET 
  subject = COALESCE(
    subject,
    CASE email_type
      WHEN 'order_confirmation' THEN 'Order Confirmation - Kustom Koats'
      WHEN 'order_notification_business' THEN 'New Order Received'
      WHEN 'order_notification_admin' THEN 'New Order - Admin Notification'
      ELSE 'Notification from Kustom Koats'
    END
  ),
  html_content = COALESCE(
    html_content,
    '<html><body><h1>Email Notification</h1><p>Type: ' || email_type || '</p><p>Details in metadata.</p></body></html>'
  )
WHERE status = 'pending'
  AND (subject IS NULL OR html_content IS NULL);

-- Verify the update
SELECT 
  'Schema Check' as check_type,
  COUNT(*) FILTER (WHERE column_name = 'subject') as has_subject,
  COUNT(*) FILTER (WHERE column_name = 'html_content') as has_html_content
FROM information_schema.columns
WHERE table_name = 'email_queue'
  AND column_name IN ('subject', 'html_content');

-- Check pending emails now have content
SELECT 
  'Pending Emails' as check_type,
  COUNT(*) as total_pending,
  COUNT(*) FILTER (WHERE subject IS NOT NULL) as has_subject,
  COUNT(*) FILTER (WHERE html_content IS NOT NULL) as has_html_content
FROM email_queue
WHERE status = 'pending';
