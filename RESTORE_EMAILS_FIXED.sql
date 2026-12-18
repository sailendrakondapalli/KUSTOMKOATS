-- ========================================================================
-- RESTORE EMAIL FUNCTIONALITY - FIXED VERSION
-- This works WITHOUT admin_users table
-- Run this in Supabase SQL Editor
-- ========================================================================

-- Create the trigger function with FIXED COALESCE (all values cast to TEXT first)
CREATE OR REPLACE FUNCTION send_order_confirmation_emails()
RETURNS TRIGGER AS $$
DECLARE
  customer_email TEXT;
  customer_name TEXT;
  order_items JSONB;
BEGIN
  -- Only send emails when payment status changes to 'paid'
  IF (TG_OP = 'UPDATE' AND OLD.payment_status != 'paid' AND NEW.payment_status = 'paid') OR
     (TG_OP = 'INSERT' AND NEW.payment_status = 'paid') THEN
    
    -- Get customer email
    IF NEW.user_id IS NOT NULL THEN
      SELECT email INTO customer_email FROM auth.users WHERE id = NEW.user_id;
      customer_name := customer_email;
    ELSE
      customer_email := NEW.guest_email;
      customer_name := COALESCE(NEW.guest_name, 'Customer');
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

    -- Customer confirmation email
    BEGIN
      INSERT INTO email_queue (
        recipient_email,
        email_type,
        subject,
        html_content,
        status,
        metadata
      ) VALUES (
        customer_email,
        'order_confirmation',
        'Order Confirmed #' || COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT) || ' — KUSTOM KOATS',
        format($template$
<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; padding: 20px;">
<h2 style="color: #4CAF50;">Thank you for your order!</h2>
<p>Dear %s,</p>
<p>Your order <strong>#%s</strong> has been confirmed and is being processed.</p>
<div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
  <p style="margin: 5px 0;"><strong>Order Number:</strong> %s</p>
  <p style="margin: 5px 0;"><strong>Total Amount:</strong> ₹%s</p>
</div>
<p>Thank you for shopping with KUSTOM KOATS!</p>
<hr style="margin: 20px 0; border: none; border-top: 1px solid #ddd;">
<p style="font-size: 12px; color: #666;">
  If you have any questions, contact us at orders@kustomkoats.in
</p>
</body></html>
$template$,
          COALESCE(customer_name, 'Customer'),
          COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          NEW.total_amount::TEXT
        ),
        'pending',
        jsonb_build_object(
          'order_id', NEW.id::TEXT,
          'display_order_id', COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          'total_amount', NEW.total_amount::TEXT,
          'items', order_items,
          'customer_email', customer_email,
          'trigger_emails', true
        )
      );
      
      RAISE NOTICE '✅ Customer email queued: %', customer_email;
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE '❌ Failed to queue customer email: %', SQLERRM;
    END;

    -- Business notification email (orders@kustomkoats.in)
    BEGIN
      INSERT INTO email_queue (
        recipient_email,
        email_type,
        subject,
        html_content,
        status,
        metadata
      ) VALUES (
        'orders@kustomkoats.in',
        'order_notification_business',
        'New Order #' || COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT) || ' — ₹' || NEW.total_amount::TEXT,
        format($template$
<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; padding: 20px;">
<h2 style="color: #2196F3;">New Order Received</h2>
<div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
  <p style="margin: 5px 0;"><strong>Order Number:</strong> #%s</p>
  <p style="margin: 5px 0;"><strong>Customer:</strong> %s</p>
  <p style="margin: 5px 0;"><strong>Email:</strong> %s</p>
  <p style="margin: 5px 0;"><strong>Total:</strong> ₹%s</p>
</div>
<p>Please process this order in the admin dashboard.</p>
</body></html>
$template$,
          COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          COALESCE(customer_name, 'Customer'),
          COALESCE(customer_email, 'No email'),
          NEW.total_amount::TEXT
        ),
        'pending',
        jsonb_build_object(
          'order_id', NEW.id::TEXT,
          'display_order_id', COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          'total_amount', NEW.total_amount::TEXT,
          'items', order_items,
          'customer_email', customer_email
        )
      );
      
      RAISE NOTICE '✅ Business email queued: orders@kustomkoats.in';
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE '❌ Failed to queue business email: %', SQLERRM;
    END;

    -- Admin email (sailendrakondapalli@gmail.com from .env)
    BEGIN
      INSERT INTO email_queue (
        recipient_email,
        email_type,
        subject,
        html_content,
        status,
        metadata
      ) VALUES (
        'sailendrakondapalli@gmail.com',
        'new_order_admin',
        'New Order #' || COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT) || ' — ₹' || NEW.total_amount::TEXT,
        format($template$
<!DOCTYPE html>
<html><body style="font-family: Arial, sans-serif; padding: 20px;">
<h2 style="color: #FF9800;">New Order Alert</h2>
<div style="background-color: #f5f5f5; padding: 15px; border-radius: 5px; margin: 20px 0;">
  <p style="margin: 5px 0;"><strong>Order Number:</strong> #%s</p>
  <p style="margin: 5px 0;"><strong>Customer:</strong> %s (%s)</p>
  <p style="margin: 5px 0;"><strong>Total:</strong> ₹%s</p>
</div>
<p>View order details in the admin dashboard.</p>
</body></html>
$template$,
          COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          COALESCE(customer_name, 'Customer'),
          COALESCE(customer_email, 'No email'),
          NEW.total_amount::TEXT
        ),
        'pending',
        jsonb_build_object(
          'order_id', NEW.id::TEXT,
          'display_order_id', COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          'total_amount', NEW.total_amount::TEXT,
          'items', order_items,
          'customer_email', customer_email,
          'admin_email', 'sailendrakondapalli@gmail.com'
        )
      );
      
      RAISE NOTICE '✅ Admin email queued: sailendrakondapalli@gmail.com';
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE '❌ Failed to queue admin email: %', SQLERRM;
    END;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop old trigger if exists
DROP TRIGGER IF EXISTS send_order_emails_on_payment ON orders;

-- Create the trigger
CREATE TRIGGER send_order_emails_on_payment
  AFTER INSERT OR UPDATE OF payment_status ON orders
  FOR EACH ROW
  EXECUTE FUNCTION send_order_confirmation_emails();

-- Verify
SELECT '✅ Email triggers restored! Emails will be sent automatically now.' AS result;
SELECT '📧 Emails will be sent to:' AS info;
SELECT '   1. Customer (from order)' AS recipient;
SELECT '   2. orders@kustomkoats.in' AS recipient;
SELECT '   3. sailendrakondapalli@gmail.com (admin)' AS recipient;
