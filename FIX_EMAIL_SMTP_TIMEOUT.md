# Fix Email SMTP Connection Timeout

## Problem
Emails are queued but failing to send with error: `"SMTP verification failed: Connection timeout"`

Orders affected:
- #13F7FEC2 (jayasrisrinivas1715@gmail.com) - 3 emails queued, marked "sent" but failed
- #4C435A36 (sailendrakondapalli@gmail.com) - 3 emails failed

## Root Cause
Your email sending service cannot connect to send emails. This is NOT a code issue - it's a configuration/service issue.

## Solution Options

### Option 1: Check Resend API Key (RECOMMENDED)

1. Go to Supabase Dashboard → Project Settings → Edge Functions → Secrets
2. Check if `RESEND_API_KEY` exists and is correct
3. If missing or wrong, get your API key from https://resend.com/api-keys
4. Set it: `supabase secrets set RESEND_API_KEY=re_xxxxx...`

### Option 2: Check if Email Edge Function Exists

The emails might be using an Edge Function to send. Check:

```bash
cd C:\Users\saile\Desktop\huhu\KUSTOMKOATS
supabase functions list
```

Look for a function like `send-email` or `email-processor`. If it doesn't exist, we need to create it.

### Option 3: Check Email Service in Backend .env

Your backend might be configured to use an SMTP service. Check:

**File:** `backend/.env`

Look for these variables:
```
EMAIL_SERVICE=resend
RESEND_API_KEY=re_xxxxx...
SMTP_HOST=smtp.resend.com
SMTP_PORT=465 or 587
SMTP_USER=...
SMTP_PASS=...
```

## Quick Test

After fixing the configuration, run this SQL to retry the failed emails:

```sql
-- Reset failed emails to pending so they retry
UPDATE email_queue
SET 
    status = 'pending',
    retry_count = 0,
    scheduled_at = NOW(),
    last_error = NULL
WHERE status IN ('sent', 'failed', 'pending')
AND last_error LIKE '%Connection timeout%';
```

## What To Do RIGHT NOW

1. Check if you have a Resend account: https://resend.com
2. If yes, get your API key from https://resend.com/api-keys
3. If no, sign up for free (100 emails/day free tier)
4. Add the API key to Supabase secrets
5. Run the SQL above to retry sending emails

## Alternative: Use Gmail SMTP

If you don't want to use Resend, you can use Gmail SMTP:

1. Enable 2FA on your Gmail account
2. Create an App Password: https://myaccount.google.com/apppasswords
3. Set these in Supabase secrets:
```bash
supabase secrets set SMTP_HOST=smtp.gmail.com
supabase secrets set SMTP_PORT=587
supabase secrets set SMTP_USER=your-email@gmail.com
supabase secrets set SMTP_PASS=your-app-password
```

## Important Note

**The emails show "sent" but they're NOT actually delivered.** Once you fix the email service configuration, the system will automatically retry sending them.
