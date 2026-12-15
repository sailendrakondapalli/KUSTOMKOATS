-- Migration 043: Centralized Notification System
-- Date: 2025-01-XX
-- Purpose: Comprehensive notification system with admin notification center

-- ============================================
-- 1. Admin Notifications Table
-- ============================================
CREATE TABLE IF NOT EXISTS public.admin_notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Notification Details
  event_type VARCHAR(100) NOT NULL, -- 'order_placed', 'payment_success', 'payment_failed', 'shipment_created', etc.
  severity VARCHAR(20) NOT NULL DEFAULT 'INFO', -- 'INFO', 'SUCCESS', 'WARNING', 'CRITICAL'
  title VARCHAR(500) NOT NULL,
  message TEXT NOT NULL,
  
  -- Related Entities
  related_order_id UUID REFERENCES public.orders(id) ON DELETE CASCADE,
  related_user_id UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  related_payment_failure_id UUID REFERENCES public.payment_failures(id) ON DELETE SET NULL,
  
  -- Additional Data
  metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Action URL
  action_url TEXT, -- Link to admin dashboard page
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Tracking
  notification_key VARCHAR(500) UNIQUE -- Prevents duplicate notifications
);

-- Indexes for admin_notifications
CREATE INDEX IF NOT EXISTS idx_admin_notifications_event_type ON public.admin_notifications(event_type);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_severity ON public.admin_notifications(severity);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_created_at ON public.admin_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_related_order ON public.admin_notifications(related_order_id);
CREATE INDEX IF NOT EXISTS idx_admin_notifications_notification_key ON public.admin_notifications(notification_key);

-- ============================================
-- 2. Admin Notification Read Status
-- ============================================
CREATE TABLE IF NOT EXISTS public.admin_notification_reads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id UUID NOT NULL REFERENCES public.admin_notifications(id) ON DELETE CASCADE,
  admin_user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  read_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Prevent duplicate read records
  UNIQUE(notification_id, admin_user_id)
);

-- Indexes for admin_notification_reads
CREATE INDEX IF NOT EXISTS idx_admin_notification_reads_notification ON public.admin_notification_reads(notification_id);
CREATE INDEX IF NOT EXISTS idx_admin_notification_reads_admin ON public.admin_notification_reads(admin_user_id);
CREATE INDEX IF NOT EXISTS idx_admin_notification_reads_read_at ON public.admin_notification_reads(read_at DESC);

-- ============================================
-- 3. Notification Recipients Table
-- ============================================
CREATE TABLE IF NOT EXISTS public.notification_recipients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  notification_id UUID NOT NULL,
  recipient_email VARCHAR(255) NOT NULL,
  recipient_name VARCHAR(255),
  recipient_type VARCHAR(50) NOT NULL, -- 'customer', 'admin', 'business'
  email_sent BOOLEAN DEFAULT FALSE,
  email_sent_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for notification_recipients
CREATE INDEX IF NOT EXISTS idx_notification_recipients_notification ON public.notification_recipients(notification_id);
CREATE INDEX IF NOT EXISTS idx_notification_recipients_email ON public.notification_recipients(recipient_email);
CREATE INDEX IF NOT EXISTS idx_notification_recipients_type ON public.notification_recipients(recipient_type);

-- ============================================
-- 4. Webhook Events Log
-- ============================================
CREATE TABLE IF NOT EXISTS public.webhook_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source VARCHAR(50) NOT NULL, -- 'razorpay', 'shiprocket'
  event_type VARCHAR(100) NOT NULL,
  payload JSONB NOT NULL,
  signature VARCHAR(500),
  signature_verified BOOLEAN DEFAULT FALSE,
  processed BOOLEAN DEFAULT FALSE,
  processed_at TIMESTAMPTZ,
  error_message TEXT,
  related_order_id UUID REFERENCES public.orders(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Indexes for webhook_events
CREATE INDEX IF NOT EXISTS idx_webhook_events_source ON public.webhook_events(source);
CREATE INDEX IF NOT EXISTS idx_webhook_events_event_type ON public.webhook_events(event_type);
CREATE INDEX IF NOT EXISTS idx_webhook_events_processed ON public.webhook_events(processed);
CREATE INDEX IF NOT EXISTS idx_webhook_events_created_at ON public.webhook_events(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_webhook_events_related_order ON public.webhook_events(related_order_id);

-- ============================================
-- 5. Shiprocket Shipments Table
-- ============================================
CREATE TABLE IF NOT EXISTS public.shiprocket_shipments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  
  -- Shiprocket IDs
  shiprocket_order_id VARCHAR(100),
  shiprocket_shipment_id VARCHAR(100),
  awb_number VARCHAR(100),
  
  -- Courier Details
  courier_name VARCHAR(255),
  courier_id VARCHAR(100),
  
  -- Shipping Details
  pickup_scheduled_date TIMESTAMPTZ,
  pickup_token VARCHAR(255),
  
  -- Status
  current_status VARCHAR(100),
  current_status_code VARCHAR(50),
  
  -- Tracking
  tracking_url TEXT,
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb,
  
  -- Timestamps
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Unique constraints
  UNIQUE(order_id)
);

-- Indexes for shiprocket_shipments
CREATE INDEX IF NOT EXISTS idx_shiprocket_shipments_order ON public.shiprocket_shipments(order_id);
CREATE INDEX IF NOT EXISTS idx_shiprocket_shipments_awb ON public.shiprocket_shipments(awb_number);
CREATE INDEX IF NOT EXISTS idx_shiprocket_shipments_status ON public.shiprocket_shipments(current_status);
CREATE INDEX IF NOT EXISTS idx_shiprocket_shipments_shiprocket_order ON public.shiprocket_shipments(shiprocket_order_id);

-- ============================================
-- 6. Shiprocket Status History
-- ============================================
CREATE TABLE IF NOT EXISTS public.shiprocket_status_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  shipment_id UUID NOT NULL REFERENCES public.shiprocket_shipments(id) ON DELETE CASCADE,
  
  -- Status Details
  status VARCHAR(100) NOT NULL,
  status_code VARCHAR(50),
  status_description TEXT,
  
  -- Location
  location VARCHAR(255),
  
  -- Timestamps
  status_at TIMESTAMPTZ NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  
  -- Metadata
  metadata JSONB DEFAULT '{}'::jsonb
);

-- Indexes for shiprocket_status_history
CREATE INDEX IF NOT EXISTS idx_shiprocket_status_history_shipment ON public.shiprocket_status_history(shipment_id);
CREATE INDEX IF NOT EXISTS idx_shiprocket_status_history_status ON public.shiprocket_status_history(status);
CREATE INDEX IF NOT EXISTS idx_shiprocket_status_history_status_at ON public.shiprocket_status_history(status_at DESC);

-- ============================================
-- 7. Extend email_queue with new types
-- ============================================
-- Add comments to document all email types
COMMENT ON COLUMN public.email_queue.email_type IS 'Email types: order_confirmation, order_status_update, payment_success, payment_failure, payment_refund, shipment_created, shipment_in_transit, shipment_delivered, shipment_failed, order_cancelled, contact, enquiry, wholesale_application, admin_alert';

-- ============================================
-- 8. RLS Policies
-- ============================================

-- Enable RLS
ALTER TABLE public.admin_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.admin_notification_reads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.webhook_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shiprocket_shipments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.shiprocket_status_history ENABLE ROW LEVEL SECURITY;

-- Admin Notifications - Only admins can view
CREATE POLICY "Admins can view all notifications"
  ON public.admin_notifications
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Admin Notification Reads - Admins can manage their own read status
CREATE POLICY "Admins can manage their own read status"
  ON public.admin_notification_reads
  FOR ALL
  TO authenticated
  USING (
    admin_user_id = auth.uid()
    AND EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Webhook Events - Only admins can view
CREATE POLICY "Admins can view webhook events"
  ON public.webhook_events
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

-- Shiprocket Shipments - Admins can view all, customers can view their own
CREATE POLICY "Admins can view all shipments"
  ON public.shiprocket_shipments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Customers can view their own shipments"
  ON public.shiprocket_shipments
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.orders
      WHERE orders.id = shiprocket_shipments.order_id
      AND orders.user_id = auth.uid()
    )
  );

-- Shiprocket Status History - Follow shipment access rules
CREATE POLICY "Admins can view all status history"
  ON public.shiprocket_status_history
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.users
      WHERE users.id = auth.uid()
      AND users.role = 'admin'
    )
  );

CREATE POLICY "Customers can view their own shipment history"
  ON public.shiprocket_status_history
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 
      FROM public.shiprocket_shipments ss
      JOIN public.orders o ON o.id = ss.order_id
      WHERE ss.id = shiprocket_status_history.shipment_id
      AND o.user_id = auth.uid()
    )
  );

-- ============================================
-- 9. Helper Functions
-- ============================================

-- Function to get unread notification count for an admin
CREATE OR REPLACE FUNCTION get_unread_notification_count(admin_id UUID)
RETURNS INTEGER AS $$
BEGIN
  RETURN (
    SELECT COUNT(*)
    FROM public.admin_notifications an
    WHERE NOT EXISTS (
      SELECT 1 FROM public.admin_notification_reads anr
      WHERE anr.notification_id = an.id
      AND anr.admin_user_id = admin_id
    )
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark notification as read
CREATE OR REPLACE FUNCTION mark_notification_read(notification_id UUID, admin_id UUID)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.admin_notification_reads (notification_id, admin_user_id)
  VALUES (notification_id, admin_id)
  ON CONFLICT (notification_id, admin_user_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to mark all notifications as read for an admin
CREATE OR REPLACE FUNCTION mark_all_notifications_read(admin_id UUID)
RETURNS VOID AS $$
BEGIN
  INSERT INTO public.admin_notification_reads (notification_id, admin_user_id)
  SELECT an.id, admin_id
  FROM public.admin_notifications an
  WHERE NOT EXISTS (
    SELECT 1 FROM public.admin_notification_reads anr
    WHERE anr.notification_id = an.id
    AND anr.admin_user_id = admin_id
  )
  ON CONFLICT (notification_id, admin_user_id) DO NOTHING;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 10. Create indexes for performance
-- ============================================

-- Composite indexes for common queries
CREATE INDEX IF NOT EXISTS idx_admin_notifications_unread 
  ON public.admin_notifications(created_at DESC)
  WHERE id NOT IN (SELECT notification_id FROM public.admin_notification_reads);

CREATE INDEX IF NOT EXISTS idx_webhook_events_unprocessed 
  ON public.webhook_events(created_at)
  WHERE processed = FALSE;

-- ============================================
-- Migration Complete
-- ============================================
