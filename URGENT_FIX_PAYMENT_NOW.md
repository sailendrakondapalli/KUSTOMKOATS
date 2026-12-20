# 🚨 URGENT: Fix Your Payment Issue NOW

## What Happened?
✅ Payment completed - money debited from customer  
❌ Website shows error: "Edge Function returned a non-2xx status code"  
❌ Order stuck in "pending" status  

**ROOT CAUSE**: Edge Function `verify-razorpay-payment` is created but NOT DEPLOYED to Supabase.

---

## 🎯 IMMEDIATE ACTION REQUIRED

### Part A: Deploy Edge Function (5 minutes)

**1. Open Command Prompt (Terminal)**

Press `Win + R`, type `cmd`, press Enter

**2. Navigate to Project**
```bash
cd c:\Users\saile\Desktop\huhu\KUSTOMKOATS
```

**3. Login to Supabase**
```bash
supabase login
```
This will open your browser - login with your Supabase account

**4. Link Your Project**

First, get your Project Reference ID:
- Go to https://supabase.com/dashboard
- Select your project
- Settings → General → Reference ID (copy this)

Then run:
```bash
supabase link --project-ref YOUR_PROJECT_REF
```
Replace `YOUR_PROJECT_REF` with the ID you copied

**5. Deploy the Edge Function**
```bash
supabase functions deploy verify-razorpay-payment
```

**6. Set Razorpay Secret**

First, get your Razorpay Key Secret:
- Go to https://dashboard.razorpay.com/
- Settings → API Keys → Key Secret (copy this)

Then run:
```bash
supabase secrets set RAZORPAY_KEY_SECRET=YOUR_SECRET_HERE
```
Replace `YOUR_SECRET_HERE` with your actual Razorpay secret

**7. Verify Deployment**
```bash
supabase secrets list
```
You should see `RAZORPAY_KEY_SECRET` in the output ✅

---

### Part B: Fix Your Stuck Payment (2 minutes)

**STEP 1**: Go to your Supabase Dashboard
- https://supabase.com/dashboard
- Select your project
- Click **SQL Editor** in left sidebar

**STEP 2**: Run this query to CHECK your order:

```sql
-- Find the latest stuck order
SELECT 
  id, 
  payment_status, 
  order_status,
  razorpay_payment_id,
  total_amount,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 3;
```

**STEP 3**: Look at the results. Find the order where:
- `payment_status` = 'pending'
- `created_at` matches when you made the payment
- Copy the `id` (it's a UUID like: f3a6aaac-1234-5678-90ab-cdef12345678)

**STEP 4**: Run this query to FIX the order:

Replace `YOUR_ORDER_ID_HERE` with the UUID you copied from STEP 3

```sql
-- Update order status to paid and confirmed
UPDATE orders
SET 
  payment_status = 'paid',
  order_status = 'confirmed'
WHERE id = 'YOUR_ORDER_ID_HERE';

-- Queue customer confirmation email
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
SELECT 
  o.id,
  'customer_confirmation',
  COALESCE(o.guest_email, u.email),
  'pending'
FROM orders o
LEFT JOIN users u ON o.user_id = u.id
WHERE o.id = 'YOUR_ORDER_ID_HERE';

-- Queue business notification
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
VALUES 
  ('YOUR_ORDER_ID_HERE', 'business_notification', 'kustomkoats@gmail.com', 'pending');

-- Queue admin notification  
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
VALUES 
  ('YOUR_ORDER_ID_HERE', 'admin_notification', 'kustomkoats@gmail.com', 'pending');

-- Verify the fix
SELECT 
  id, 
  payment_status, 
  order_status
FROM orders
WHERE id = 'YOUR_ORDER_ID_HERE';
```

You should see:
- `payment_status` = 'paid' ✅
- `order_status` = 'confirmed' ✅

---

### Part C: Test New Payment (1 minute)

After completing Part A and Part B:

1. Go to your website
2. Add a ₹1 item to cart
3. Proceed to checkout
4. Complete payment
5. Should show "Payment Successful!" ✅ (no more errors!)

---

## ⚠️ IMPORTANT NOTES

### Why This Happened
The payment flow looks like this:
```
React Website → Razorpay (collect payment) → Edge Function (verify) → Database (update order)
                    ✅                             ❌ NOT DEPLOYED        ❌ Stuck
```

After deploying (Part A), the flow will be:
```
React Website → Razorpay (collect payment) → Edge Function (verify) → Database (update order)
                    ✅                             ✅ DEPLOYED            ✅ Works!
```

### About the UUID Format
When you copy the order ID, it should look like:
```
f3a6aaac-1234-5678-90ab-cdef12345678
```

**WRONG**: `F3A6AAAC` (too short, missing dashes)  
**CORRECT**: `f3a6aaac-1234-5678-90ab-cdef12345678` (full UUID with dashes)

---

## 🆘 Troubleshooting

### If Edge Function deployment fails:
```bash
# Check if Supabase CLI is installed
supabase --version

# If not installed:
npm install -g supabase
```

### If you can't find your Project Ref:
1. Go to https://supabase.com/dashboard
2. Click on your project name
3. Settings (gear icon) → General
4. Look for "Reference ID" - it's a string like `abcdefghijklmnop`

### If SQL query fails with "column does not exist":
The email_queue table might have different columns. Run this first:
```sql
SELECT column_name 
FROM information_schema.columns 
WHERE table_name = 'email_queue'
ORDER BY ordinal_position;
```
Then tell me what columns you see.

---

## ✅ Success Checklist

- [ ] Supabase CLI installed
- [ ] Logged into Supabase
- [ ] Project linked
- [ ] Edge Function deployed
- [ ] Razorpay secret set
- [ ] Stuck order updated to 'paid'
- [ ] 3 emails queued for stuck order
- [ ] Test payment completed successfully

---

## Need Help?

If you get stuck at any step, tell me:
1. Which step you're on (Part A, B, or C)
2. The exact error message you see
3. What command you ran

I'll help you fix it immediately! 🚀
