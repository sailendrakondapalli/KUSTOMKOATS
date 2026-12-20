# ✅ Direct Email Sending from Supabase (No Backend Needed!)

## 🎯 Goal
Send emails **directly from Supabase** when orders are placed, without needing the Render backend server.

## 📊 Current vs New Architecture

### Current (Using Backend):
```
Order Placed → Supabase DB → Backend on Render → Hostinger SMTP → Email Sent
```

### New (Direct from Supabase):
```
Order Placed → Supabase DB → Supabase Edge Function → Hostinger SMTP → Email Sent
```

## ✅ What You Already Have

You already have a **working `send-order-email` Edge Function** at:
- `supabase/functions/send-order-email/index.ts`
- It already connects to Hostinger SMTP
- It already updates the email_queue status

## 🚀 Setup Steps

### Option 1: Database Webhooks (Easiest - Recommended)

**Step 1: Configure Edge Function Environment Variables**

Go to Supabase Dashboard → Edge Functions → `send-order-email` → Settings

Add these environment variables:
```
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=orders@kustomkoats.in
SMTP_PASS=Orders1010@.com
SUPABASE_URL=https://gozoxlueuwnyujvvafdl.supabase.co
SUPABASE_SERVICE_ROLE_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Step 2: Create Database Webhook**

Go to Supabase Dashboard → Database → Webhooks → Create Webhook

Configure:
- **Name**: `send-email-on-queue`
- **Table**: `email_queue`
- **Events**: `INSERT`
- **Type**: `Supabase Edge Function`
- **Edge Function**: `send-order-email`
- **HTTP Headers**:
  ```json
  {
    "Content-Type": "application/json"
  }
  ```
- **Conditions**: `status = 'pending'` (optional filter)

**Step 3: Deploy Edge Function**

```bash
cd supabase
supabase functions deploy send-order-email
```

**Step 4: Test**

Insert a test email:
```sql
INSERT INTO email_queue (
  recipient_email,
  recipient_name,
  subject,
  html_content,
  email_type,
  status
) VALUES (
  'your-email@example.com',
  'Test User',
  'Test Email from Supabase',
  '<h1>Hello from Supabase!</h1><p>This email was sent directly from Supabase Edge Function.</p>',
  'test',
  'pending'
);
```

Check if email was sent:
```sql
SELECT * FROM email_queue ORDER BY created_at DESC LIMIT 5;
```

---

### Option 2: pg_net Extension (More Control)

This approach is included in `migration047_supabase_direct_email_webhook.sql`.

**Benefits**:
- Full control over HTTP requests
- Can add custom retry logic
- No manual webhook configuration

**Drawbacks**:
- Requires Supabase Pro tier (pg_net extension)
- More complex setup

**To use this approach:**
1. Run the migration: `migration047_supabase_direct_email_webhook.sql` in Supabase SQL Editor
2. Configure Edge Function environment variables (same as Option 1)
3. Done! Emails will be sent automatically when queued

---

## 🧪 Testing Guide

### 1. Check Edge Function is Deployed

```bash
curl https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email \
  -H "Content-Type: application/json" \
  -d '{
    "email_id": "test-123",
    "recipient_email": "your-email@example.com",
    "recipient_name": "Test User",
    "subject": "Test",
    "html_content": "<h1>Test</h1>"
  }'
```

### 2. Test End-to-End Flow

Place a test order on your website and check:

```sql
-- Check if emails were queued
SELECT * FROM email_queue 
WHERE created_at > NOW() - INTERVAL '10 minutes'
ORDER BY created_at DESC;

-- Check email statuses
SELECT email_type, status, COUNT(*) 
FROM email_queue 
GROUP BY email_type, status;
```

### 3. Check Edge Function Logs

Supabase Dashboard → Edge Functions → `send-order-email` → Logs

Look for:
- ✅ `📧 Sending email to: ...`
- ✅ `✅ Email sent successfully to: ...`
- ❌ `❌ Email send error: ...` (if failed)

---

## 🔧 Troubleshooting

### Emails Not Sending?

**1. Check Edge Function Environment Variables**
- Go to Supabase Dashboard → Edge Functions → `send-order-email` → Settings
- Verify SMTP credentials are set

**2. Check Edge Function Logs**
```bash
supabase functions logs send-order-email --tail
```

**3. Test SMTP Connection Manually**

Create a test edge function:
```bash
curl https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email \
  -H "Content-Type: application/json" \
  -d '{"recipient_email":"your-email@example.com","subject":"Test","html_content":"<p>Test</p>"}'
```

**4. Check Webhook Configuration** (if using Database Webhooks)
- Supabase Dashboard → Database → Webhooks
- Verify webhook is enabled
- Check webhook logs

**5. Verify email_queue Trigger** (if using pg_net)
```sql
-- Check if trigger exists
SELECT * FROM pg_trigger WHERE tgname = 'trigger_email_send';

-- Check if function exists
SELECT * FROM pg_proc WHERE proname = 'trigger_send_email';
```

---

## 🎯 Benefits of Direct Sending

✅ **No Backend Dependency** - Emails sent even if Render backend is down
✅ **Faster** - Direct call to edge function (no polling)
✅ **Cost Effective** - No need to keep backend server running 24/7
✅ **Simpler Architecture** - Less moving parts
✅ **Automatic Scaling** - Supabase Edge Functions scale automatically

---

## 🚨 Important Notes

### Keep or Remove Backend Email Processor?

You have two options:

**Option A: Remove Backend Email Processor Completely**
- Comment out or remove email queue processor from `backend/server.js`
- All emails sent via Supabase only

**Option B: Hybrid Approach (Recommended for Safety)**
- Keep backend as backup
- Supabase sends emails first
- Backend picks up any failed emails after 5 minutes

**To implement Option B:**

Modify backend email queue processor to only process failed emails:
```javascript
// In backend/src/services/emailQueueProcessor.js
// Change the query to only pick up failed emails:
.eq('status', 'failed')
.lt('retry_count', 3)
```

---

## 📝 Summary

**Recommended Setup:**
1. Use **Database Webhooks** (Option 1) - easiest
2. Configure Edge Function environment variables
3. Keep backend as backup for failed emails
4. Test with a real order

**After Setup:**
- Emails send instantly when order is placed ✅
- No dependency on backend server ✅
- Hostinger SMTP still used for delivery ✅
- Backend can still handle failed emails as backup ✅

---

## 🎉 You're Done!

Your email system is now fully serverless and runs directly from Supabase!

**Next Steps:**
1. Set up Database Webhook in Supabase Dashboard
2. Deploy Edge Function with SMTP credentials
3. Place a test order
4. Check your email inbox! 📧

