# 🚀 Setup Direct Email Sending (5 Minutes!)

Follow these steps exactly to send emails directly from Supabase without the backend.

---

## ✅ Step 1: Deploy Your Edge Function

Open terminal and run:

```bash
cd C:\Users\saile\Desktop\huhu\KUSTOMKOATS\supabase
supabase functions deploy send-order-email
```

You should see: `✅ Deployed Function send-order-email`

---

## ✅ Step 2: Add SMTP Credentials to Edge Function

1. Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl
2. Click **Edge Functions** in left sidebar
3. Click on **send-order-email** function
4. Click **Settings** tab
5. Scroll to **Environment Variables** section
6. Click **Add variable** and add these **one by one**:

```
Name: SMTP_HOST
Value: smtp.hostinger.com

Name: SMTP_PORT
Value: 465

Name: SMTP_USER
Value: orders@kustomkoats.in

Name: SMTP_PASS
Value: Orders1010@.com

Name: SUPABASE_URL
Value: https://gozoxlueuwnyujvvafdl.supabase.co

Name: SUPABASE_SERVICE_ROLE_KEY
Value: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdvem94bHVldXdueXVqdnZhZmRsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4OTEyMDQzMiwiZXhwIjoyMTA0Njk2NDMyfQ.DCsCeaio94tKXl4MZBGRWYoTlZjMAlwmbHE9We52X6k
```

7. Click **Save** after adding all variables
8. The edge function will redeploy automatically

---

## ✅ Step 3: Create Database Webhook

1. Stay in Supabase Dashboard
2. Click **Database** in left sidebar
3. Click **Webhooks** tab
4. Click **Create a new hook** button
5. Fill in the form:

```
Name: send-email-on-queue
Table: email_queue
Events: ✅ Insert (check this box only)
Type: HTTP Request
HTTP Request:
  Method: POST
  URL: https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email
  HTTP Headers:
    Content-Type: application/json
    Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imdvem94bHVldXdueXVqdnZhZmRsIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4OTEyMDQzMiwiZXhwIjoyMTA0Njk2NDMyfQ.DCsCeaio94tKXl4MZBGRWYoTlZjMAlwmbHE9We52X6k
```

6. Click **Create webhook**

---

## ✅ Step 4: Test It!

Open Supabase SQL Editor and run this test query:

```sql
-- Insert a test email
INSERT INTO email_queue (
  recipient_email,
  recipient_name,
  subject,
  html_content,
  email_type,
  status
) VALUES (
  'sailendrakondapalli@gmail.com',  -- YOUR EMAIL HERE
  'Test User',
  '🎉 Test Email from Supabase Direct',
  '<div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
    <h1 style="color: #CA2A31;">Hello from Supabase!</h1>
    <p>This email was sent directly from Supabase without the backend server.</p>
    <p><strong>✅ It works!</strong></p>
  </div>',
  'test',
  'pending'
);
```

**Check your email inbox!** You should receive the test email within 10 seconds.

---

## ✅ Step 5: Verify Email Was Sent

Run this query to check the email status:

```sql
SELECT 
  id,
  recipient_email,
  subject,
  status,
  sent_at,
  created_at
FROM email_queue
ORDER BY created_at DESC
LIMIT 5;
```

The status should change from `pending` → `processing` → `sent` ✅

---

## 🎉 You're Done!

Your email system now works like this:

```
Order Placed → Email Added to Queue → Webhook Triggers → Edge Function Sends Email
```

**No backend needed!** 🚀

---

## 🔍 Troubleshooting

### Email not received?

1. **Check Edge Function Logs:**
   - Supabase Dashboard → Edge Functions → send-order-email → Logs
   - Look for errors

2. **Check Webhook Logs:**
   - Supabase Dashboard → Database → Webhooks → send-email-on-queue
   - Click on the webhook name to see recent triggers

3. **Test Edge Function Directly:**
   ```bash
   curl -X POST https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
     -d '{
       "email_id": "test-123",
       "recipient_email": "your-email@example.com",
       "recipient_name": "Test",
       "subject": "Direct Test",
       "html_content": "<p>Test</p>"
     }'
   ```

4. **Verify SMTP Credentials:**
   - Make sure all environment variables are set correctly in Edge Function settings
   - Try logging into Hostinger email webmail to verify credentials

---

## 📌 What About the Backend?

You have two options:

### Option A: Turn Off Backend Email Processor
If you want to rely 100% on Supabase:

1. Open `backend/server.js`
2. Find the email queue processor code (around line 165-171)
3. Comment it out:
```javascript
// // Start email queue processor
// if (process.env.NODE_ENV === 'production') {
//   startEmailQueueProcessor();
// }
```

### Option B: Keep Backend as Backup (Recommended)
Leave the backend running. It will act as a backup for any emails that fail in Supabase.

---

## 🎯 Next Steps

1. Place a real test order on your website
2. Check if order confirmation emails are sent
3. If working, you can optionally turn off the backend email processor

**Emails are now 100% handled by Supabase!** ✅

