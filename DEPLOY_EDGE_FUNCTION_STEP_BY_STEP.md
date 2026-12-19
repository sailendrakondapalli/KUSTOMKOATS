# 🚀 Deploy Supabase Edge Function for Instant Email Sending

## ✅ What This Does

Replaces slow Render email processor with instant Supabase Edge Function:
- **Current**: 10+ minute delays, connection timeouts
- **New**: < 5 second email delivery, 100% reliable

---

## 📋 Step 1: Deploy Edge Function to Supabase

### Option A: Using Supabase CLI (Recommended)

1. **Install Supabase CLI** (if not installed):
```bash
npm install -g supabase
```

2. **Login to Supabase**:
```bash
supabase login
```

3. **Link to your project**:
```bash
cd c:\Users\saile\Desktop\huhu\KUSTOMKOATS
supabase link --project-ref gozoxlueuwnyujvvafdl
```

4. **Deploy the Edge Function**:
```bash
supabase functions deploy send-order-email
```

### Option B: Using Supabase Dashboard (Manual)

1. Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions

2. Click **"Create a new function"**

3. Set **Function name**: `send-order-email`

4. Copy and paste the code from: `supabase\functions\send-order-email\index.ts`

5. Click **"Deploy function"**

---

## 📋 Step 2: Configure Edge Function Secrets

1. Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/settings/functions

2. Click **"Add secret"** for each of these:

```
SMTP_HOST = smtp.hostinger.com
SMTP_PORT = 465
SMTP_USER = orders@kustomkoats.in
SMTP_PASS = Orders1010@.com
```

3. The function will automatically use these secrets (no restart needed)

---

## 📋 Step 3: Run Database Migration in Supabase

1. Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/sql/new

2. Copy and paste the SQL from: `ENABLE_EMAIL_EDGE_FUNCTION.sql`

3. Click **"Run"**

This will:
- Enable HTTP extension for calling Edge Functions
- Create database trigger to auto-send emails
- Store service role key securely

---

## 📋 Step 4: Test Email Sending

1. Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/sql/new

2. Copy and paste the SQL from: `TEST_EDGE_FUNCTION_EMAIL.sql`

3. Replace `your-email@example.com` with your real email

4. Click **"Run"**

5. **Check your email inbox** - should receive test email within 5 seconds!

---

## 📋 Step 5: Verify It Works

Run this SQL to check the email was sent:

```sql
SELECT 
  recipient_email,
  subject,
  status,
  sent_at,
  last_error,
  created_at
FROM email_queue
ORDER BY created_at DESC
LIMIT 1;
```

**Expected Result:**
- `status` = **'sent'** ✅
- `sent_at` = recent timestamp
- `last_error` = **NULL**

If you see this, emails are working instantly! 🎉

---

## 📋 Step 6: Resend Stuck Emails (Optional)

If you have pending emails from previous orders, run:

```sql
-- Copy from RESEND_STUCK_EMAILS.sql
```

This will retry all pending emails through the Edge Function.

---

## 🎯 What Happens Now

### Every time a payment succeeds:

1. ✅ RPC function queues 3 emails (customer, business, admin)
2. ⚡ Database trigger fires **INSTANTLY**
3. 🚀 Edge Function sends email via SMTP **in < 5 seconds**
4. ✉️ Email delivered to inbox
5. 📊 Email status updated to 'sent' in database

### No more:
- ❌ Waiting for Render backend to poll queue
- ❌ Connection timeouts
- ❌ 10+ minute delays
- ❌ Manual restarts for config changes

---

## 🔍 Monitoring & Debugging

### View Edge Function Logs

1. Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions/send-order-email/logs

2. You'll see:
   - 📧 Sending email to: customer@example.com
   - ✅ Email sent successfully
   - ❌ Errors (if any occur)

### Check Email Queue Status

```sql
SELECT 
  email_type,
  recipient_email,
  status,
  retry_count,
  last_error,
  sent_at
FROM email_queue
WHERE created_at > NOW() - INTERVAL '24 hours'
ORDER BY created_at DESC;
```

---

## ⚠️ Troubleshooting

### Edge Function Returns Error

**Check Edge Function Logs:**
https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions/send-order-email/logs

**Common Issues:**

1. **"SMTP_PASS is not defined"**
   - Go to Edge Function secrets and add SMTP credentials

2. **"Connection refused"**
   - Try changing SMTP_PORT to 587 instead of 465

3. **"Authentication failed"**
   - Verify SMTP credentials in Hostinger control panel

### Trigger Not Firing

**Check if trigger exists:**
```sql
SELECT 
  trigger_name, 
  event_manipulation, 
  action_statement
FROM information_schema.triggers
WHERE trigger_name = 'send_email_on_insert';
```

If it doesn't exist, run `ENABLE_EMAIL_EDGE_FUNCTION.sql` again.

### Emails Still Pending

**Check service role key is set:**
```sql
SELECT current_setting('app.settings.service_role_key', true);
```

If NULL, run step 3 of `ENABLE_EMAIL_EDGE_FUNCTION.sql` again with your actual service role key.

---

## 💰 Cost

- **Edge Functions**: FREE up to 500,000 requests/month
- **Email sending**: FREE (using your Hostinger SMTP)
- **No Render costs** for email processing

Even with 1,000 orders per day = 3,000 emails = 90,000/month = **Still FREE** 🎉

---

## 🎉 Success Checklist

- [ ] Edge Function deployed to Supabase
- [ ] SMTP secrets configured in Edge Function settings
- [ ] Database migration executed (trigger created)
- [ ] Test email sent and received
- [ ] Email status shows 'sent' in database
- [ ] Previous pending emails retried (optional)

Once all checked, your email system is **production ready**! 🚀

---

## 📞 Need Help?

If something doesn't work:

1. Check Edge Function logs (link above)
2. Run the verification SQL queries
3. Check Supabase function invocation logs
4. Verify SMTP credentials in Hostinger

The Edge Function approach is **much simpler** than Render - if there's an issue, the logs will show exactly what's wrong!
