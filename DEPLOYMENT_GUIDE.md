# KUSTOM KOATS - Email System Deployment Guide

**Version:** 1.0  
**Date:** December 6, 2026

---

## 📋 PRE-DEPLOYMENT CHECKLIST

### 1. Database Migration
- [ ] Backup your Supabase database
- [ ] Run `migration041.sql` via Supabase SQL Editor
- [ ] Verify tables created: `email_queue`, `email_logs`, `contact_submissions`, `enquiry_submissions`
- [ ] Verify RLS policies are active

### 2. Environment Variables
- [ ] Update backend `.env` with correct SMTP credentials
- [ ] Add `ADMIN_EMAIL` variable if not present
- [ ] Remove any hardcoded passwords from code
- [ ] Never commit `.env` to git

### 3. Code Deployment
- [ ] Pull latest code to production server
- [ ] Run `npm install` in backend directory
- [ ] Restart backend server

---

## 🗄️ DATABASE MIGRATION

### Step 1: Access Supabase Dashboard
1. Go to [https://supabase.com](https://supabase.com)
2. Select your KUSTOMKOATS project
3. Click "SQL Editor" in the left sidebar

### Step 2: Run Migration
1. Click "New Query"
2. Copy the entire contents of `database/migrations/migration041.sql`
3. Paste into the SQL Editor
4. Click "Run" (or press Ctrl/Cmd + Enter)
5. Wait for confirmation message

### Step 3: Verify Migration
Run this verification query:
```sql
SELECT table_name, 
       (SELECT COUNT(*) FROM information_schema.columns 
        WHERE table_name = t.table_name) as column_count
FROM information_schema.tables t
WHERE table_schema = 'public'
  AND table_name IN ('email_queue', 'email_logs', 'contact_submissions', 'enquiry_submissions')
ORDER BY table_name;
```

Expected output: 4 tables with their column counts.

---

## 🔐 ENVIRONMENT CONFIGURATION

### Backend Environment Variables

Update `backend/.env` on your production server (Render):

```env
# ============================================
# SMTP EMAIL CONFIGURATION
# ============================================

# Hostinger SMTP Settings
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=orders@kustomkoats.in
SMTP_PASS=your_actual_password_here

# Email Recipients
RECEIVER_EMAIL=info@kustomkoats.in
ADMIN_EMAIL=sailendrakondapalli@gmail.com

# ============================================
# EXISTING CONFIGURATION (Keep as is)
# ============================================

SUPABASE_URL=https://gozoxlueuwnyujvvafdl.supabase.co
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key
FRONTEND_URL=https://www.kustomkoats.in
PORT=3001
NODE_ENV=production

# ... other existing variables
```

### Render.com Deployment Steps

1. Go to your Render dashboard
2. Select your backend service
3. Click "Environment" tab
4. Add/Update these variables:
   - `SMTP_HOST` → `smtp.hostinger.com`
   - `SMTP_PORT` → `465`
   - `SMTP_USER` → `orders@kustomkoats.in`
   - `SMTP_PASS` → (your actual password)
   - `RECEIVER_EMAIL` → `info@kustomkoats.in`
   - `ADMIN_EMAIL` → `sailendrakondapalli@gmail.com`
5. Click "Save Changes"
6. Render will automatically redeploy

---

## 📧 HOSTINGER SMTP CONFIGURATION

### Create Email Account (If Not Already Created)

1. **Login to Hostinger:**
   - Go to [https://hpanel.hostinger.com](https://hpanel.hostinger.com)
   - Login with your credentials

2. **Access Email:**
   - Click "Emails" in left sidebar
   - Click "Manage" next to kustomkoats.in

3. **Create Mailbox:**
   - Click "Create Email Account"
   - Email: `orders@kustomkoats.in`
   - Password: (create a strong password)
   - Mailbox size: At least 1GB recommended
   - Click "Create"

4. **SMTP Settings:**
   - Server: `smtp.hostinger.com`
   - Port: `465` (SSL) or `587` (TLS)
   - Security: SSL/TLS
   - Authentication: Required

5. **Test Login:**
   - Use webmail at `https://webmail.hostinger.com`
   - Login with `orders@kustomkoats.in` and your password

### Important Notes:
- **Port 465:** Use SSL encryption (recommended)
- **Port 587:** Use TLS encryption (alternative)
- **Daily Limit:** Hostinger typically allows 100-500 emails/day per account
- **Spam Prevention:** Configure SPF, DKIM, and DMARC records (see below)

---

## 🛡️ EMAIL AUTHENTICATION (DNS RECORDS)

### SPF Record
Add this TXT record to your domain DNS:

**Name:** `@` or `kustomkoats.in`  
**Type:** `TXT`  
**Value:** `v=spf1 include:_spf.hostinger.com ~all`

### DKIM Record
1. Go to Hostinger hPanel → Emails → Email Accounts
2. Click "Email Settings"
3. Find DKIM record
4. Copy the DKIM key provided
5. Add as TXT record in DNS:
   - **Name:** `default._domainkey`
   - **Type:** `TXT`
   - **Value:** (paste DKIM key from Hostinger)

### DMARC Record
**Name:** `_dmarc`  
**Type:** `TXT`  
**Value:** `v=DMARC1; p=none; rua=mailto:dmarc@kustomkoats.in`

### Verification
After adding records (wait 24-48 hours for propagation):
```bash
# Check SPF
nslookup -type=txt kustomkoats.in

# Check DKIM
nslookup -type=txt default._domainkey.kustomkoats.in

# Check DMARC
nslookup -type=txt _dmarc.kustomkoats.in
```

---

## 🚀 DEPLOYMENT STEPS

### Step 1: Backend Deployment

```bash
# On your local machine
cd backend
git add .
git commit -m "Add email system integration"
git push origin main
```

Render will automatically deploy.

### Step 2: Verify Deployment

```bash
# Check if backend is running
curl https://kustomkoats-backend.onrender.com/health

# Expected response:
# {"status":"ok","timestamp":"2026-12-06T...", "service":"KustomKoats Backend API"}
```

### Step 3: Verify Email Queue Processor

Check server logs on Render:
```
✅ Email queue processor started (interval: 60000ms)
```

### Step 4: Test SMTP Connection

```bash
# Using curl (replace with your admin JWT token)
curl -X GET https://kustomkoats-backend.onrender.com/api/emails/test-connection \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"

# Expected response:
# {"success":true,"message":"SMTP connection verified successfully",...}
```

---

## 🧪 TESTING

### Test 1: SMTP Connection
1. Login to admin panel: `https://www.kustomkoats.in/admin`
2. Navigate to Email Management (once implemented)
3. Click "Test Connection"
4. Should show: "SMTP connection verified successfully"

### Test 2: Send Test Email
1. In admin Email Management page
2. Enter your email address
3. Click "Send Test Email"
4. Check your inbox (may take 1-2 minutes)
5. Check spam folder if not in inbox

### Test 3: Contact Form
1. Go to `https://www.kustomkoats.in/contact`
2. Fill out contact form
3. Submit
4. Check:
   - `info@kustomkoats.in` should receive admin notification
   - Your email should receive confirmation
   - Check database: `contact_submissions` table should have new entry
   - Check database: `email_queue` table should have 2 entries

### Test 4: Product Enquiry
1. Go to any product page
2. Click "Enquire" button
3. Fill form and submit
4. Check:
   - Admin receives enquiry notification
   - Customer receives confirmation
   - Database has records

### Test 5: Order Workflow
1. Create a test order (use test payment)
2. Check:
   - Customer receives order confirmation
   - Admin receives new order notification
   - Emails are in queue with status 'sent'

### Test 6: Order Status Update
1. Go to admin orders page
2. Update order status to "shipped"
3. Add tracking number
4. Save
5. Check:
   - Customer receives shipping notification with tracking
   - Email log shows successful send

### Test 7: Wholesale Application
1. Submit wholesale application
2. Check:
   - Admin receives application notification
   - Applicant receives confirmation
3. Approve/reject application from admin panel
4. Check:
   - Applicant receives approval/rejection email

---

## 📊 MONITORING

### Check Email Queue Status

```bash
curl -X GET https://kustomkoats-backend.onrender.com/api/emails/stats \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"

# Response shows:
# - pending: X
# - processing: X
# - sent: X
# - failed: X
```

### View Failed Emails

```bash
curl -X GET "https://kustomkoats-backend.onrender.com/api/emails/logs?status=failed" \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

### Retry Failed Email

```bash
curl -X POST https://kustomkoats-backend.onrender.com/api/emails/retry/EMAIL_ID \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

### Manual Queue Processing

```bash
curl -X POST https://kustomkoats-backend.onrender.com/api/emails/process-queue \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

---

## 🐛 TROUBLESHOOTING

### Issue: Emails Not Sending

**Check 1: SMTP Connection**
```bash
curl -X GET https://kustomkoats-backend.onrender.com/api/emails/test-connection \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

**Check 2: Environment Variables**
- Verify SMTP credentials are correct on Render
- Check Hostinger email account is active
- Verify password hasn't expired

**Check 3: Queue Processor**
```bash
curl -X GET https://kustomkoats-backend.onrender.com/api/emails/processor-status \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

**Check 4: Database**
```sql
-- Check pending emails
SELECT * FROM email_queue WHERE status = 'pending' ORDER BY created_at DESC LIMIT 10;

-- Check failed emails
SELECT * FROM email_queue WHERE status = 'failed' ORDER BY created_at DESC LIMIT 10;

-- Check recent logs
SELECT * FROM email_logs ORDER BY sent_at DESC LIMIT 20;
```

### Issue: Emails Going to Spam

**Solutions:**
1. Configure SPF, DKIM, DMARC records (see above)
2. Send test emails to yourself first
3. Mark as "Not Spam" in your inbox
4. Warm up the email account (send gradually increasing volumes)
5. Avoid spam trigger words in subject lines
6. Include unsubscribe link (for marketing emails)

### Issue: Queue Processor Not Running

**Check Server Logs:**
```bash
# On Render dashboard
# Go to your service → Logs tab
# Look for:
# "🚀 Starting email queue processor..."
# "✅ Email queue processor started"
```

**Manual Restart:**
```bash
# Trigger manual redeploy on Render
# Or restart the service
```

### Issue: High Failure Rate

**Check:**
1. SMTP credentials validity
2. Daily sending limit not exceeded
3. Hostinger server not down
4. Network connectivity from Render to Hostinger
5. Email content not triggering spam filters

---

## 📈 PERFORMANCE OPTIMIZATION

### Queue Processing Interval
Default: 60 seconds

To adjust, modify in `server.js`:
```javascript
startEmailQueueProcessor(30000); // 30 seconds
```

### Batch Size
Default: 5 emails per batch

To adjust, modify in `emailQueueProcessor.js`:
```javascript
const pendingEmails = await getPendingEmails(10); // 10 at a time
```

### Database Cleanup
Run periodically to delete old logs:
```sql
SELECT public.cleanup_old_email_logs(); -- Keeps last 90 days
```

### Monitoring Recommendations
- Check failed emails daily
- Review email logs weekly
- Monitor queue size (should stay near 0)
- Alert if pending emails > 50

---

## 🔒 SECURITY BEST PRACTICES

1. **Never commit `.env` files to git**
2. **Rotate SMTP password** every 90 days
3. **Use strong passwords** (16+ characters, mixed case, numbers, symbols)
4. **Monitor for unauthorized access** to admin email endpoints
5. **Enable 2FA** on Hostinger account
6. **Restrict admin panel** access by IP if possible
7. **Regular security audits** of email logs
8. **Report suspicious activity** immediately

---

## 📞 SUPPORT CONTACTS

**Hostinger Support:**
- Website: https://www.hostinger.com/contact
- Live Chat: Available 24/7
- Email: support@hostinger.com

**Supabase Support:**
- Dashboard: https://supabase.com/dashboard
- Docs: https://supabase.com/docs
- Discord: https://discord.supabase.com

**Render Support:**
- Dashboard: https://dashboard.render.com
- Docs: https://render.com/docs
- Support: support@render.com

---

## ✅ POST-DEPLOYMENT VERIFICATION

After deployment, verify these items:

- [ ] Database migration completed successfully
- [ ] Email queue table has correct schema
- [ ] SMTP connection test passes
- [ ] Test email received successfully
- [ ] Contact form sends emails
- [ ] Product enquiry sends emails
- [ ] Order confirmation emails work
- [ ] Order status update emails work
- [ ] Wholesale application emails work
- [ ] Wholesale approval/rejection emails work
- [ ] Email queue processor is running
- [ ] Failed emails can be retried
- [ ] Email logs are being created
- [ ] SPF/DKIM/DMARC records configured
- [ ] Emails not going to spam
- [ ] Admin can access email management endpoints

---

**Deployment completed successfully!** 🎉

For questions or issues, refer to `SMTP_INTEGRATION_STATUS.md` for implementation details.
