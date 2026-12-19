# Automatic Order Email Setup Guide

## 🎯 Goal
Make the website automatically send order confirmation emails to:
1. **Customer** (order confirmation)
2. **Business email** (orders@kustomkoats.in)
3. **All 8 admin users**

## ✅ What's Already Working

### 1. Production Backend is Running
- URL: `https://kustomkoats-backend.onrender.com/health`
- Status: ✅ Running and healthy
- Email queue processor: ⚠️ **NEEDS VERIFICATION** (see production checklist below)
- Processing interval: Every 60 seconds

### 2. Email Queue Processor
- Located: `backend/src/services/emailQueueProcessor.js`
- Automatically started by `backend/server.js` on line 165-171
- Processes 5 emails at a time every 60 seconds
- Uses SMTP to send emails

### 3. SMTP Configuration
- Using Hostinger SMTP (orders@kustomkoats.in)
- Already configured in local backend `.env` file
- ⚠️ **MUST BE ADDED TO RENDER** (see Step 0 below)

## 🔧 What Needs to Be Done

### Step 0: **CRITICAL** - Add SMTP Environment Variables to Render

**THIS IS THE MOST IMPORTANT STEP!**

The backend email processor exists and auto-starts, but it **needs SMTP credentials** to send emails. These must be added to Render.com:

1. Go to https://dashboard.render.com
2. Select your backend service (kustomkoats-backend)
3. Click "Environment" tab
4. Add these environment variables:
   ```
   SMTP_HOST=smtp.hostinger.com
   SMTP_PORT=465
   SMTP_USER=orders@kustomkoats.in
   SMTP_PASS=Orders1010@.com
   RECEIVER_EMAIL=orders@kustomkoats.in
   ADMIN_EMAIL=sailendrakondapalli@gmail.com
   ```
5. Click "Save Changes"
6. Render will automatically redeploy (wait 2-3 minutes)
7. Check Render logs for: `🚀 Starting email queue processor...` and `✅ Email queue processor started`

**📋 For complete production deployment guide, see:** `EMAIL_PROCESSOR_PRODUCTION_CHECKLIST.md`

### Step 1: Update Migration044 in Supabase

The migration has been **updated locally** to fix 3 critical issues:

**ISSUES FIXED:**
1. ❌ **Missing admin emails** → ✅ Now queues emails for all 8 admins
2. ❌ **NULL html_content** → ✅ Now includes complete HTML templates
3. ❌ **Only 2 recipients** → ✅ Now sends to customer + business + all admins

**ACTION REQUIRED:**
1. Open Supabase Dashboard → SQL Editor
2. Open the file: `database/migrations/migration044_fix_order_email_triggers.sql`
3. Copy **ALL the SQL** from the updated file
4. Paste and run it in Supabase SQL Editor
5. The trigger will be recreated with the fixes

### Step 2: Test the Automatic Flow

After running the updated migration:

1. **Place a test order** on https://www.kustomkoats.in
2. **Complete payment** (use Razorpay test mode if available)
3. **Wait 60 seconds** (for email processor to run)
4. **Check emails:**
   - Customer email (the email used to place order)
   - orders@kustomkoats.in (Hostinger inbox)
   - All 8 admin inboxes

### Step 3: Verify Database Trigger Fired

Check if the trigger queued emails:

```sql
-- Check email queue
SELECT 
  id,
  recipient_email,
  email_type,
  status,
  created_at,
  sent_at,
  related_order_id
FROM email_queue
ORDER BY created_at DESC
LIMIT 20;
```

You should see:
- 1 email with `email_type = 'order_confirmation'` (customer)
- 1 email with `email_type = 'order_notification_business'` (business)
- 8 emails with `email_type = 'new_order_admin'` (all admins)

## 📊 How It Works

```
Order Placed on Website
         ↓
Payment Status = 'paid' in database
         ↓
Database Trigger: notify_admin_payment_success()
         ↓
Inserts 10 emails into email_queue table:
  • 1 customer email
  • 1 business email  
  • 8 admin emails
         ↓
Email Queue Processor (runs every 60 seconds)
         ↓
Fetches pending emails from queue
         ↓
Sends via SMTP (orders@kustomkoats.in)
         ↓
Updates status to 'sent' in database
```

## 🐛 Troubleshooting

### Emails Not Being Sent?

1. **Check if trigger fired:**
   ```sql
   SELECT * FROM email_queue 
   WHERE related_order_id = 'YOUR_ORDER_ID'
   ORDER BY created_at DESC;
   ```

2. **Check if processor is running:**
   - Check Render.com backend logs
   - Look for: `🚀 Starting email queue processor...`
   - Should see: `✅ Email queue processor started`

3. **Check for email send errors:**
   ```sql
   SELECT * FROM email_queue 
   WHERE status = 'failed'
   ORDER BY created_at DESC;
   ```

### Manual Email Send (Fallback)

If automatic emails fail, you can manually send:

```bash
cd backend
node send-all-order-emails.js <ORDER_ID>
```

This sends to customer + business + all 8 admins immediately.

## 📝 Summary

**Before Fix:**
- ❌ Trigger only queued 2 emails (customer + business)
- ❌ HTML content was NULL (would fail to send)
- ❌ No emails to admins

**After Fix:**
- ✅ Trigger queues 10 emails (customer + business + 8 admins)
- ✅ HTML content included in database
- ✅ Email processor sends automatically every 60 seconds

**Next Step:** Run the updated migration044 in Supabase SQL Editor!
