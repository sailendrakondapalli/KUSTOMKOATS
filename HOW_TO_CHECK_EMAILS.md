# 📧 How to Check if Emails Are Working

## 🔍 Method 1: Check Email Queue in Database

Open your Supabase SQL Editor and run:

```sql
-- Check all recent emails
SELECT 
  id,
  recipient_email,
  email_type,
  status,
  subject,
  created_at,
  sent_at,
  error_message
FROM email_queue
ORDER BY created_at DESC
LIMIT 20;
```

**What to look for:**
- `status = 'sent'` ✅ Email was delivered
- `status = 'pending'` ⏳ Waiting to be sent
- `status = 'failed'` ❌ Email failed to send
- `sent_at` - Timestamp when email was sent

---

## 🔍 Method 2: Check Backend Server Logs

If the backend is running, you'll see these messages:

**When emails are being processed:**
```
📧 Processing 5 pending email(s)...
✅ Sent: order_confirmation → customer@email.com
✅ Sent: order_notification_business → orders@kustomkoats.in
✅ Sent: new_order_admin → admin@email.com
```

**Current backend server logs show:**
```
🚀 Starting email queue processor...
✅ Email queue processor started (interval: 60000ms)
```

This means the processor is running and will check for emails every 60 seconds.

---

## 🔍 Method 3: Run Check Script

Open Command Prompt/PowerShell and run:

```bash
cd c:\Users\saile\Desktop\huhu\KUSTOMKOATS\backend
node check-email-processor.js
```

**Output shows:**
- ✅ **5 Sent Emails** (recently delivered)
- ⏳ **5 Pending Emails** (waiting to be sent)
- ❌ **4 Failed Emails** (old failures)

---

## 🔍 Method 4: Check Your Email Inbox

**Where to check:**

1. **Customer Email:** rishikapromakeupacademy2026@gmail.com
   - Look for subject: "Order Confirmation..."
   
2. **Business Email:** orders@kustomkoats.in
   - Log in to Hostinger email
   - Look for subject: "New Order #..."
   
3. **Admin Emails:** Check all 8 admin inboxes:
   - sailendrakondapalli@gmail.com
   - kustomkoats.business@gmail.com
   - modaknaturalbeautyparlour@gmail.com
   - rishikapromakeupacademy2026@gmail.com
   - aasim.hussain0110@gmail.com
   - And 3 more...

**Check spam folders** if you don't see the emails in inbox!

---

## 🔍 Method 5: Send a Test Email NOW

Run this command to send a test email immediately:

```bash
cd c:\Users\saile\Desktop\huhu\KUSTOMKOATS\backend
node test-email-system.js
```

**This will:**
1. Test SMTP connection
2. Queue a test email
3. Send it immediately
4. Show you the result

**Expected output:**
```
✅ Email sent successfully!
Message ID: <...>
Response: 250 2.0.0 OK

Check your inbox at: sailendrakondapalli@gmail.com
```

---

## 📊 Current Status (Based on Latest Check)

### ✅ Emails Successfully Sent (5 total):

1. **order_confirmation** → rishikapromakeupacademy2026@gmail.com
   - Sent at: 12:01 AM (Dec 16, 2026)
   
2. **order_notification_business** → orders@kustomkoats.in
   - Sent at: 12:01 AM
   
3. **new_order_admin** → xtremekolorz@gmail.com
   - Sent at: 12:01 AM
   
4. **new_order_admin** → keralamemorytravels@gmail.com
   - Sent at: 12:01 AM
   
5. **new_order_admin** → adduriaswani@gmail.com
   - Sent at: 12:02 AM

### ⏳ Emails Pending (5 total):

These will be sent within 60 seconds:

1. **new_order_admin** → aasim.hussain0110@gmail.com
2. **new_order_admin** → kustomkoats.business@gmail.com
3. **new_order_admin** → sailendrakondapalli@gmail.com
4. **new_order_admin** → modaknaturalbeautyparlour@gmail.com
5. **new_order_admin** → rishikapromakeupacademy2026@gmail.com

---

## 🚨 Why Emails Might Not Be Sent

If emails are stuck in "pending" status:

### ✅ Check #1: Is Backend Running?
```bash
# Your backend MUST be running
cd backend
npm start
```

### ✅ Check #2: Check SMTP Configuration
```bash
# In backend/.env file:
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=orders@kustomkoats.in
SMTP_PASS=Orders1010@.com  # Must be correct!
```

### ✅ Check #3: Check Email Queue Processor
Look for this in backend logs:
```
✅ Email queue processor started (interval: 60000ms)
```

---

## ✅ Quick Test Command

To test everything at once, run:

```bash
cd backend
node test-email-system.js
```

This will:
1. ✅ Test SMTP connection
2. ✅ Send a real test email
3. ✅ Show you the result immediately

**You'll receive an email at: sailendrakondapalli@gmail.com**

---

## 📝 Commands Summary

| Command | What It Does |
|---------|-------------|
| `node check-email-processor.js` | Shows pending/sent/failed emails |
| `node test-email-system.js` | Sends a test email right now |
| `node process-emails-now.js` | Manually process pending emails |
| `npm start` | Start backend with email processor |

---

## 🎯 Bottom Line

**To check if emails are working:**

1. Open Gmail: sailendrakondapalli@gmail.com
2. Look for test email with subject: "🧪 Test Email from Localhost"
3. If you see it → ✅ Emails are working!
4. If not → Check spam folder or run test again

**For automatic order emails:**
- Backend must be running (`npm start`)
- Email processor runs every 60 seconds
- Emails will be sent automatically after payment

The backend is currently running on localhost, so pending emails should be sent within the next 60 seconds!
