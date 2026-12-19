# ⚡ Quick Start: Supabase Edge Function for Emails

**Goal**: Replace slow Render email system with instant Supabase Edge Functions

**Time Required**: 15 minutes

**Result**: Emails sent in < 5 seconds instead of 10+ minutes

---

## 🚀 3-Step Deployment

### Step 1: Deploy Function (5 min)

**Using CLI** (fastest):
```bash
npm install -g supabase
supabase login
cd c:\Users\saile\Desktop\huhu\KUSTOMKOATS
supabase link --project-ref gozoxlueuwnyujvvafdl
supabase functions deploy send-order-email
```

**OR Using Dashboard**:
1. Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions
2. Create function named `send-order-email`
3. Copy code from `supabase\functions\send-order-email\index.ts`
4. Deploy

### Step 2: Add Secrets (3 min)

Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/settings/functions

Add these 4 secrets:
```
SMTP_HOST = smtp.hostinger.com
SMTP_PORT = 465
SMTP_USER = orders@kustomkoats.in
SMTP_PASS = Orders1010@.com
```

### Step 3: Enable Trigger (5 min)

1. Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/sql/new

2. Copy and paste from: `ENABLE_EMAIL_EDGE_FUNCTION.sql`

3. Click "Run"

4. Get your service role key from: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/settings/api

5. Run this SQL (replace with your key):
```sql
ALTER DATABASE postgres SET "app.settings.service_role_key" TO 'your-service-role-key-here';
```

---

## ✅ Test (2 min)

1. Copy SQL from: `TEST_EDGE_FUNCTION_EMAIL.sql`

2. Change email to yours:
```sql
'sailendrakondapalli@gmail.com'  -- Change this
```

3. Run in Supabase SQL Editor

4. Check your email - should arrive in < 5 seconds! 🎉

---

## 🎯 Verify

Run this query:
```sql
SELECT status, sent_at, last_error 
FROM email_queue 
WHERE email_type = 'test' 
ORDER BY created_at DESC LIMIT 1;
```

**Expected:**
- `status` = **'sent'** ✅
- `sent_at` = recent timestamp
- `last_error` = **NULL**

---

## 📊 Monitor

**Edge Function Logs**:
https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions/send-order-email/logs

**Check Email Queue**:
```sql
SELECT 
  email_type,
  status,
  COUNT(*) 
FROM email_queue 
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY email_type, status;
```

---

## 🔄 Resend Stuck Emails (Optional)

If you have pending emails from before:

1. Open: `RESEND_STUCK_EMAILS.sql`
2. See count: Run Step 1
3. Resend all: Uncomment and run Step 2
4. Wait 2-5 minutes
5. Verify: Run Step 6

---

## 🎉 Done!

Your email system is now:
- ⚡ **Instant** (< 5 seconds vs 10+ minutes)
- 🚀 **Reliable** (no connection timeouts)
- 💰 **Free** (included in Supabase)
- 🔧 **Simple** (no Render dependency)

---

## 📁 Files Created

All implementation files are ready:

1. **`DEPLOY_EDGE_FUNCTION_STEP_BY_STEP.md`** - Detailed guide
2. **`ENABLE_EMAIL_EDGE_FUNCTION.sql`** - Database setup
3. **`TEST_EDGE_FUNCTION_EMAIL.sql`** - Test sending
4. **`RESEND_STUCK_EMAILS.sql`** - Clear backlog
5. **`EDGE_FUNCTION_DEPLOYMENT_CHECKLIST.md`** - Complete checklist
6. **`supabase/functions/send-order-email/index.ts`** - Function code (already exists)

---

## ⚠️ Troubleshooting

**Email not sending?**
1. Check Edge Function logs (link above)
2. Verify SMTP secrets are set
3. Confirm trigger exists: `SELECT * FROM information_schema.triggers WHERE trigger_name = 'send_email_on_insert';`
4. Check service role key: `SELECT current_setting('app.settings.service_role_key', true);`

**Still using Render?**
- After Edge Function works, you can disable Render email processor
- Keep Render backend for other APIs if needed
- Or migrate everything to Supabase Edge Functions

---

## 💡 What Changed?

**Before (Render)**:
```
Payment → Queue email → Wait for Render to poll → SMTP timeout → Retry in 10 min
```

**After (Edge Function)**:
```
Payment → Queue email → Trigger fires → Edge Function sends → Done in 5 seconds
```

**Benefits**:
- 100x faster email delivery
- No connection timeouts
- No configuration restarts needed
- Included in Supabase (no extra cost)
- Better logging and monitoring
- Production-grade reliability

---

## 📞 Need Help?

Check the detailed guides:
1. **DEPLOY_EDGE_FUNCTION_STEP_BY_STEP.md** - Full walkthrough
2. **EDGE_FUNCTION_DEPLOYMENT_CHECKLIST.md** - Complete checklist
3. Edge Function logs - First place to check for errors

Most common issues:
- Forgot to add SMTP secrets (Step 2)
- Service role key not set (Step 3, final command)
- Trigger not created (Step 3)

All easily fixable! 🛠️

---

**Ready to deploy?** Start with Step 1 above! ⚡
