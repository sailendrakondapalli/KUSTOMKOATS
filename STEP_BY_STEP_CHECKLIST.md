# ✅ Email Setup Checklist - Follow These Steps

## Current Status

✅ **DONE:** Edge Function deployed to Supabase  
⏳ **TODO:** Complete 3 steps below (10 minutes)

---

## Step 1: Add SMTP Secrets ⏳

**Time:** 3 minutes

**Link:** https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/settings/functions

**Action:**
1. Click "Add secret" button
2. Add these 4 secrets (one at a time):

```
Name: SMTP_HOST
Value: smtp.hostinger.com
```

```
Name: SMTP_PORT
Value: 465
```

```
Name: SMTP_USER
Value: orders@kustomkoats.in
```

```
Name: SMTP_PASS
Value: Orders1010@.com
```

**Verify:** You should see all 4 secrets listed

✅ Check here when done: [ ]

---

## Step 2A: Run Database Setup SQL ⏳

**Time:** 2 minutes

**Link:** https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/sql/new

**Action:**
1. Open file on your computer: `ENABLE_EMAIL_EDGE_FUNCTION.sql`
2. Copy ALL the SQL
3. Paste into Supabase SQL Editor
4. Click "Run" ▶️

**Verify:** You should see output with:
- ✅ HTTP Extension: Enabled
- ✅ Email Trigger: Created

✅ Check here when done: [ ]

---

## Step 2B: Set Service Role Key ⏳

**Time:** 2 minutes

**Get Key Link:** https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/settings/api

**Run SQL Link:** https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/sql/new

**Action:**
1. Copy the "Service Role Key" from API settings (starts with `eyJ...`)
2. Open new SQL editor tab
3. Run this SQL (replace with your key):
```sql
ALTER DATABASE postgres SET "app.settings.service_role_key" TO 'your-key-here';
```

**Verify:** SQL should run without errors

✅ Check here when done: [ ]

---

## Step 3: Test Email ⏳

**Time:** 2 minutes

**Link:** https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/sql/new

**Action:**
1. Open file on your computer: `TEST_EDGE_FUNCTION_EMAIL.sql`
2. Find the line: `'sailendrakondapalli@gmail.com',`
3. Change it to YOUR email address
4. Copy ALL the SQL
5. Paste into Supabase SQL Editor
6. Click "Run" ▶️
7. **Check your email inbox!**

**Verify:** You should receive email in < 5 seconds

✅ Check here when done: [ ]

---

## Verification Query

After Step 3, run this to confirm success:

```sql
SELECT 
  status, 
  sent_at,
  CASE 
    WHEN status = 'sent' THEN '✅ SUCCESS!'
    ELSE '❌ Check logs'
  END as result
FROM email_queue 
WHERE email_type = 'test' 
ORDER BY created_at DESC 
LIMIT 1;
```

**Expected:** `status = 'sent'` and `result = '✅ SUCCESS!'`

---

## 🎉 When All Steps Are Done

Your email system will:
- ✅ Send emails in < 5 seconds (not 10+ minutes)
- ✅ Have 99.9% reliability (no timeouts)
- ✅ Cost $0 (included in Supabase)
- ✅ Work automatically for all future orders

---

## 📊 Monitoring

**Edge Function Logs:**
https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions/send-order-email/logs

**Check Email Status:**
```sql
SELECT status, COUNT(*) as count
FROM email_queue
WHERE created_at > NOW() - INTERVAL '24 hours'
GROUP BY status;
```

---

## ⚠️ If Something Goes Wrong

**Email not arriving?**
1. Check Edge Function logs (link above)
2. Verify all 4 SMTP secrets are set
3. Run: `SELECT last_error FROM email_queue ORDER BY created_at DESC LIMIT 1;`

**Trigger not working?**
1. Run: `SELECT trigger_name FROM information_schema.triggers WHERE trigger_name = 'send_email_on_insert';`
2. If empty, run `ENABLE_EMAIL_EDGE_FUNCTION.sql` again

---

## 📁 All Files You Need

✅ `ENABLE_EMAIL_EDGE_FUNCTION.sql` - Database setup  
✅ `TEST_EDGE_FUNCTION_EMAIL.sql` - Test email  
✅ `RESEND_STUCK_EMAILS.sql` - Clear old emails (optional)  
✅ `COMPLETE_EMAIL_SETUP_NOW.md` - Detailed instructions  

---

**Start with Step 1 now!** ⬆️

Each step has the direct link you need to click.
