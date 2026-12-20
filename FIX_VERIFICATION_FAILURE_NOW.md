# 🚨 PAYMENT VERIFICATION STILL FAILING - HERE'S THE FIX

## Problem Identified

The Edge Function is deployed ✅ and Razorpay secret is set ✅, BUT the **RPC function has a bug** that causes it to fail for guest orders.

### The Bug

The current `update_order_payment_status` function tries to:
```sql
JOIN auth.users u ON o.user_id = u.id
```

But if the order is a **guest checkout** (no user account):
- `user_id` is NULL
- JOIN returns NULL
- Email inserts fail
- RPC function returns error
- Edge Function gets error
- Website shows "Payment verification failed"

---

## ✅ THE FIX (3 Steps)

### Step 1: Diagnose the Problem (Optional)

Go to Supabase Dashboard → SQL Editor and run:

**File**: `DIAGNOSE_PAYMENT_FAILURE_NOW.sql`

This will show:
- Your latest order
- Whether it's a guest order or registered user
- If RPC function exists
- Exact error message when RPC is called

### Step 2: Fix the RPC Function

Go to Supabase Dashboard → SQL Editor and run:

**File**: `FIX_RPC_FOR_GUEST_ORDERS.sql`

This will:
1. Drop the buggy RPC function
2. Create a new fixed version that handles BOTH:
   - Registered user orders (has `user_id`)
   - Guest orders (has `guest_email` but no `user_id`)
3. Grant proper permissions
4. Test that it works

### Step 3: Fix Your Stuck Payment(s)

After fixing the RPC function, manually fix any stuck payments:

#### 3a. Find Stuck Payments

```sql
SELECT 
  id,
  CASE 
    WHEN guest_email IS NOT NULL THEN guest_email
    ELSE (SELECT email FROM auth.users WHERE id = orders.user_id)
  END as customer_email,
  payment_status,
  order_status,
  total_amount,
  created_at
FROM orders
WHERE payment_status = 'pending'
  AND created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;
```

#### 3b. Fix Each Stuck Payment

Replace `YOUR_ORDER_ID_HERE` with the UUID from above:

```sql
-- Call the FIXED RPC function to update the order and queue emails
SELECT update_order_payment_status(
  'YOUR_ORDER_ID_HERE'::uuid,
  'paid',
  'confirmed',
  'manual_fix',
  'manual_fix',
  'manual_fix'
);

-- Verify it worked
SELECT 
  id,
  payment_status,
  order_status
FROM orders
WHERE id = 'YOUR_ORDER_ID_HERE'::uuid;
```

Should show:
- `payment_status` = 'paid' ✅
- `order_status` = 'confirmed' ✅

---

## 🧪 Test New Payment

After completing Steps 1-3:

1. Go to your website: https://www.kustomkoats.in
2. Add ₹1 test item to cart
3. Try guest checkout (don't login)
4. Complete payment
5. Should show **"Payment Successful!"** ✅

---

## 🔍 Check Edge Function Logs

To see detailed error messages from the Edge Function:

1. Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions
2. Click **verify-razorpay-payment**
3. Click **Logs** tab
4. Look for recent errors (red messages)

You should see errors like:
```
❌ Payment update error: null value in column ... violates not-null constraint
```

This confirms the RPC function was failing due to NULL email/user_id.

After fixing the RPC function, new logs should show:
```
✅ Payment signature verified for order: xxx
✅ Order updated successfully: xxx
📧 Emails queued automatically via RPC function
```

---

## 📊 Verify Email Queue

After a successful payment, check that emails were queued:

```sql
SELECT 
  email_type,
  recipient_email,
  recipient_name,
  priority,
  status,
  created_at
FROM email_queue
ORDER BY created_at DESC
LIMIT 10;
```

You should see 3 emails per order:
1. `order_confirmation` → customer email
2. `order_notification_business` → orders@kustomkoats.in
3. `order_notification_admin` → sailendrakondapalli@gmail.com

---

## ⚡ Why This Happened

Your website allows **guest checkout** (users can order without creating an account). The original RPC function was written assuming all orders have a `user_id`, but guest orders have:
- `user_id` = NULL
- `guest_email` = customer's email
- `guest_name` = customer's name

The fixed RPC function now checks BOTH:
```sql
COALESCE(guest_email, (SELECT email FROM auth.users WHERE id = orders.user_id))
```

This works for:
- ✅ Registered users (gets email from auth.users)
- ✅ Guest orders (gets email from guest_email)

---

## 🎯 Complete Checklist

- [x] Edge Function deployed (`verify-razorpay-payment`)
- [x] Razorpay secret configured (`RAZORPAY_KEY_SECRET`)
- [ ] Run `DIAGNOSE_PAYMENT_FAILURE_NOW.sql` (see the problem)
- [ ] Run `FIX_RPC_FOR_GUEST_ORDERS.sql` (fix RPC function)
- [ ] Fix stuck payments using fixed RPC function
- [ ] Test new payment (guest checkout)
- [ ] Verify emails are queued
- [ ] Check Edge Function logs show success

---

## 🆘 If Still Not Working

### Check Browser Console

Open browser developer tools (F12) and look at Console tab during payment. You might see:

```
Error verifying payment: Error: Failed to update order
```

If you see this AFTER running the fix, the problem might be:
1. Email_queue table columns don't match (missing `recipient_name`, `metadata`, `priority`)
2. RPC permissions issue (run GRANT commands again)
3. Edge Function cache (redeploy Edge Function)

### Redeploy Edge Function

If RPC function is fixed but Edge Function still fails:

```bash
cd c:\Users\saile\Desktop\huhu\KUSTOMKOATS
supabase functions deploy verify-razorpay-payment --no-verify-jwt
```

The `--no-verify-jwt` flag ensures it works for guest users.

### Check Email Queue Table Schema

```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'email_queue'
ORDER BY ordinal_position;
```

Required columns:
- `recipient_email` (text)
- `recipient_name` (text)
- `email_type` (text)
- `priority` (integer)
- `metadata` (jsonb)
- `status` (text, default 'pending')

If any are missing, the RPC function will fail when inserting emails.

---

## 📞 Quick Summary

**Problem**: RPC function fails for guest orders because it expects `user_id` to exist  
**Solution**: Fixed RPC function that handles both guest and registered users  
**Files to Run**:
1. `DIAGNOSE_PAYMENT_FAILURE_NOW.sql` (see problem)
2. `FIX_RPC_FOR_GUEST_ORDERS.sql` (fix it)
3. Use fixed RPC to update stuck payments  
4. Test new payment as guest  

**After Fix**: All payments (guest and registered) will work automatically! 🚀

---

**Created**: Just now  
**Status**: RPC function bug identified and fix ready  
**Action Required**: Run FIX_RPC_FOR_GUEST_ORDERS.sql in Supabase SQL Editor
