# ✅ EMAIL SYSTEM - SETUP & VERIFICATION GUIDE

## 🎯 Goal
Ensure order confirmation emails are sent automatically to:
1. **Customer** (the person who placed the order)
2. **Business email** (`orders@kustomkoats.in`)
3. **All admin users** (from admin_users table)

---

## 📋 STEP 1: Check Current Email System Status

### Run this SQL in Supabase SQL Editor:
1. Go to Supabase Dashboard → SQL Editor
2. Open file: `CHECK_EMAIL_STATUS.sql`
3. Copy all content and run it

**What to look for:**
- ✅ `email_queue` table exists
- ✅ Trigger `send_order_emails_on_payment` exists
- ✅ Function `send_order_confirmation_emails()` exists
- ✅ Admin users are listed

**If triggers are MISSING**, proceed to Step 2.
**If triggers EXIST**, skip to Step 3.

---

## 📋 STEP 2: Restore Email Triggers (If Missing)

### Run this SQL in Supabase SQL Editor:
1. Go to Supabase Dashboard → SQL Editor
2. Open file: `RESTORE_EMAILS.sql`
3. Copy all content and run it
4. You should see: ✅ "Email triggers restored! Emails will be sent automatically now."

**What this does:**
- Creates a database trigger that automatically queues emails when payment_status changes to 'paid'
- Queues 3 types of emails: customer confirmation, business notification, admin notifications

---

## 📋 STEP 3: Verify Backend Email Processor is Running

### Your backend server automatically starts the email processor!

**Check backend console logs** (when you start the server):
```
╔═══════════════════════════════════════════════╗
║   KustomKoats Backend API Server              ║
║   Running on: http://localhost:3001           ║
╚═══════════════════════════════════════════════╝

🚀 Starting email queue processor...
✅ Email queue processor started (interval: 60000ms)
```

**What it does:**
- Runs every 60 seconds
- Fetches pending emails from `email_queue` table
- Sends them via SMTP (orders@kustomkoats.in)
- Marks them as 'sent' in database

---

## 📋 STEP 4: Test with a Real Order

### Place a test order:
1. Go to `http://localhost:5173` (or your live site)
2. Add a product to cart
3. Checkout and complete payment
4. After payment success, **wait 60 seconds**

### Check if emails were queued:
Run this SQL in Supabase:
```sql
SELECT 
  recipient_email,
  email_type,
  status,
  created_at,
  sent_at,
  error_message
FROM email_queue
ORDER BY created_at DESC
LIMIT 20;
```

**Expected results** (for 1 order):
- 1 row with `email_type = 'order_confirmation'` (customer)
- 1 row with `email_type = 'order_notification_business'` (orders@kustomkoats.in)
- Multiple rows with `email_type = 'new_order_admin'` (one per admin)

**Check status:**
- `status = 'pending'` → Waiting to be sent
- `status = 'processing'` → Currently being sent
- `status = 'sent'` → Successfully sent! ✅
- `status = 'failed'` → Error occurred (check `error_message` column)

---

## 📋 STEP 5: Verify Emails Were Actually Sent

### Check your email inboxes:
1. **Customer email** - Check the email used during checkout
2. **Business email** - Check `orders@kustomkoats.in` inbox (Hostinger webmail)
3. **Admin emails** - Check all admin user inboxes

**Check spam/junk folders** if you don't see emails in inbox!

---

## 🔍 Troubleshooting

### Problem: Emails not being queued at all

**Solution:** Email triggers are not installed.
- Run `RESTORE_EMAILS.sql` in Supabase SQL Editor
- Verify by running `CHECK_EMAIL_STATUS.sql`

### Problem: Emails stuck in 'pending' status

**Solution:** Backend email processor not running.
- Restart your backend server
- Check console logs for "✅ Email queue processor started"
- Wait 60 seconds for processor to run

### Problem: Emails have 'failed' status

**Solution:** SMTP configuration issue.
- Check `backend/.env` file has correct SMTP credentials:
  ```
  SMTP_HOST=smtp.hostinger.com
  SMTP_PORT=465
  SMTP_USER=orders@kustomkoats.in
  SMTP_PASS=Orders1010@.com
  ```
- Verify SMTP credentials are correct in Hostinger
- Check `error_message` column in `email_queue` table for details

### Problem: Backend not starting email processor

**Solution:** Check backend logs for errors.
- Look for: `❌ Failed to start email queue processor:`
- Check if `backend/src/services/emailQueueProcessor.js` file exists
- Restart backend server

---

## 📊 Who Receives Emails?

### For every paid order:

**1. Customer (1 email)**
- Email address: From `guest_email` column (guest checkout) OR from `auth.users` table (logged-in user)
- Email type: `order_confirmation`
- Subject: `Order Confirmed #[ORDER_ID] — KUSTOM KOATS`
- Content: Order details, total amount, thank you message

**2. Business (1 email)**
- Email address: `orders@kustomkoats.in`
- Email type: `order_notification_business`
- Subject: `New Order #[ORDER_ID] — ₹[AMOUNT]`
- Content: Order details, customer info

**3. All Admins (multiple emails, one per admin)**
- Email addresses: All users in `admin_users` table with `role = 'admin'`
- Email type: `new_order_admin`
- Subject: `New Order #[ORDER_ID] — ₹[AMOUNT]`
- Content: Order details, customer info

---

## ✅ Quick Verification Checklist

- [ ] Ran `CHECK_EMAIL_STATUS.sql` in Supabase
- [ ] Confirmed email triggers exist
- [ ] Ran `RESTORE_EMAILS.sql` if triggers were missing
- [ ] Backend server is running and showing "Email queue processor started"
- [ ] Placed a test order with successful payment
- [ ] Waited 60 seconds after payment
- [ ] Checked `email_queue` table - emails are queued
- [ ] Checked `email_queue` table - emails status changed to 'sent'
- [ ] Received emails in customer, business, and admin inboxes

---

## 🎉 Success!

If all steps are complete and emails are being received, your automatic email system is working! 🎊

Every future order with `payment_status = 'paid'` will automatically send emails to customer + business + all admins.
