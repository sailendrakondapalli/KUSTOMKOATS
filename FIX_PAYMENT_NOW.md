# Fix Payment Verification Issue - Quick Guide

## Problem
After successful Razorpay payment (money debited), the order stays in "pending" status instead of "confirmed" because the database RPC function `update_order_payment_status` is failing.

## Solution (2 Steps)

### Step 1: Update Database Function
1. Open Supabase Dashboard: https://supabase.com/dashboard
2. Go to your KUSTOMKOATS project
3. Click "SQL Editor" in the left sidebar
4. Click "New Query"
5. Copy the entire contents of `FIX_PAYMENT_VERIFICATION.sql` file
6. Paste it into the SQL Editor
7. Click "Run" or press `Ctrl+Enter`
8. You should see "Success. No rows returned"

### Step 2: Test the Fix
Run this command in the backend folder:
```bash
cd backend
node test-payment-verification.js
```

This will:
- ✅ Check if the RPC function exists
- ✅ Create a test order
- ✅ Update it using the RPC function
- ✅ Verify the update worked
- ✅ Check if emails were queued
- ✅ Clean up the test data

If all tests pass, your payment verification is fixed!

### Step 3: Test with Real Payment
1. Make sure your backend is running: `node server.js`
2. Go to your website
3. Try a ₹1 test payment
4. After payment success, check:
   - Order status should be "confirmed"
   - Payment status should be "paid"
   - You should receive confirmation emails

## What Was Wrong?

The RPC function `update_order_payment_status` either:
1. Didn't exist in the database, OR
2. Had errors that prevented it from updating orders, OR
3. Wasn't properly handling email notifications

The new SQL script fixes all these issues by:
- Creating a robust RPC function with proper error handling
- Including email queueing directly in the function
- Using `SECURITY DEFINER` to bypass RLS issues
- Adding detailed logging for debugging
- Handling both user and guest orders

## Still Having Issues?

If you still see errors after running the fix:

1. Check backend logs when you try a payment
2. Look for any error messages in the browser console
3. Run the test script again to see which step fails
4. Check Supabase logs (Dashboard → Logs → Database)

## Need Help?

Share:
1. The output from `test-payment-verification.js`
2. Any error messages from the backend logs
3. Any error messages from the browser console
