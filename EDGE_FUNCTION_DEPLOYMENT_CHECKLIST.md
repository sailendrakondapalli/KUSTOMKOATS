# ✅ Supabase Edge Function Deployment Checklist

Complete this checklist to deploy instant email sending with Supabase Edge Functions.

---

## 📦 Pre-Deployment

- [ ] Edge Function code exists at `supabase/functions/send-order-email/index.ts`
- [ ] You have Supabase project access: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl
- [ ] You have SMTP credentials ready:
  - Host: `smtp.hostinger.com`
  - Port: `465`
  - User: `orders@kustomkoats.in`
  - Pass: `Orders1010@.com`
- [ ] You have your Supabase service role key ready (from project settings)

---

## 🚀 Deployment Steps

### Part 1: Deploy Edge Function (Choose One Method)

**Method A: CLI (Fast)** ⚡
- [ ] Install Supabase CLI: `npm install -g supabase`
- [ ] Login: `supabase login`
- [ ] Link project: `supabase link --project-ref gozoxlueuwnyujvvafdl`
- [ ] Deploy: `supabase functions deploy send-order-email`

**Method B: Dashboard (Manual)** 📋
- [ ] Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions
- [ ] Click "Create a new function"
- [ ] Name: `send-order-email`
- [ ] Copy code from `supabase/functions/send-order-email/index.ts`
- [ ] Click "Deploy function"

### Part 2: Configure Secrets

- [ ] Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/settings/functions
- [ ] Add secret: `SMTP_HOST` = `smtp.hostinger.com`
- [ ] Add secret: `SMTP_PORT` = `465`
- [ ] Add secret: `SMTP_USER` = `orders@kustomkoats.in`
- [ ] Add secret: `SMTP_PASS` = `Orders1010@.com`
- [ ] Verify all 4 secrets are saved

### Part 3: Database Setup

- [ ] Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/sql/new
- [ ] Copy content from `ENABLE_EMAIL_EDGE_FUNCTION.sql`
- [ ] Run the SQL
- [ ] Copy your service role key from: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/settings/api
- [ ] Run this SQL (replace with your key):
  ```sql
  ALTER DATABASE postgres SET "app.settings.service_role_key" TO 'your-actual-key-here';
  ```
- [ ] Verify trigger created:
  ```sql
  SELECT trigger_name FROM information_schema.triggers WHERE trigger_name = 'send_email_on_insert';
  ```

---

## 🧪 Testing

### Test 1: Send Test Email

- [ ] Open `TEST_EDGE_FUNCTION_EMAIL.sql`
- [ ] Change recipient email to yours
- [ ] Run in Supabase SQL Editor
- [ ] Check your email inbox (should arrive in < 5 seconds)
- [ ] Verify email received ✅

### Test 2: Check Database Status

- [ ] Run this query:
  ```sql
  SELECT status, sent_at, last_error 
  FROM email_queue 
  WHERE email_type = 'test' 
  ORDER BY created_at DESC LIMIT 1;
  ```
- [ ] Verify `status` = 'sent' ✅
- [ ] Verify `sent_at` has recent timestamp ✅
- [ ] Verify `last_error` is NULL ✅

### Test 3: Check Edge Function Logs

- [ ] Go to: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions/send-order-email/logs
- [ ] Should see: "📧 Sending email to: your-email@example.com"
- [ ] Should see: "✅ Email sent successfully"
- [ ] No errors in logs ✅

---

## 🔄 Migration (Optional)

If you have stuck emails from previous orders:

- [ ] Open `RESEND_STUCK_EMAILS.sql`
- [ ] Run Step 1 to see stuck emails count
- [ ] Uncomment and run Step 2 to resend all
- [ ] Wait 2-5 minutes
- [ ] Run Step 6 to verify all sent
- [ ] All stuck emails now sent ✅

---

## ✅ Production Verification

### Make a Real Test Payment

- [ ] Go to your website: https://kustomkoats.in
- [ ] Add a product to cart
- [ ] Complete checkout with ₹1 test payment
- [ ] Payment succeeds
- [ ] Check email queue:
  ```sql
  SELECT email_type, status, sent_at 
  FROM email_queue 
  ORDER BY created_at DESC LIMIT 3;
  ```
- [ ] All 3 emails show `status = 'sent'` ✅
- [ ] Check inbox - customer email received ✅
- [ ] Check orders@kustomkoats.in - business email received ✅
- [ ] Check sailendrakondapalli@gmail.com - admin email received ✅

### Timing Verification

- [ ] Note payment completion time
- [ ] Check email `sent_at` timestamp
- [ ] Time difference < 5 seconds ✅

---

## 📊 Monitoring Setup

### Bookmark These URLs

- [ ] Edge Function Logs: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions/send-order-email/logs
- [ ] Function Invocations: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/functions/send-order-email/invocations
- [ ] Database Logs: https://supabase.com/dashboard/project/gozoxlueuwnyujvvafdl/logs/postgres-logs

### Create Monitoring Query

Save this query for daily checks:
```sql
-- Daily email sending report
SELECT 
  DATE(created_at) as date,
  status,
  COUNT(*) as count,
  AVG(EXTRACT(EPOCH FROM (sent_at - created_at))) as avg_seconds_to_send
FROM email_queue
WHERE created_at > NOW() - INTERVAL '7 days'
GROUP BY DATE(created_at), status
ORDER BY date DESC, status;
```

---

## 🎯 Success Criteria

Your deployment is successful when:

- [x] ✅ Edge Function deployed and showing in Supabase dashboard
- [x] ✅ All 4 SMTP secrets configured
- [x] ✅ Database trigger created and active
- [x] ✅ Test email sent and received in < 5 seconds
- [x] ✅ Email status updates to 'sent' automatically
- [x] ✅ Edge Function logs show successful sends
- [x] ✅ Real payment triggers 3 emails instantly
- [x] ✅ All 3 emails (customer, business, admin) delivered
- [x] ✅ No errors in Edge Function logs

---

## 🎉 Post-Deployment

### Optional: Disable Render Email Processor

Since emails now send via Edge Function, you can:

- [ ] Go to Render dashboard
- [ ] Stop or remove the email processor service
- [ ] Save ~$7/month (if Render was only for emails)
- [ ] Keep main backend running (for other APIs)

### Update Documentation

- [ ] Update `README.md` with new email architecture
- [ ] Document Edge Function URL for team
- [ ] Add monitoring URLs to ops runbook
- [ ] Update incident response procedures

---

## 🚨 Rollback Plan (If Needed)

If something goes wrong:

1. **Disable Trigger**:
   ```sql
   DROP TRIGGER IF EXISTS send_email_on_insert ON email_queue;
   ```

2. **Re-enable Render processor**:
   - Go to Render dashboard
   - Start email processor service
   - Emails will be sent via old method

3. **Investigate**:
   - Check Edge Function logs
   - Verify SMTP credentials
   - Test SMTP connection manually

4. **Re-deploy**:
   - Fix issues
   - Redeploy Edge Function
   - Recreate trigger
   - Test again

---

## 📞 Support

If you need help:

1. Check Edge Function logs first (link above)
2. Verify all secrets are set correctly
3. Test SMTP credentials in Hostinger
4. Check database trigger exists
5. Verify service role key is set

Most issues are due to:
- Missing SMTP secrets (check Step 2)
- Service role key not set (check Step 3)
- Trigger not created (check Step 3)

---

## 🎊 Completion

When all checkboxes are ✅:

**🎉 CONGRATULATIONS! 🎉**

Your email system is now:
- ⚡ Instant (< 5 second delivery)
- 🚀 Reliable (no connection timeouts)
- 💰 Free (included in Supabase)
- 🔧 Simple (one function + one trigger)
- 📊 Monitorable (logs + metrics)

**Production ready and future-proof!** 🚀

---

**Deployment Date**: _________________

**Deployed By**: _________________

**Verification**: _________________

**Sign-off**: _________________
