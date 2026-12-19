# Email Issue Solution - Complete Guide

## 🎯 Problem

After payment, order confirmation emails are **sometimes sent, sometimes not**. Database shows emails stuck in `pending` status.

## 🔍 Root Cause

Your backend email processor **exists and is configured correctly**, but it needs **SMTP environment variables added to Render.com** production environment.

**What's happening:**
1. ✅ Payment succeeds → Order created → Database trigger queues emails
2. ✅ Backend has email processor code that auto-starts
3. ❌ **Processor can't send emails because SMTP credentials missing on Render**
4. ❌ Emails stay in `pending` status indefinitely

## ✅ Solution (3 Steps)

### Step 1: Add SMTP Variables to Render (CRITICAL)

**Go to Render Dashboard:**
1. Visit https://dashboard.render.com
2. Select your backend service: `kustomkoats-backend`
3. Click **"Environment"** tab
4. Add these 6 variables:

```
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=orders@kustomkoats.in
SMTP_PASS=Orders1010@.com
RECEIVER_EMAIL=orders@kustomkoats.in
ADMIN_EMAIL=sailendrakondapalli@gmail.com
```

5. Click **"Save Changes"**
6. Render will automatically redeploy (2-3 minutes)

### Step 2: Verify Processor Started

**Check Render Logs:**
1. Go to Render Dashboard → Backend service → **Logs** tab
2. Look for these messages after redeploy:
   ```
   🚀 Starting email queue processor...
   ✅ Email queue processor started (interval: 60000ms)
   ```

**Test Backend Health:**
- Visit: https://kustomkoats-backend.onrender.com/health
- Should return: `{"status": "healthy", ...}`

### Step 3: Verify Stuck Emails Get Processed

**Run Diagnostic in Supabase:**
1. Open Supabase Dashboard → SQL Editor
2. Open file: `CHECK_EMAIL_STATUS_NOW.sql`
3. Run the entire script
4. Check the **"🔍 DIAGNOSIS"** row at the bottom

**Expected Result:**
- `✅ WORKING: Processor is sending emails`
- Stuck emails should clear within 60 seconds

**If emails still stuck, manually retry them:**
1. Open file: `RETRY_FAILED_EMAILS_FIXED.sql`
2. Run in Supabase SQL Editor
3. Emails should process within 60 seconds

## 📁 Reference Files

| File | Purpose |
|------|---------|
| `EMAIL_PROCESSOR_PRODUCTION_CHECKLIST.md` | Complete production deployment guide with troubleshooting |
| `CHECK_EMAIL_STATUS_NOW.sql` | Diagnostic queries to check current email queue status |
| `RETRY_FAILED_EMAILS_FIXED.sql` | Manually retry stuck emails |
| `DIAGNOSE_EMAIL_ISSUES_FIXED.sql` | Deep diagnostic queries for investigation |
| `AUTOMATIC_EMAIL_SETUP.md` | Original email system documentation (now updated) |

## 🧪 Testing After Fix

1. **Place a test order** at https://www.kustomkoats.in
2. **Complete payment** (use test mode if available)
3. **Wait 60 seconds** (processor runs every minute)
4. **Check emails:**
   - Customer email (inbox of email used for order)
   - orders@kustomkoats.in (Hostinger inbox)
   - All 8 admin inboxes

**Check in database:**
```sql
SELECT 
  email_type,
  recipient_email,
  status,
  sent_at
FROM email_queue
WHERE related_order_id = 'YOUR_ORDER_ID'
ORDER BY created_at;
```

Should see 10 emails with `status = 'sent'` and `sent_at` populated.

## 🐛 If Still Not Working

### Problem: No processor logs in Render
**Solution:** Backend may not have redeployed. Manually trigger redeploy in Render dashboard.

### Problem: Emails marked as 'failed'
**Check error messages:**
```sql
SELECT last_error FROM email_queue WHERE status = 'failed' LIMIT 1;
```

**Common Errors:**
- `Authentication failed` → Double-check SMTP_USER and SMTP_PASS on Render
- `Connection timeout` → Check SMTP_HOST and SMTP_PORT
- `Insufficient permissions` → Check SUPABASE_SERVICE_ROLE_KEY

### Problem: Processor logs show errors
**Check Render logs** for specific error messages and cross-reference with `EMAIL_PROCESSOR_PRODUCTION_CHECKLIST.md` troubleshooting section.

## 📊 How It Works (Technical Overview)

```
┌─────────────────────────────────────────────────────────────┐
│ 1. Order Payment Completed                                  │
│    ↓                                                         │
│ 2. Database Trigger: notify_admin_payment_success()         │
│    ↓                                                         │
│ 3. Inserts 10 emails into email_queue table:                │
│    - 1 × order_confirmation (customer)                      │
│    - 1 × order_notification_business (orders@kustomkoats)   │
│    - 8 × new_order_admin (all admin users)                  │
│    Status: pending                                           │
│    ↓                                                         │
│ 4. Backend Email Processor (runs every 60 seconds)          │
│    Located: backend/src/services/emailQueueProcessor.js     │
│    Auto-starts: backend/server.js line 165-171              │
│    ↓                                                         │
│ 5. Fetches 5 pending emails from queue                      │
│    SQL: WHERE status='pending' AND scheduled_at <= NOW()    │
│    ↓                                                         │
│ 6. For each email:                                           │
│    a. Mark as 'processing'                                   │
│    b. Send via SMTP (orders@kustomkoats.in)                 │
│    c. Mark as 'sent' or 'failed' (with retry logic)         │
│    ↓                                                         │
│ 7. ✅ Emails delivered within 60 seconds                     │
└─────────────────────────────────────────────────────────────┘
```

## ✅ Expected Behavior After Fix

- **Emails queue instantly** when payment succeeds
- **Processor picks them up** within 60 seconds
- **Status changes** from `pending` → `processing` → `sent`
- **Customers receive emails** within 1-2 minutes of payment

## 📝 Summary

**Problem:** Email processor can't send because SMTP credentials missing on Render

**Solution:** Add 6 SMTP environment variables to Render dashboard

**Result:** Emails automatically sent within 60 seconds of order payment

**Next Step:** Follow Step 1 above to add SMTP variables to Render!
