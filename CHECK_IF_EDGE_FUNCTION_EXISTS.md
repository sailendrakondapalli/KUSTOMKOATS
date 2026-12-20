# Check If Edge Function is Already Deployed

## Method 1: Check in Supabase Dashboard (Easiest)

1. Go to https://supabase.com/dashboard
2. Select your project
3. Click **Edge Functions** in the left sidebar
4. Look for a function called **`verify-razorpay-payment`**

**What to look for:**
- ✅ If you see `verify-razorpay-payment` → **IT'S ALREADY DEPLOYED!**
- ❌ If you DON'T see it → You need to deploy it

## Method 2: Check via CLI

Open terminal and run:

```bash
cd c:\Users\saile\Desktop\huhu\KUSTOMKOATS
supabase functions list
```

Look for `verify-razorpay-payment` in the list.

---

## If Edge Function EXISTS (Already Deployed)

Great! Now you just need to:

### Step 1: Verify RAZORPAY_KEY_SECRET is Set
```bash
supabase secrets list
```

Look for `RAZORPAY_KEY_SECRET` in the output.

- ✅ If you see it → **You're all set!**
- ❌ If you DON'T see it → Run:
  ```bash
  supabase secrets set RAZORPAY_KEY_SECRET=your_razorpay_secret
  ```

### Step 2: Test Payment
1. Go to your website
2. Make a ₹1 test payment
3. Check if it succeeds!

### Step 3: Verify Results
Run `VERIFY_PAYMENT_AND_EMAIL_FLOW.sql` in Supabase SQL Editor to check:
- Order status = 'paid'
- Emails were queued

---

## If Edge Function DOES NOT EXIST

You need to deploy it. Run:

```bash
cd c:\Users\saile\Desktop\huhu\KUSTOMKOATS
supabase functions deploy verify-razorpay-payment
supabase secrets set RAZORPAY_KEY_SECRET=your_razorpay_secret
```

---

## Check Edge Function Logs (After Payment Test)

1. Go to Supabase Dashboard → Edge Functions
2. Click on `verify-razorpay-payment`
3. Click **Logs** tab
4. You should see logs from your test payment:
   ```
   ✅ Payment signature verified for order: <uuid>
   ✅ Order updated successfully: <uuid>
   📧 Emails queued automatically via RPC function
   ```

---

## Quick Check Commands

Run these in your terminal:

```bash
# Check if Supabase CLI is linked
supabase link --project-ref YOUR_PROJECT_REF

# List all Edge Functions
supabase functions list

# Check secrets (should see RAZORPAY_KEY_SECRET)
supabase secrets list
```

---

## What You're Looking For

**Edge Functions Dashboard should show:**
```
verify-razorpay-payment    [Deployed]
create-razorpay-order      [Deployed]  (you might have this already)
send-email                 [Deployed]  (optional - for email sending)
```

**Secrets should show:**
```
RAZORPAY_KEY_SECRET    [Set]
```

---

## If You See the Edge Function is Deployed

You can test immediately! The frontend code is already updated to use it. Just:

1. Make a payment on your website
2. Check logs in Supabase Dashboard → Edge Functions → verify-razorpay-payment → Logs
3. Verify order status in database using the SQL scripts I created

**That's it!** The fix is already in place if the Edge Function exists. 🎉
