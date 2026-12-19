# Payment Flow Testing Checklist

## ✅ What's Been Fixed

1. **RPC Function** - `update_order_payment_status` works correctly
2. **Email Queueing** - 3 emails queued automatically after payment
3. **SMTP Configuration** - Added to Render environment variables
4. **Render Service** - Should have auto-restarted after adding env vars

---

## 🧪 Testing Steps

### Step 1: Verify SMTP Configuration (In Render)

1. Go to Render Dashboard → Backend Service
2. Click "Environment" tab
3. Confirm these variables exist:
   - ✅ `SMTP_HOST` = smtp.hostinger.com
   - ✅ `SMTP_PORT` = 465
   - ✅ `SMTP_USER` = orders@kustomkoats.in
   - ✅ `SMTP_PASS` = Orders1010@.com

4. Check "Events" tab - should show:
   ```
   Deploy live (triggered by environment variable update)
   ```

### Step 2: Check Render Logs

1. Go to Render Dashboard → Backend Service → Logs
2. Look for email-related messages
3. **Before SMTP fix**, you saw:
   ```
   ❌ Failed: order_confirmation → bugtest@kustomkoats.in: SMTP configuration is incomplete
   ```
4. **After SMTP fix**, you should see:
   ```
   ✅ Email sent successfully: order_confirmation → customer@example.com
   ```

### Step 3: Check if Old Pending Emails Are Being Retried

The 3 emails from your test payment (`4413aa60-6d6d-47c8-ad61-b6b54b4445fd`) should be retrying:

1. Open Supabase SQL Editor
2. Run the query from `VERIFY_EMAIL_SENDING_NOW.sql`
3. Look at the "TEST PAYMENT ORDER" section
4. Check if status changed from `pending` to `sent`

**Expected Result**:
- All 3 emails should now have `status = 'sent'`
- `sent_at` timestamp should be recent (after you added SMTP vars)
- `error_message` should be NULL

### Step 4: Check Your Email Inboxes

After SMTP config and retry (up to 10 minutes):

1. **Customer Email** (`bugtest@kustomkoats.in` or the test email you used)
   - Should receive: **Order Confirmation** email
   - Subject: `Order Confirmed #4413aa60... — KUSTOM KOATS`

2. **Business Email** (`orders@kustomkoats.in`)
   - Should receive: **New Order Notification**
   - Subject: `New Order #4413aa60... — ₹100`

3. **Admin Email** (`sailendrakondapalli@gmail.com`)
   - Should receive: **Admin Order Notification**
   - Subject: `New Order #4413aa60... — ₹100`

### Step 5: Test With New Payment (Recommended)

To fully test the fixed system:

1. Go to your production site: https://www.kustomkoats.in
2. Add a small item to cart
3. Proceed to checkout
4. Complete payment using Razorpay (₹1 or small amount)
5. Watch for:
   - ✅ Payment success message (not "verification failed")
   - ✅ Order confirmed in database
   - ✅ 3 emails sent immediately

---

## 📊 SQL Queries to Run

### Query 1: Check Email Status
```sql
-- Run this in Supabase SQL Editor
SELECT 
  email_type,
  recipient_email,
  subject,
  status,
  attempts,
  error_message,
  sent_at,
  created_at
FROM email_queue
WHERE order_id = '4413aa60-6d6d-47c8-ad61-b6b54b4445fd'
ORDER BY created_at DESC;
```

**Expected Result**:
```
email_type                  | status | attempts | error_message
---------------------------|--------|----------|---------------
order_confirmation         | sent   | 2        | NULL
order_notification_business| sent   | 2        | NULL
order_notification_admin   | sent   | 2        | NULL
```

### Query 2: Check Latest Order
```sql
-- Check most recent order
SELECT 
  id,
  total_amount,
  payment_status,
  order_status,
  created_at,
  razorpay_payment_id
FROM orders
ORDER BY created_at DESC
LIMIT 1;
```

**Expected Result**:
```
payment_status: paid
order_status: confirmed
razorpay_payment_id: pay_xxxxx (not NULL)
```

### Query 3: Count Email Statistics
```sql
-- Email statistics
SELECT 
  status,
  COUNT(*) as count,
  COUNT(DISTINCT order_id) as orders_affected
FROM email_queue
GROUP BY status
ORDER BY count DESC;
```

**Expected Result**:
```
status  | count | orders_affected
--------|-------|----------------
sent    | 90    | 30
pending | 0     | 0
failed  | 0     | 0
```

---

## ✅ Success Criteria

### Payment Processing
- ✅ Razorpay payment completes successfully
- ✅ No "Payment verification failed" error shown to customer
- ✅ Order status = "confirmed" in database
- ✅ Payment status = "paid" in database
- ✅ Razorpay payment ID, order ID, signature stored

### Email Sending
- ✅ 3 emails queued immediately after payment
- ✅ All 3 emails sent successfully (status = 'sent')
- ✅ Customer receives order confirmation
- ✅ Business receives order notification
- ✅ Admin receives order notification
- ✅ No SMTP errors in Render logs
- ✅ Email content is correct (order details, amounts, etc.)

---

## 🐛 Troubleshooting

### If Emails Still Not Sending

1. **Check Render Service Restarted**
   - Go to Render → Events tab
   - Should see "Deploy live" after env var update
   - If not, manually restart: "Manual Deploy" → "Deploy latest commit"

2. **Check SMTP Credentials Are Correct**
   - Host: `smtp.hostinger.com` (not smtp.gmail.com)
   - Port: `465` (not 587)
   - User: `orders@kustomkoats.in` (complete email)
   - Pass: Correct password without extra spaces

3. **Check Render Logs for New Errors**
   - Look for "SMTP" or "email" in logs
   - Look for authentication errors
   - Look for connection timeout errors

4. **Test SMTP Connection Manually**
   - Create a test script on Render
   - Or use an SMTP testing tool
   - Verify credentials work outside of your app

### If Payment Still Fails

1. **Check RPC Function in Supabase**
   ```sql
   SELECT prosecdef FROM pg_proc WHERE proname = 'update_order_payment_status';
   ```
   Should return: `true` (SECURITY DEFINER enabled)

2. **Check for Database Errors**
   - Open Supabase → Logs
   - Filter by "Error"
   - Look for RPC-related errors

3. **Check Razorpay Configuration**
   - Verify `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in Render
   - Ensure they match your Razorpay dashboard
   - Check if using test mode vs live mode correctly

---

## 📝 Next Steps After Verification

Once everything works:

1. ✅ Mark all tasks complete in `tasks.md`
2. ✅ Document the fix in project notes
3. ✅ Monitor production orders for 24-48 hours
4. ✅ Delete all the temporary SQL files (FIX_*.sql, CHECK_*.sql)
5. ✅ Archive migration files
6. ✅ Update team on fix deployment

---

## 🎉 Expected Timeline

- **Immediate**: RPC function works, emails queued
- **Within 10 minutes**: Pending emails retry and send (after SMTP config added)
- **New orders**: Emails send immediately on payment success

**Current Status**: 
- Payment bug: ✅ FIXED
- Email queueing: ✅ WORKING
- SMTP config: ✅ ADDED TO RENDER
- Email sending: ⏳ WAITING FOR VERIFICATION (check in 10 minutes)
