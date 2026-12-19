# Payment Verification RPC Fix - Application Guide

## Overview

This guide walks you through applying the fix for the critical payment verification bug where Razorpay payments succeed but the `update_order_payment_status` RPC function fails with "Failed to update order" error.

**Bug Impact:**
- Real customer money debited but orders remain in "pending" status
- Payment status stuck at "pending" instead of "paid"
- Customers see "Payment verification failed" error despite successful payment

**Root Cause:**
- RPC function missing `SECURITY DEFINER` to bypass RLS policies
- Missing `search_path = public` causing schema resolution issues
- Insufficient error handling and permissions

## Prerequisites

- Access to Supabase SQL Editor for your project
- Database admin or owner privileges
- Backup of current function (optional but recommended)

## Step 1: Backup Current Function (Optional)

Before applying the fix, you can backup the current function definition:

```sql
-- Run this in Supabase SQL Editor to see current definition
SELECT pg_get_functiondef(oid)
FROM pg_proc
WHERE proname = 'update_order_payment_status';
```

Save the output to a file for rollback if needed.

## Step 2: Apply the Migration

1. Open Supabase SQL Editor for your project
2. Copy the entire contents of `database/migrations/migration046_fix_payment_update_improved.sql`
3. Paste into SQL Editor
4. Click "Run" to execute the migration

**Expected Output:**
```
DROP FUNCTION
CREATE FUNCTION
GRANT
GRANT
GRANT
COMMENT
```

If you see any errors, check the error message and ensure:
- You have sufficient privileges
- The `orders` table exists in the `public` schema
- The `email_queue` table exists
- The `admin_users` table exists

## Step 3: Verify the Function Was Created

Run this query to verify the function exists with correct attributes:

```sql
SELECT 
  p.proname AS function_name,
  pg_get_function_result(p.oid) AS return_type,
  p.prosecdef AS is_security_definer,
  p.proconfig AS settings
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE p.proname = 'update_order_payment_status'
  AND n.nspname = 'public';
```

**Expected Results:**
- `function_name`: `update_order_payment_status`
- `return_type`: `jsonb`
- `is_security_definer`: `true` (this is critical!)
- `settings`: Should include `{search_path=public}`

## Step 4: Verify Permissions

Check that the function has execute permissions for required roles:

```sql
SELECT 
  grantee,
  privilege_type
FROM information_schema.routine_privileges
WHERE routine_name = 'update_order_payment_status'
  AND routine_schema = 'public';
```

**Expected Results:**
You should see EXECUTE permissions for:
- `authenticated`
- `anon`
- `service_role`

## Step 5: Test the Fix

### Test 1: Manual RPC Call (Dry Run)

Create a test order first (or use an existing pending order ID):

```sql
-- Option A: Use an existing pending order
SELECT id, payment_status, order_status 
FROM orders 
WHERE payment_status = 'pending' 
LIMIT 1;

-- Option B: Create a test order (adjust user_id to a real user)
-- INSERT INTO orders (user_id, total_amount, payment_status, order_status)
-- VALUES ('your-user-uuid', 100.00, 'pending', 'pending')
-- RETURNING id;
```

Then test the RPC function:

```sql
-- Replace 'your-order-id' with actual order UUID
SELECT update_order_payment_status(
  'your-order-id'::UUID,
  'paid',
  'confirmed',
  'test_pay_' || gen_random_uuid()::text,
  'test_order_' || gen_random_uuid()::text,
  'test_sig_' || gen_random_uuid()::text
);
```

**Expected Result:**
- Should return a JSONB object with order details
- `payment_status` should be `'paid'`
- `order_status` should be `'confirmed'`
- Razorpay fields should contain the test values

**Verify in Database:**

```sql
-- Check the order was actually updated
SELECT id, payment_status, order_status, razorpay_payment_id
FROM orders
WHERE id = 'your-order-id';
```

**Check Email Queue:**

```sql
-- Verify emails were queued
SELECT email_type, recipient_email, status, created_at
FROM email_queue
WHERE (metadata->>'order_id')::uuid = 'your-order-id'
ORDER BY created_at DESC;
```

You should see 3 entries:
1. `order_confirmation` for customer
2. `order_notification_business` for orders@kustomkoats.in
3. `order_notification_admin` for each admin user

### Test 2: Full Payment Flow (End-to-End)

1. Start your backend server: `cd backend && npm start`
2. Start your frontend: `cd frontend && npm run dev`
3. Place a test order with ₹1 amount
4. Complete Razorpay payment in test mode
5. Watch backend terminal for logs

**Expected Backend Logs:**
```
Payment verification initiated
Signature verified successfully
Calling RPC: update_order_payment_status
✅ Order updated successfully
Order status: confirmed
Payment status: paid
```

**Expected Frontend:**
- Should redirect to order confirmation page
- Should show "Payment successful" message
- Should display order details

**Expected Database State:**
```sql
-- Check the real order
SELECT 
  id,
  payment_status,
  order_status,
  razorpay_payment_id,
  razorpay_order_id,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 1;
```

### Test 3: Error Handling (Preservation)

Verify that error handling still works correctly:

**Test Non-Existent Order:**

```sql
-- Should raise exception "Order not found"
SELECT update_order_payment_status(
  'aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee'::UUID,
  'paid',
  'confirmed',
  'test_pay',
  'test_order',
  'test_sig'
);
```

**Expected:** Error message "Order not found: aaaaaaaa-bbbb-cccc-dddd-eeeeeeeeeeee"

## Step 6: Monitor Production

After applying the fix in production:

1. Monitor Supabase logs for any RPC errors
2. Check that new orders are being updated correctly
3. Verify email notifications are being sent
4. Monitor backend logs for payment verification success messages

**Query to Check Recent Orders:**

```sql
SELECT 
  id,
  created_at,
  payment_status,
  order_status,
  razorpay_payment_id IS NOT NULL AS has_razorpay_payment
FROM orders
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC;
```

**Query to Check Failed Payments:**

```sql
-- Orders with Razorpay payment ID but still pending
SELECT 
  id,
  created_at,
  payment_status,
  order_status,
  razorpay_payment_id
FROM orders
WHERE razorpay_payment_id IS NOT NULL
  AND payment_status = 'pending'
ORDER BY created_at DESC;
```

## Troubleshooting

### Issue: "permission denied for table orders"

**Solution:** Ensure the function owner has UPDATE privileges on orders table:

```sql
-- Grant privileges to function owner (usually postgres or your admin user)
GRANT SELECT, UPDATE ON orders TO postgres;
```

### Issue: "relation 'orders' does not exist"

**Solution:** Verify search_path is set correctly:

```sql
-- Check function definition
SELECT pg_get_functiondef(oid)
FROM pg_proc
WHERE proname = 'update_order_payment_status';
```

Should contain `SET search_path = public`

### Issue: Function returns NULL

**Solution:** This usually means RLS policy is still blocking. Verify SECURITY DEFINER:

```sql
-- Check if SECURITY DEFINER is set
SELECT prosecdef 
FROM pg_proc 
WHERE proname = 'update_order_payment_status';
```

Should return `true`

### Issue: Email notifications not sent

**Solution:** Check if email_queue inserts are working:

```sql
-- Verify email_queue table exists and is accessible
SELECT COUNT(*) FROM email_queue;

-- Check recent email queue entries
SELECT * FROM email_queue ORDER BY created_at DESC LIMIT 10;
```

## Rollback (If Needed)

If you need to rollback to the previous version:

1. Find your backup from Step 1
2. Run the backed-up CREATE FUNCTION statement in SQL Editor
3. Verify by testing a payment

Alternatively, if you have migration045 as a known-good version:

```sql
-- Restore from migration045
\i database/migrations/migration045_fix_payment_update.sql
```

## Success Criteria

The fix is successfully applied when:

✅ RPC function has `SECURITY DEFINER` attribute  
✅ RPC function has `search_path = public` setting  
✅ Execute permissions granted to authenticated, anon, service_role  
✅ Manual RPC test returns order JSONB (not NULL or error)  
✅ Test payment flow completes successfully end-to-end  
✅ Order status changes from "pending" to "confirmed"  
✅ Payment status changes from "pending" to "paid"  
✅ Email notifications are queued (3 entries in email_queue)  
✅ Error handling works (non-existent order raises exception)  
✅ Backend logs show "✅ Order updated successfully"  

## Next Steps

After successful verification:

1. Document the fix in your internal knowledge base
2. Update any monitoring/alerting for payment failures
3. Consider adding automated tests for payment flow
4. Review other RPC functions for similar issues
5. Update your deployment procedures to include this migration

## Support

If you encounter issues not covered in this guide:

1. Check Supabase logs for detailed error messages
2. Review PostgreSQL documentation on SECURITY DEFINER functions
3. Examine RLS policies on orders table for conflicts
4. Contact your database administrator or Supabase support

---

**Migration File:** `database/migrations/migration046_fix_payment_update_improved.sql`  
**Spec Document:** `.kiro/specs/payment-verification-rpc-failure/bugfix.md`  
**Requirements Addressed:** 2.1, 2.2, 2.3
