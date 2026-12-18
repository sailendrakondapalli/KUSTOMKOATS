-- ========================================================================
-- ABSOLUTE FINAL FIX - This fixes the COALESCE error in the TRIGGERS
-- Run this in Supabase SQL Editor
-- ========================================================================

-- The problem is in the triggers from migration044
-- They have: COALESCE(NEW.display_order_id, NEW.id)
-- But display_order_id is TEXT/INT and NEW.id is UUID - type mismatch!

-- Step 1: Drop the problematic trigger
DROP TRIGGER IF EXISTS send_order_emails_on_payment ON orders;

-- Step 2: Recreate the trigger function with fixed COALESCE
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
        recipient_name,
        email_type,
        priority,
        subject,
        html_content,
        status,
        metadata
      ) VALUES (
        customer_email,
        COALESCE(customer_name, 'Customer'),
        'order_confirmation',
        'Order Confirmed #' || COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT) || ' — KUSTOM KOATS',
        format($template$
<!DOCTYPE html>
<html><body>
<h2>Thank you for your order!</h2>
<p>Dear %s,</p>
<p>Your order #%s has been confirmed.</p>
<p><strong>Total Amount:</strong> ₹%s</p>
<p>Order ID: %s</p>
<p>Thank you for shopping with KUSTOM KOATS!</p>
</body></html>
$template$,
          COALESCE(customer_name, 'Customer'),
          COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          NEW.total_amount::TEXT,
          NEW.id::TEXT
        ),
        'pending',
        jsonb_build_object(
          'order_id', NEW.id::TEXT,
          'display_order_id', COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT),
          'total_amount', NEW.total_amount,
          'items', order_items,
          'customer_email', customer_email,
          'trigger_emails', true
        )
      );
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Failed to queue customer email: %', SQLERRM;
    END;

    -- Business notification email
    BEGIN
      INSERT INTO email_queue (
        recipient_email,
        recipient_name,
        email_type,
        priority,
        subject,
        html_content,
        status,
        metadata
      ) VALUES (
        'orders@kustomkoats.in',
        'KUSTOM KOATS',
        'order_notification_business',
        'New Order #' || COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT) || ' — ₹' || NEW.total_amount,
        format($template$
<!DOCTYPE html>
<html><body>
<h2>New Order Received</h2>
<p>Order #%s</p>
<p>Customer: %s (%s)</p>
<p><strong>Total:</strong> ₹%s</p>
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
          'total_amount', NEW.total_amount,
          'items', order_items,
          'customer_email', customer_email
        )
      );
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Failed to queue business email: %', SQLERRM;
    END;

    -- Admin notification emails
    BEGIN
      INSERT INTO email_queue (
        recipient_email,
        recipient_name,
        email_type,
        priority,
        subject,
        html_content,
        status,
        metadata
      )
      SELECT
        au.email,
        'Admin',
        'new_order_admin',
        'New Order #' || COALESCE(NEW.display_order_id::TEXT, NEW.id::TEXT) || ' — ₹' || NEW.total_amount,
        format($template$
<!DOCTYPE html>
<html><body>
<h2>New Order Received</h2>
<p>Order #%s</p>
<p>Customer: %s (%s)</p>
<p><strong>Total:</strong> ₹%s</p>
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
          'total_amount', NEW.total_amount,
          'items', order_items,
          'customer_email', customer_email
        )
      FROM auth.users au
      WHERE EXISTS (
        SELECT 1 FROM admin_users WHERE user_id = au.id AND role = 'admin'
      );
    EXCEPTION
      WHEN OTHERS THEN
        RAISE NOTICE 'Failed to queue admin emails: %', SQLERRM;
    END;

  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 3: Create the trigger
CREATE TRIGGER send_order_emails_on_payment
  AFTER INSERT OR UPDATE OF payment_status ON orders
  FOR EACH ROW
  EXECUTE FUNCTION send_order_confirmation_emails();

-- Step 4: Verify
SELECT 'Trigger fixed! Try payment now.' AS result;
