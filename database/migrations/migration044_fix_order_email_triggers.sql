-- Migration 044: Fix Order Email Triggers
-- Purpose: Ensure emails are sent when payment is confirmed

-- ============================================
-- 1. Create function to send order emails via backend
-- ============================================

-- This function will be called by triggers to notify the backend to send emails
CREATE OR REPLACE FUNCTION trigger_order_email_notification()
RETURNS TRIGGER AS $$
DECLARE
  backend_url TEXT;
  request_id UUID;
BEGIN
  -- Get backend URL from environment or use default
  backend_url := current_setting('app.backend_url', true);
  IF backend_url IS NULL OR backend_url = '' THEN
    backend_url := 'https://kustomkoats-backend.onrender.com';
  END IF;

  -- Log that we're triggering email (for debugging)
  RAISE NOTICE 'Order % payment confirmed, triggering email notification', NEW.id;
  
  -- Insert into a queue table that the backend can poll
  -- Or use pg_net extension if available
  -- For now, we'll rely on the existing trigger to create admin notifications
  -- and add a flag to indicate emails should be sent
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 2. Update notify_admin_payment_success to also queue customer email
-- ============================================

CREATE OR REPLACE FUNCTION notify_admin_payment_success()
RETURNS TRIGGER AS $$
DECLARE
  customer_email TEXT;
  customer_name TEXT;
  order_items JSONB;
BEGIN
  -- Only proceed if payment status changed to paid/completed/success
  IF OLD.payment_status != NEW.payment_status 
     AND NEW.payment_status IN ('paid', 'completed', 'success') THEN
    
    -- Get customer details
    IF NEW.user_id IS NOT NULL THEN
      -- Try profiles table first
      SELECT p.email, p.full_name INTO customer_email, customer_name
      FROM profiles p
      WHERE p.id = NEW.user_id;
      
      -- If no email in profiles, use guest_email as fallback
      IF customer_email IS NULL THEN
        customer_email := NEW.guest_email;
        customer_name := NEW.guest_name;
      END IF;
    ELSE
      -- Guest order
      customer_email := NEW.guest_email;
      customer_name := NEW.guest_name;
    END IF;

    -- Get order items
    SELECT jsonb_agg(
      jsonb_build_object(
        'product_name', COALESCE(pr.name, 'Product'),
        'quantity', oi.quantity,
        'price', oi.price
      )
    ) INTO order_items
    FROM order_items oi
    LEFT JOIN products pr ON pr.id = oi.product_id
    WHERE oi.order_id = NEW.id;

    -- Create admin notification
    INSERT INTO admin_notifications (
      event_type,
      severity,
      title,
      message,
      related_order_id,
      related_user_id,
      metadata
    ) VALUES (
      'payment_success',
      'SUCCESS',
      'Payment Confirmed',
      'Payment confirmed for order - ₹' || NEW.total_amount,
      NEW.id,
      NEW.user_id,
      jsonb_build_object(
        'order_id', NEW.id,
        'total_amount', NEW.total_amount,
        'payment_id', NEW.razorpay_payment_id,
        'customer_name', COALESCE(customer_name, 'Customer'),
        'customer_email', customer_email,
        'trigger_emails', true,
        'items', order_items
      )
    );

    -- Queue customer email with simple HTML template
    IF customer_email IS NOT NULL THEN
      INSERT INTO email_queue (
        recipient_email,
        recipient_name,
        email_type,
        subject,
        html_content,
        related_order_id,
        related_user_id,
        priority,
        metadata,
        idempotency_key
      ) VALUES (
        customer_email,
        COALESCE(customer_name, 'Customer'),
        'order_confirmation',
        'Order Confirmed #' || COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT) || ' — KUSTOM KOATS',
        format($template$
<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5;">
<div style="max-width: 600px; margin: 0 auto; background: white; padding: 32px; border-radius: 8px;">
  <div style="background: #000; padding: 24px; text-align: center; border-radius: 8px 8px 0 0; margin: -32px -32px 24px -32px;">
    <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">KUSTOM KOATS</h1>
  </div>
  <h2 style="color: #CA2A31; margin: 0 0 16px 0;">Order Confirmed!</h2>
  <p>Hi %s,</p>
  <p>Thank you for your order! We're preparing it for shipment.</p>
  <p><strong>Order #%s</strong></p>
  <p><strong>Total: ₹%s</strong></p>
  <p style="margin-top: 24px;">We'll notify you when your order ships!</p>
  <div style="margin-top: 32px; padding: 20px; background: #f8f9fa; border-radius: 6px; text-align: center;">
    <a href="https://www.kustomkoats.in/orders/%s" style="display: inline-block; padding: 12px 32px; background: #CA2A31; color: white; text-decoration: none; border-radius: 6px; font-weight: 600;">Track Order</a>
  </div>
  <div style="margin-top: 32px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; color: #666; font-size: 12px;">
    <p>KUSTOM KOATS | <a href="https://www.kustomkoats.in" style="color: #CA2A31;">www.kustomkoats.in</a></p>
  </div>
</div>
</body></html>
$template$,
          COALESCE(customer_name, 'Customer'),
          COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          NEW.total_amount::TEXT,
          NEW.id::TEXT
        ),
        NEW.id,
        NEW.user_id,
        1, -- High priority
        jsonb_build_object(
          'order_id', NEW.id,
          'display_order_id', COALESCE(NEW.display_order_id, NEW.id),
          'total_amount', NEW.total_amount,
          'items', order_items,
          'customer_name', customer_name,
          'shipping_address', NEW.shipping_address,
          'payment_method', NEW.payment_method
        ),
        'order_confirmation_' || NEW.id::TEXT
      )
      ON CONFLICT (idempotency_key) DO NOTHING;

      -- Queue business notification email with simple HTML template
      INSERT INTO email_queue (
        recipient_email,
        recipient_name,
        email_type,
        subject,
        html_content,
        related_order_id,
        related_user_id,
        priority,
        metadata,
        idempotency_key
      ) VALUES (
        'orders@kustomkoats.in',
        'KUSTOM KOATS',
        'order_notification_business',
        'New Order #' || COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT) || ' — ₹' || NEW.total_amount,
        format($template$
<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5;">
<div style="max-width: 600px; margin: 0 auto; background: white; padding: 32px; border-radius: 8px;">
  <div style="background: #000; padding: 24px; text-align: center; border-radius: 8px 8px 0 0; margin: -32px -32px 24px -32px;">
    <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">KUSTOM KOATS</h1>
  </div>
  <h2 style="color: #CA2A31; margin: 0 0 16px 0;">New Order Received!</h2>
  <p><strong>Order #%s</strong></p>
  <table style="width: 100%%; margin: 20px 0; border-collapse: collapse;">
    <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Customer:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">%s</td></tr>
    <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Email:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">%s</td></tr>
    <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Payment:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">%s</td></tr>
    <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Total:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #CA2A31; font-size: 18px; font-weight: bold;">₹%s</td></tr>
  </table>
  <div style="margin-top: 32px; padding: 20px; background: #f0f9ff; border-radius: 6px; text-align: center;">
    <a href="https://www.kustomkoats.in/admin/orders/%s" style="display: inline-block; padding: 12px 32px; background: #CA2A31; color: white; text-decoration: none; border-radius: 6px; font-weight: 600;">View Order Details →</a>
  </div>
  <div style="margin-top: 32px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; color: #666; font-size: 12px;">
    <p>KUSTOM KOATS Admin | <a href="https://www.kustomkoats.in" style="color: #CA2A31;">www.kustomkoats.in</a></p>
  </div>
</div>
</body></html>
$template$,
          COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          COALESCE(customer_name, 'Customer'),
          COALESCE(customer_email, 'No email'),
          COALESCE(NEW.payment_method, 'razorpay'),
          NEW.total_amount::TEXT,
          NEW.id::TEXT
        ),
        NEW.id,
        NEW.user_id,
        1,
        jsonb_build_object(
          'order_id', NEW.id,
          'display_order_id', COALESCE(NEW.display_order_id, NEW.id),
          'total_amount', NEW.total_amount,
          'items', order_items,
          'customer_name', customer_name,
          'customer_email', customer_email,
          'shipping_address', NEW.shipping_address,
          'payment_method', NEW.payment_method
        ),
        'order_notification_business_' || NEW.id::TEXT
      )
      ON CONFLICT (idempotency_key) DO NOTHING;

      -- Queue admin notification emails (send to all admins) with simple HTML template
      INSERT INTO email_queue (
        recipient_email,
        recipient_name,
        email_type,
        subject,
        html_content,
        related_order_id,
        related_user_id,
        priority,
        metadata,
        idempotency_key
      )
      SELECT
        u.email,
        'Admin',
        'new_order_admin',
        'New Order #' || COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT) || ' — ₹' || NEW.total_amount,
        format($template$
<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; padding: 20px; background: #f5f5f5;">
<div style="max-width: 600px; margin: 0 auto; background: white; padding: 32px; border-radius: 8px;">
  <div style="background: #000; padding: 24px; text-align: center; border-radius: 8px 8px 0 0; margin: -32px -32px 24px -32px;">
    <h1 style="color: white; margin: 0; font-size: 24px; letter-spacing: 2px;">KUSTOM KOATS</h1>
  </div>
  <h2 style="color: #CA2A31; margin: 0 0 16px 0;">New Order Received!</h2>
  <p><strong>Order #%s</strong></p>
  <table style="width: 100%%; margin: 20px 0; border-collapse: collapse;">
    <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Customer:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">%s</td></tr>
    <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Email:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">%s</td></tr>
    <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Payment:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee;">%s</td></tr>
    <tr><td style="padding: 8px 0; border-bottom: 1px solid #eee;"><strong>Total:</strong></td><td style="padding: 8px 0; border-bottom: 1px solid #eee; color: #CA2A31; font-size: 18px; font-weight: bold;">₹%s</td></tr>
  </table>
  <div style="margin-top: 32px; padding: 20px; background: #f0f9ff; border-radius: 6px; text-align: center;">
    <a href="https://www.kustomkoats.in/admin/orders/%s" style="display: inline-block; padding: 12px 32px; background: #CA2A31; color: white; text-decoration: none; border-radius: 6px; font-weight: 600;">View Order Details →</a>
  </div>
  <div style="margin-top: 32px; padding-top: 20px; border-top: 1px solid #eee; text-align: center; color: #666; font-size: 12px;">
    <p>KUSTOM KOATS Admin | <a href="https://www.kustomkoats.in" style="color: #CA2A31;">www.kustomkoats.in</a></p>
  </div>
</div>
</body></html>
$template$,
          COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          COALESCE(customer_name, 'Customer'),
          COALESCE(customer_email, 'No email'),
          COALESCE(NEW.payment_method, 'razorpay'),
          NEW.total_amount::TEXT,
          NEW.id::TEXT
        ),
        NEW.id,
        NEW.user_id,
        1,
        jsonb_build_object(
          'order_id', NEW.id,
          'display_order_id', COALESCE(NEW.display_order_id, NEW.id),
          'total_amount', NEW.total_amount,
          'items', order_items,
          'customer_name', customer_name,
          'customer_email', customer_email,
          'shipping_address', NEW.shipping_address,
          'payment_method', NEW.payment_method
        ),
        'new_order_admin_' || u.id::TEXT || '_' || NEW.id::TEXT
      FROM users u
      WHERE u.role = 'admin' AND u.email IS NOT NULL
      ON CONFLICT (idempotency_key) DO NOTHING;
    END IF;

    RAISE NOTICE 'Payment success notification created for order %', NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================
-- 3. Ensure the trigger exists (it should from migration023)
-- ============================================

DROP TRIGGER IF EXISTS on_payment_status_updated ON orders;
CREATE TRIGGER on_payment_status_updated
  AFTER UPDATE ON orders
  FOR EACH ROW
  EXECUTE FUNCTION notify_admin_payment_success();

-- ============================================
-- 4. Add backend URL setting (optional, for reference)
-- ============================================

COMMENT ON FUNCTION notify_admin_payment_success() IS 'Trigger function that queues order confirmation emails when payment is confirmed';

-- ============================================
-- Migration Complete
-- ============================================
