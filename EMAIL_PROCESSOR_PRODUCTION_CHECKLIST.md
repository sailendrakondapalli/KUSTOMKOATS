# Email Processor Production Checklist

## 🎯 Problem Summary

Emails are being queued successfully in the `email_queue` table (status: pending), but they're not being sent because the **backend email processor may not be running in production** or **missing SMTP environment variables on Render**.

## ✅ What's Already Done

1. ✅ Email queue processor exists: `backend/src/services/emailQueueProcessor.js`
2. ✅ Processor auto-starts with server: `backend/server.js` line 165-171
3. ✅ Processes 5 emails every 60 seconds
4. ✅ Local `.env` file has all SMTP credentials
5. ✅ Database triggers queue emails correctly

## 🔧 Production Deployment Checklist

### Step 1: Verify Render Environment Variables

**CRITICAL**: Go to your Render dashboard for the backend service and ensure these environment variables are set:

**Required Environment Variables:**
```
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=orders@kustomkoats.in
SMTP_PASS=Orders1010@.com
RECEIVER_EMAIL=orders@kustomkoats.in
ADMIN_EMAIL=sailendrakondapalli@gmail.com
```

**Also Verify These Are Set:**
```
SUPABASE_URL=https://gozoxlueuwnyujvvafdl.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdvem94bHVldXdueXVqdnZhZmRsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4OTEyMDQzMiwiZXhwIjoyMTA0Njk2NDMyfQ.DCsCeaio94tKXl4MZBGRWYoTlZjMAlwmbHE9We52X6k
NODE_ENV=production
FRONTEND_URL=https://www.kustomkoats.in
RAZORPAY_KEY_ID=rzp_live_Tm8zdwG0mHgj7d
RAZORPAY_KEY_SECRET=AWP1CzXtN5YH27u0OqfedDqG
```

**How to Add Environment Variables on Render:**
1. Go to https://dashboard.render.com
2. Select your backend service (kustomkoats-backend)
3. Click "Environment" tab
4. Add each variable above
5. Click "Save Changes"
6. Render will automatically redeploy (takes 2-3 minutes)

### Step 2: Verify Backend is Running

After Render redeploys, check the backend health:

**Test URL:** https://kustomkoats-backend.onrender.com/health

**Expected Response:**
```json
{
  "status": "healthy",
  "timestamp": "2026-12-19T09:30:00.000Z"
}
```

### Step 3: Check Backend Logs on Render

Go to Render dashboard → Your backend service → Logs tab

**Look for these startup messages:**
```
🚀 Starting email queue processor...
✅ Email queue processor started (interval: 60000ms)
```

**During email processing, you should see:**
```
📧 Processing 5 pending email(s)...
✅ Sent: order_confirmation → customer@example.com
✅ Sent: order_notification_business → orders@kustomkoats.in
```

### Step 4: Verify Stuck Emails Get Processed

After backend is confirmed running with correct env vars, run this in Supabase SQL Editor to check if stuck emails start getting processed:

```sql
-- Check if emails are being processed (status should change from 'pending' to 'sent')
SELECT 
  id,
  email_type,
  recipient_email,
  status,
  retry_count,
  created_at,
  sent_at,
  EXTRACT(EPOCH FROM (NOW() - created_at))/60 as minutes_waiting
FROM email_queue
WHERE created_at > NOW() - INTERVAL '1 hour'
ORDER BY created_at DESC
LIMIT 20;
```

**What to Look For:**
- Status should change from `pending` → `sent`
- `sent_at` should be populated
- `minutes_waiting` should be less than 2 minutes for new emails

### Step 5: Retry Stuck Emails (If Needed)

If you have old emails stuck in pending, manually retry them:

```sql
-- Reset stuck pending emails to retry
UPDATE email_queue
SET 
  status = 'pending',
  scheduled_at = NOW(),
  processing_started_at = NULL,
  last_error = NULL
WHERE status = 'pending'
  AND created_at < NOW() - INTERVAL '10 minutes'
  AND retry_count < max_retries;
```

After running this, the backend processor should pick them up within 60 seconds.

## 🧪 Testing the Complete Flow

1. **Place a test order** on https://www.kustomkoats.in
2. **Complete payment** (use test mode if available)
3. **Wait 60 seconds** (processor runs every minute)
4. **Check database:**
   ```sql
   SELECT * FROM email_queue 
   WHERE related_order_id = 'YOUR_ORDER_ID'
   ORDER BY created_at DESC;
   ```
5. **Verify emails sent:**
   - Check customer inbox
   - Check orders@kustomkoats.in inbox
   - Check all 8 admin inboxes

## 🐛 Troubleshooting

### Issue: Emails Still Not Sending After 2 Minutes

**Check 1: Backend Logs**
- Go to Render → Backend service → Logs
- Look for `❌ Failed:` messages
- Common errors:
  - SMTP authentication failed → Check SMTP_USER and SMTP_PASS on Render
  - Connection timeout → Check SMTP_HOST and SMTP_PORT
  - Service role key invalid → Check SUPABASE_SERVICE_ROLE_KEY

**Check 2: SMTP Credentials**
Test SMTP connection manually:
```bash
cd backend
node -e "require('./src/services/emailServiceEnhanced.js').testSMTPConnection()"
```

**Check 3: Database Connection**
Verify backend can connect to Supabase:
```bash
cd backend
node check-email-queue.js
```

### Issue: Processor Not Starting

**Symptoms:**
- No log messages about email processor in Render logs
- Backend starts but no processor messages

**Solution:**
1. Check if `backend/src/services/emailQueueProcessor.js` exists on Render
2. Verify imports in `backend/server.js` are correct
3. Check for startup errors in Render logs
4. Manually trigger a redeploy on Render

### Issue: Emails Marked as Failed

**Check error messages:**
```sql
SELECT 
  id,
  email_type,
  recipient_email,
  status,
  last_error,
  retry_count,
  failed_at
FROM email_queue
WHERE status = 'failed'
ORDER BY failed_at DESC
LIMIT 10;
```

**Common Errors:**
- `Authentication failed` → Wrong SMTP password
- `Connection timeout` → Wrong SMTP host or port
- `Invalid recipient` → Email address format issue
- `Insufficient permissions` → Service role key issue

## 📝 Summary

**Before Fix:**
- ❌ Backend processor may not be deployed
- ❌ SMTP credentials not set on Render
- ❌ Emails stuck in queue

**After Fix:**
- ✅ Backend deployed with SMTP credentials
- ✅ Processor auto-starts and runs every 60 seconds
- ✅ Emails sent automatically within 60 seconds

**Next Steps:**
1. Add SMTP environment variables to Render
2. Wait for automatic redeploy
3. Check Render logs for processor startup
4. Test with a new order
5. Retry stuck emails using SQL script above

## 🚀 Expected Production Behavior

```
Order Placed
    ↓
Payment Status = 'paid'
    ↓
Database Trigger: notify_admin_payment_success()
    ↓
Inserts 10 emails into email_queue (status: pending)
    ↓
Backend Processor (runs every 60 seconds)
    ↓
Fetches 5 pending emails
    ↓
Sends via SMTP (orders@kustomkoats.in)
    ↓
Updates status to 'sent' in database
    ↓
✅ Emails delivered within 60 seconds
```
