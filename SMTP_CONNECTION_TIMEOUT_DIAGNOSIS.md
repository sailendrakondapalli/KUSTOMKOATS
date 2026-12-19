# SMTP Connection Timeout Issue

## 🔴 Current Problem

Emails are **queued successfully** but **failing to send** with error:
```
Connection timeout
```

## 📊 Evidence

From the email_queue table:
```json
{
  "id": "1bfb608f-80bc-4aaf-a1c5-85b899e417da",
  "recipient_email": "sailendrakondapalli@gmail.com",
  "email_type": "order_notification_admin",
  "subject": "New Order #a82a4abd... — ₹1",
  "status": "pending",
  "retry_count": 1,
  "last_error": "Connection timeout",
  "created_at": "2026-12-19 17:28:33",
  "scheduled_at": "2026-12-19 17:39:59" (next retry)
}
```

## 🔍 Root Cause Analysis

### The SMTP server (`smtp.hostinger.com:465`) is not reachable from Render

**Possible reasons:**

### 1. **Environment Variables Not Applied** ⚠️ MOST LIKELY
   - Render service didn't restart after adding env vars
   - Variables were added but service is still using old config
   - **Solution**: Manual restart required

### 2. **Hostinger SMTP Port 465 Blocked**
   - Render might block outbound connections on port 465
   - Some cloud platforms restrict SMTP ports for security
   - **Solution**: Try port 587 (TLS/STARTTLS) instead

### 3. **Hostinger Firewall/IP Restrictions**
   - Hostinger might be blocking Render's IP addresses
   - Some SMTP servers require IP whitelisting
   - **Solution**: Check Hostinger email settings

### 4. **Wrong SMTP Credentials**
   - Username/password might be incorrect
   - Account might be suspended
   - **Solution**: Verify credentials in Hostinger control panel

## ✅ Step-by-Step Fix

### Step 1: Verify Environment Variables in Render

1. Go to Render Dashboard → Backend Service
2. Click "Environment" tab
3. Confirm these exist:
   ```
   SMTP_HOST = smtp.hostinger.com
   SMTP_PORT = 465
   SMTP_USER = orders@kustomkoats.in
   SMTP_PASS = Orders1010@.com
   ```

### Step 2: **MANUALLY RESTART the Service**

This is critical! Adding env vars doesn't always trigger a restart.

1. Go to Render Dashboard → Backend Service
2. Click "Manual Deploy" button (top right)
3. Select "Deploy latest commit"
4. Wait for deployment to complete (~2-3 minutes)
5. Check "Events" tab - should show "Deploy live"

### Step 3: Check Render Logs After Restart

1. Go to "Logs" tab
2. Look for:
   - ✅ **Good**: `Email processor started` or `SMTP configured`
   - ❌ **Bad**: Still seeing `Connection timeout`

### Step 4: If Still Failing, Try Port 587

Port 465 uses SSL, port 587 uses STARTTLS. Some platforms block 465.

1. In Render Environment variables, change:
   ```
   SMTP_PORT = 587  (instead of 465)
   ```
2. Save and manually restart again
3. Wait 5 minutes and check logs

### Step 5: Test SMTP Credentials

Login to Hostinger control panel:
1. Go to Email → Email Accounts
2. Find `orders@kustomkoats.in`
3. Verify:
   - ✅ Account is active
   - ✅ Password is correct
   - ✅ SMTP is enabled
   - ✅ No IP restrictions

### Step 6: Check Hostinger SMTP Settings

Hostinger might require different settings:
- **Server**: `smtp.hostinger.com` ✓
- **Port**: Try both 465 (SSL) and 587 (TLS)
- **Authentication**: Required ✓
- **Username**: Full email `orders@kustomkoats.in` ✓
- **Security**: SSL/TLS

## 🧪 Testing

After restarting, the queued email will automatically retry at:
```
scheduled_at: 2026-12-19 17:39:59
```

**Check if it works:**

```sql
SELECT 
  email_type,
  status,
  retry_count,
  last_error,
  sent_at
FROM email_queue
WHERE id = '1bfb608f-80bc-4aaf-a1c5-85b899e417da';
```

**Expected after fix:**
- `status` = 'sent'
- `sent_at` = recent timestamp
- `last_error` = NULL

**If still failing:**
- `status` = 'pending' or 'failed'
- `retry_count` = 2 or 3
- `last_error` = new error message (tells us what's wrong)

## 🎯 Most Likely Solution

**MANUALLY RESTART THE RENDER SERVICE**

The environment variables are probably added but the Node.js process hasn't restarted to pick them up.

After manual restart:
1. Wait 5 minutes
2. Run `CHECK_EMAILS_CORRECT.sql`
3. Check if `status` changed to 'sent'
4. Check your email inboxes

## 📧 Alternative: Use Different SMTP Provider

If Hostinger continues to fail, consider:
- **SendGrid** (free tier: 100 emails/day)
- **Mailgun** (free tier: 5,000 emails/month)
- **Amazon SES** (very cheap, reliable)
- **Gmail SMTP** (if using G Suite/Workspace)

These are more reliable for cloud deployments and rarely have connection issues.

## 🔄 Current Email Queue Status

**Latest email:**
- Order: `a82a4abd-a016-4b73-a5f5-da7f677e32c5`
- Customer: Sailendra Kondapalli (sailendrakondapalli@gmail.com)
- Amount: ₹1
- Status: **PENDING** (will retry automatically)
- Error: **Connection timeout**
- Next retry: ~10 minutes from first attempt

The email system IS working - emails are being queued correctly. The only issue is the SMTP connection to Hostinger's server.
