-- Migration 041: Email Queue and Logging System
-- Date: 2026-12-06
-- Purpose: Create email_queue and email_logs tables for reliable email delivery

-- ============================================
-- 1. Email Queue Table
-- ============================================
CREATE TABLE IF NOT EXISTS public.email_queue (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  recipient_email VARCHAR(255) NOT NULL,
  recipient_name VARCHAR(255),
  email_type VARCHAR(50) NOT NULL, -- 'contact', 'enquiry', 'order_confirmation', 'order_status', 'wholesale_application', etc.
  subject VARCHAR(500) NOT NULL,
  html_content TEXT NOT NULL,
  plain_text_content TEXT,
  reply_to VARCHAR(255),
  
  -- Related entities
  related_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  related_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  related_application_id UUID, -- For wholesale applications
  
  -- Queue management
  status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'processing', 'sent', 'failed'
  priority INTEGER DEFAULT 5, -- 1-10, lower is higher priority
  retry_count INTEGER DEFAULT 0,
  max_retries INTEGER DEFAULT 3,
  last_error TEXT,
  
  -- Idempotency
  idempotency_key VARCHAR(255) UNIQUE,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  scheduled_at TIMESTAMPTZ DEFAULT NOW(),
  processing_started_at TIMESTAMPTZ,
  sent_at TIMESTAMPTZ,
  failed_at TIMESTAMPTZ,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes for email_queue
CREATE INDEX IF NOT EXISTS idx_email_queue_status ON public.email_queue(status);
CREATE INDEX IF NOT EXISTS idx_email_queue_scheduled_at ON public.email_queue(scheduled_at) WHERE status = 'pending';
CREATE INDEX IF NOT EXISTS idx_email_queue_email_type ON public.email_queue(email_type);
CREATE INDEX IF NOT EXISTS idx_email_queue_related_order ON public.email_queue(related_order_id);
CREATE INDEX IF NOT EXISTS idx_email_queue_idempotency ON public.email_queue(idempotency_key);
CREATE INDEX IF NOT EXISTS idx_email_queue_created_at ON public.email_queue(created_at DESC);

-- ============================================
-- 2. Email Logs Table
-- ============================================
CREATE TABLE IF NOT EXISTS public.email_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  queue_id UUID REFERENCES public.email_queue(id) ON DELETE CASCADE,
  
  recipient_email VARCHAR(255) NOT NULL,
  email_type VARCHAR(50) NOT NULL,
  subject VARCHAR(500) NOT NULL,
  
  -- Delivery info
  status VARCHAR(20) NOT NULL, -- 'sent', 'failed', 'bounced'
  smtp_response TEXT,
  error_message TEXT,
  
  -- Related entities
  related_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  related_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  
  -- Timestamps
  sent_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes for email_logs
CREATE INDEX IF NOT EXISTS idx_email_logs_queue_id ON public.email_logs(queue_id);
CREATE INDEX IF NOT EXISTS idx_email_logs_status ON public.email_logs(status);
CREATE INDEX IF NOT EXISTS idx_email_logs_email_type ON public.email_logs(email_type);
CREATE INDEX IF NOT EXISTS idx_email_logs_sent_at ON public.email_logs(sent_at DESC);
CREATE INDEX IF NOT EXISTS idx_email_logs_recipient ON public.email_logs(recipient_email);
CREATE INDEX IF NOT EXISTS idx_email_logs_related_order ON public.email_logs(related_order_id);

-- ============================================
-- 3. Contact Submissions Table
-- ============================================
CREATE TABLE IF NOT EXISTS public.contact_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50),
  subject VARCHAR(500),
  message TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'new', -- 'new', 'in_progress', 'resolved', 'archived'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_contact_submissions_status ON public.contact_submissions(status);
CREATE INDEX IF NOT EXISTS idx_contact_submissions_created_at ON public.contact_submissions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_contact_submissions_email ON public.contact_submissions(email);

-- ============================================
-- 4. Enquiry Submissions Table
-- ============================================
CREATE TABLE IF NOT EXISTS public.enquiry_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  email VARCHAR(255) NOT NULL,
  phone VARCHAR(50) NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE SET NULL,
  message TEXT NOT NULL,
  status VARCHAR(20) DEFAULT 'new', -- 'new', 'in_progress', 'resolved', 'archived'
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_enquiry_submissions_status ON public.enquiry_submissions(status);
CREATE INDEX IF NOT EXISTS idx_enquiry_submissions_created_at ON public.enquiry_submissions(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_enquiry_submissions_email ON public.enquiry_submissions(email);
CREATE INDEX IF NOT EXISTS idx_enquiry_submissions_product ON public.enquiry_submissions(product_id);

-- ============================================
-- 5. Row Level Security (RLS)
-- ============================================

-- Enable RLS
ALTER TABLE public.email_queue ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.email_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.contact_submissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.enquiry_submissions ENABLE ROW LEVEL SECURITY;

-- Email queue policies (admin only)
CREATE POLICY "Admin can view all email queue" ON public.email_queue
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (auth.users.raw_user_meta_data->>'role' = 'admin')
    )
  );

CREATE POLICY "Service role can manage email queue" ON public.email_queue
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- Email logs policies (admin only)
CREATE POLICY "Admin can view all email logs" ON public.email_logs
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (auth.users.raw_user_meta_data->>'role' = 'admin')
    )
  );

CREATE POLICY "Service role can manage email logs" ON public.email_logs
  FOR ALL TO service_role
  USING (true)
  WITH CHECK (true);

-- Contact submissions policies
CREATE POLICY "Anyone can insert contact submissions" ON public.contact_submissions
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admin can view all contact submissions" ON public.contact_submissions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (auth.users.raw_user_meta_data->>'role' = 'admin')
    )
  );

CREATE POLICY "Admin can update contact submissions" ON public.contact_submissions
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (auth.users.raw_user_meta_data->>'role' = 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (auth.users.raw_user_meta_data->>'role' = 'admin')
    )
  );

-- Enquiry submissions policies
CREATE POLICY "Anyone can insert enquiry submissions" ON public.enquiry_submissions
  FOR INSERT TO anon, authenticated
  WITH CHECK (true);

CREATE POLICY "Admin can view all enquiry submissions" ON public.enquiry_submissions
  FOR SELECT TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (auth.users.raw_user_meta_data->>'role' = 'admin')
    )
  );

CREATE POLICY "Admin can update enquiry submissions" ON public.enquiry_submissions
  FOR UPDATE TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (auth.users.raw_user_meta_data->>'role' = 'admin')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM auth.users
      WHERE auth.users.id = auth.uid()
      AND (auth.users.raw_user_meta_data->>'role' = 'admin')
    )
  );

-- ============================================
-- 6. Functions for Email Queue Management
-- ============================================

-- Function to automatically retry failed emails
CREATE OR REPLACE FUNCTION public.retry_failed_email(email_queue_id UUID)
RETURNS VOID AS $$
BEGIN
  UPDATE public.email_queue
  SET 
    status = 'pending',
    retry_count = retry_count + 1,
    last_error = NULL,
    scheduled_at = NOW()
  WHERE id = email_queue_id
    AND status = 'failed'
    AND retry_count < max_retries;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to clean up old email logs (keep last 90 days)
CREATE OR REPLACE FUNCTION public.cleanup_old_email_logs()
RETURNS INTEGER AS $$
DECLARE
  deleted_count INTEGER;
BEGIN
  DELETE FROM public.email_logs
  WHERE sent_at < NOW() - INTERVAL '90 days'
    AND status = 'sent';
  
  GET DIAGNOSTICS deleted_count = ROW_COUNT;
  RETURN deleted_count;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 7. Verification Queries
-- ============================================

-- Verify tables created
SELECT 
  table_name,
  (SELECT COUNT(*) FROM information_schema.columns WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_name IN ('email_queue', 'email_logs', 'contact_submissions', 'enquiry_submissions')
ORDER BY table_name;

-- Verify indexes created
SELECT
  tablename,
  indexname
FROM pg_indexes
WHERE schemaname = 'public'
  AND tablename IN ('email_queue', 'email_logs', 'contact_submissions', 'enquiry_submissions')
ORDER BY tablename, indexname;
