# 🚨 CRITICAL: Render Production Setup Checklist

## Issue
Payments work on localhost but fail on production (Render) with "Payment verification failed" error.

## Root Cause
Two potential issues:
1. **RPC function bug** - Fixed by running `FIX_PAYMENT_NOW.sql`
2. **Missing environment variables on Render** - Need to verify

---

## ✅ STEP 1: Fix RPC Function in Supabase

1. Open Supabase Dashboard: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl
2. Go to: **SQL Editor** (left sidebar)
3. Click: **New Query**
4. Copy entire contents of: `FIX_PAYMENT_NOW.sql`
5. Paste into SQL Editor
6. Click: **Run** (or press Ctrl+Enter)
7. Verify output shows:
   - ✅ Function Status: EXISTS
   - ✅ Permissions: authenticated, anon, service_role

---

## ✅ STEP 2: Verify Render Environment Variables

1. Open Render Dashboard: https://dashboard.render.com
2. Find your backend service: **kustomkoats-backend**
3. Go to: **Environment** tab (left sidebar)
4. Verify these variables exist and have correct values:

### Required Environment Variables:

```
RAZORPAY_KEY_ID=rzp_live_Tm8zdwG0mHgj7d
RAZORPAY_KEY_SECRET=AWP1CzXtN5YH27u0OqfedDqG

SUPABASE_URL=https://gozoxlueuwnyujvvafdl.supabase.co
SUPABASE_ANON_KEY=<your_anon_key>
SUPABASE_SERVICE_ROLE_KEY=<your_service_role_key>

FRONTEND_URL=https://www.kustomkoats.in
NODE_ENV=production

# SMTP Settings (for emails)
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=orders@kustomkoats.in
SMTP_PASS=<your_smtp_password>
EMAIL_FROM=orders@kustomkoats.in
```

5. If any are missing, click **Add Environment Variable**
6. After adding/changing any variables, Render will automatically redeploy

---

## ✅ STEP 3: Check Render Deployment Status

1. After Step 2, Render should show: "Deploying..."
2. Wait for deployment to complete (usually 2-5 minutes)
3. Look for: **Deploy succeeded** message
4. Check the logs during deployment for any errors

### How to check logs:
1. In Render dashboard, click on your service
2. Go to: **Logs** tab
3. Look for startup messages:
   ```
   ╔═══════════════════════════════════════════════╗
   ║   KustomKoats Backend API Server              ║
   ║   Running on: http://localhost:3001           ║
   ╚═══════════════════════════════════════════════╝
   ```

---

## ✅ STEP 4: Test Payment on Production

1. Go to: https://www.kustomkoats.in
2. Add a product to cart
3. Proceed to checkout
4. Use Razorpay test mode: Amount = ₹1
5. Complete payment
6. Expected result: "Payment successful, order confirmed"
7. If error: Check Step 5 for debugging

---

## ✅ STEP 5: Debug If Still Failing

### A. Check Render Logs (Real-time)
1. In Render dashboard → Logs tab
2. Keep logs open while attempting payment
3. Look for these messages:

**Success indicators:**
```
✅ RAZORPAY_KEY_SECRET is loaded
✅ Payment signature verified for order: <order_id>
✅ Order updated successfully: <order_id>
📧 Emails queued automatically via RPC function
🟢 [RESPONSE] POST /api/payment/verify-razorpay - Status: 200
```

**Error indicators:**
```
❌ CRITICAL: RAZORPAY_KEY_SECRET is not set in environment
❌ Payment signature verification failed
❌ Payment update error: <error_message>
❌ Order not found: <order_id>
```

### B. Check Database Order Status
1. Open Supabase Dashboard → SQL Editor
2. Run: `DIAGNOSE_LATEST_PAYMENT_FAILURE.sql`
3. Check output:
   - **payment_status**: Should be "paid" (not "pending")
   - **order_status**: Should be "confirmed" (not "pending")
   - **razorpay_payment_id**: Should NOT be NULL
   - **diagnosis**: Should show "✅ Payment successful"

### C. Common Issues:

**Issue 1: "RAZORPAY_KEY_SECRET is not set"**
- Solution: Add variable to Render (Step 2)
- Wait for redeploy

**Issue 2: "Payment signature verification failed"**
- Solution: Verify RAZORPAY_KEY_SECRET matches your Razorpay account
- Check if using test vs live keys correctly

**Issue 3: "Failed to update order"**
- Solution: This should be fixed by Step 1
- If still occurring, check RPC function in Supabase

**Issue 4: Order stuck in "pending" status**
- Solution: Run `FIX_STUCK_PAYMENTS.sql` to manually fix past orders
- Future orders should work after Steps 1-2

---

## ✅ STEP 6: Fix Stuck Orders (Optional)

If you have orders where customers paid but status is still "pending":

1. Open Supabase Dashboard → SQL Editor
2. First check: Run `DIAGNOSE_LATEST_PAYMENT_FAILURE.sql`
3. If orders are stuck: Run `FIX_STUCK_PAYMENTS.sql`
4. This will update all pending orders that have razorpay_payment_id

---

## 🎯 Success Criteria

Your payment system is working when:
- ✅ Test payment on production completes successfully
- ✅ Order status changes to "confirmed"
- ✅ Payment status changes to "paid"
- ✅ Customer receives confirmation email
- ✅ You receive admin notification email
- ✅ No errors in Render logs

---

## 📞 Need Help?

If still not working after all steps:
1. Share screenshot of Render logs during payment attempt
2. Share output of `DIAGNOSE_LATEST_PAYMENT_FAILURE.sql`
3. Verify Razorpay dashboard shows the payment
