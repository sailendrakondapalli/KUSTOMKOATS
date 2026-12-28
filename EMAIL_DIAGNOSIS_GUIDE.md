# 📧 Email System Diagnosis Guide

## Quick Answer: Are Emails Sending After Payment?

To find out **WHY** or **IF** emails are sending after payment, follow these steps:

---

## Step 1: Run the Diagnostic SQL

1. Open **Supabase Dashboard** → **SQL Editor**
2. Open the file: `DIAGNOSE_EMAIL_SYSTEM_NOW.sql`
3. Copy all the SQL and paste it into Supabase
4. Click **Run**

This will show you:
- Recent orders and their payment status
- Whether emails are being queued
- Whether emails are being sent
- Any errors or issues

---

## Step 2: Interpret the Results

### ✅ **GOOD SIGNS** (Emails ARE working):

```
EMAIL QUEUE ENTRIES shows:
- status = 'sent' 
- sent_at has a timestamp
- Multiple email types: order_confirmation, order_notification_business, new_order_admin
```

**Verdict**: Emails are being sent successfully! ✅

---

### ⚠️ **WARNING SIGNS** (Emails ARE queuing but NOT sending):

```
EMAIL QUEUE ENTRIES shows:
- status = 'pending'
- sent_at is NULL
- created_at was hours/days ago
```

**Diagnosis**: The database trigger is working (emails are being queued), but the **backend email processor is not running**.

**Fix**:
1. Check if backend server is running on Render.com
2. Check backend logs for: `🚀 Starting email queue processor...`
3. If not running, restart the backend service on Render
4. Verify SMTP credentials are added to Render environment variables (see `AUTOMATIC_EMAIL_SETUP.md`)

---

### ❌ **BAD SIGNS** (Emails are NOT being queued at all):

```
EMAIL QUEUE ENTRIES shows:
- No rows found for recent paid orders
- OR no emails queued when payment_status = 'paid'
```

**Diagnosis**: The database trigger is **not firing** or **not working properly**.

**Fix**: Run the updated migration:
1. Open `database/migrations/migration044_fix_order_email_triggers.sql`
2. Copy ALL the SQL
3. Paste and run it in Supabase SQL Editor
4. This will recreate the trigger with all fixes

---

### 🔴 **CRITICAL SIGNS** (Emails are failing):

```
EMAIL QUEUE ENTRIES shows:
- status = 'failed'
- error_message shows SMTP errors
```

**Diagnosis**: SMTP credentials are incorrect or SMTP server is blocking emails.

**Fix**:
1. Check SMTP credentials in Render.com environment variables
2. Verify: `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`
3. Test SMTP by logging into Hostinger email (orders@kustomkoats.in)
4. Check if Hostinger email has reached sending limits

---

## Step 3: Check Backend Email Processor

The backend has an **automatic email processor** that runs every 60 seconds.

### How to Check if It's Running:

1. Go to **Render.com Dashboard**
2. Select your backend service (kustomkoats-backend)
3. Click **Logs** tab
4. Search for: `"Starting email queue processor"`

**What you should see:**
```
🚀 Starting email queue processor...
✅ Email queue processor started (interval: 60000ms)
📧 Processing 3 pending email(s)...
✅ Sent: order_confirmation → customer@example.com
✅ Sent: order_notification_business → orders@kustomkoats.in
✅ Sent: new_order_admin → admin@example.com
```

**If you DON'T see these logs**:
- Backend is not running properly
- Or SMTP environment variables are missing
- **Action**: Add SMTP credentials to Render (see `AUTOMATIC_EMAIL_SETUP.md` Step 0)

---

## Step 4: Common Issues and Fixes

### Issue 1: "No emails in queue for paid orders"
**Cause**: Database trigger not firing
**Fix**: Run `migration044_fix_order_email_triggers.sql` in Supabase

### Issue 2: "Emails stuck in 'pending' status"
**Cause**: Backend email processor not running
**Fix**: 
1. Add SMTP credentials to Render environment variables
2. Restart backend service on Render

### Issue 3: "Emails showing 'failed' status"
**Cause**: SMTP authentication error
**Fix**: 
1. Verify SMTP credentials in Render
2. Check Hostinger email login works
3. Ensure password is: `Orders1010@.com`

### Issue 4: "Only customer email sent, no admin emails"
**Cause**: Old version of trigger (before the fix)
**Fix**: Run updated `migration044_fix_order_email_triggers.sql`

### Issue 5: "HTML content is NULL in email_queue"
**Cause**: Old version of trigger
**Fix**: Run updated `migration044_fix_order_email_triggers.sql`

---

## Step 5: Manual Email Test (Fallback)

If automatic emails aren't working, you can manually trigger them:

```bash
cd backend
node process-emails-now.js
```

This will immediately process all pending emails in the queue.

---

## Step 6: Place a Test Order

After fixing any issues:

1. Go to https://www.kustomkoats.in
2. Place a test order
3. Complete payment
4. Wait 60 seconds (for processor to run)
5. Run the diagnostic SQL again
6. Check if emails appear in queue with status = 'sent'

---

## Quick Checklist

✅ **For emails to work, you need:**

- [ ] Database trigger exists (`on_payment_status_updated`)
- [ ] Database function exists (`notify_admin_payment_success`)
- [ ] Email queue table exists (`email_queue`)
- [ ] Backend server is running on Render.com
- [ ] Email queue processor is running (check logs)
- [ ] SMTP credentials are added to Render environment
- [ ] Migration 044 has been run (with all admin email fixes)

---

## Expected Flow (When Working Correctly)

```
1. Customer completes payment
   ↓
2. Payment status changes to 'paid' in database
   ↓
3. Database trigger: on_payment_status_updated fires
   ↓
4. Function: notify_admin_payment_success() runs
   ↓
5. 10 emails inserted into email_queue:
   • 1 customer order confirmation
   • 1 business notification (orders@kustomkoats.in)
   • 8 admin notifications (all admin users)
   ↓
6. Backend email processor (runs every 60 sec)
   ↓
7. Fetches pending emails from queue
   ↓
8. Sends via SMTP (orders@kustomkoats.in)
   ↓
9. Updates status to 'sent' in database
   ↓
10. ✅ Emails delivered!
```

---

## Need More Help?

Run the diagnostic SQL first and share the results. The verdict at the end will tell you exactly what's wrong.

**Files to check:**
- `AUTOMATIC_EMAIL_SETUP.md` - Full setup guide
- `EMAIL_SYSTEM_EXPLAINED.md` - How the system works
- `DIAGNOSE_EMAIL_SYSTEM_NOW.sql` - Diagnostic script
- `migration044_fix_order_email_triggers.sql` - Latest trigger with all fixes

