# 🧪 How to Check if Emails Are Working

## 📋 Option 1: Quick Check (Recommended)

**Run this in Supabase SQL Editor:**
👉 **`CHECK_IF_EMAILS_WORKING.sql`**

This will show you:
- ✅ If email triggers are installed
- ✅ If emails have been queued
- ✅ Email statistics (pending/sent/failed)
- ✅ Recent orders and their email status

**Takes 10 seconds to run!**

---

## 🧪 Option 2: Send Test Emails

**Run this in Supabase SQL Editor:**
👉 **`SEND_TEST_EMAILS_NOW.sql`**

This will:
1. Queue 3 test emails immediately
2. Send to sailendrakondapalli@gmail.com and orders@kustomkoats.in
3. Backend will send them in 60 seconds

**Then:**
- Wait 60 seconds ⏱️
- Check your email inboxes 📬
- Also check spam/junk folders! 🗑️

**Expected Result:**
- sailendrakondapalli@gmail.com receives **2 emails** (customer + admin)
- orders@kustomkoats.in receives **1 email** (business)

---

## 📊 Interpreting Results

### ✅ Emails Are Working If:

- Status = **"sent"** in email_queue table
- You receive emails in your inbox
- Email triggers exist in database
- Backend shows "Email queue processor started" in logs

### ❌ Emails NOT Working If:

- **Email trigger missing** → Run `RESTORE_EMAILS_FIXED.sql`
- **Status = "pending" for long time** → Backend not running
- **Status = "failed"** → SMTP credentials wrong in backend/.env
- **No emails queued for paid orders** → Trigger not firing

### ⏳ Still Processing If:

- **Status = "pending"** → Wait 60 seconds for backend
- **Status = "processing"** → Emails being sent right now

---

## 🔧 Troubleshooting Steps

### Problem: No emails being queued

**Solution:** Email triggers not installed
```
Run RESTORE_EMAILS_FIXED.sql in Supabase
```

### Problem: Emails stuck as "pending"

**Solution:** Backend email processor not running
```
1. Check backend is running (node server.js)
2. Check logs for "Email queue processor started"
3. Wait 60 seconds
```

### Problem: Emails showing "failed"

**Solution:** SMTP configuration issue
```
1. Check backend/.env has correct SMTP settings
2. Verify credentials with Hostinger
3. Check error_message in email_queue table
```

---

## 🚀 Complete Testing Flow

**Step 1:** Run `CHECK_IF_EMAILS_WORKING.sql`
- Verify triggers are installed
- Check if any emails in queue

**Step 2:** If triggers missing, run `RESTORE_EMAILS_FIXED.sql`
- Installs email triggers
- Enables automatic emails

**Step 3:** Run `SEND_TEST_EMAILS_NOW.sql`
- Queues 3 test emails
- Tests the complete system

**Step 4:** Wait 60 seconds ⏱️

**Step 5:** Check your email inboxes 📬
- sailendrakondapalli@gmail.com
- orders@kustomkoats.in
- Check spam folders!

**Step 6:** Verify status in Supabase:
```sql
SELECT 
  recipient_email,
  email_type,
  status,
  sent_at,
  error_message
FROM email_queue
WHERE metadata->>'test_email' = 'true'
ORDER BY created_at DESC;
```

---

## ✅ Success Checklist

- [ ] Ran `CHECK_IF_EMAILS_WORKING.sql`
- [ ] Email triggers exist ✅
- [ ] Ran `SEND_TEST_EMAILS_NOW.sql`
- [ ] Waited 60 seconds
- [ ] Received 2 emails at sailendrakondapalli@gmail.com
- [ ] Received 1 email at orders@kustomkoats.in
- [ ] Email status changed to "sent" in database
- [ ] Backend logs show "✅ Sent: order_confirmation → ..."

**If all checked ✅ → Your email system is FULLY WORKING!** 🎉

---

## 📝 Files Overview

| File | Purpose |
|------|---------|
| **CHECK_IF_EMAILS_WORKING.sql** | Comprehensive system check |
| **SEND_TEST_EMAILS_NOW.sql** | Send 3 test emails immediately |
| **RESTORE_EMAILS_FIXED.sql** | Install email triggers (if missing) |
| **HOW_TO_TEST_EMAILS.md** | This guide |

---

**Quick Start:** Run `CHECK_IF_EMAILS_WORKING.sql` first to see current status!
