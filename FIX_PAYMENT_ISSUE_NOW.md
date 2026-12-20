# ❌ PAYMENT FAILED - HERE'S WHY AND HOW TO FIX

## Problem
Your payment completed and money was debited, but the website shows:
```
Error: Edge Function returned a non-2xx status code
```

## Why This Happened
The `verify-razorpay-payment` Edge Function is **NOT DEPLOYED** to your Supabase account yet. The code exists locally but hasn't been uploaded.

---

## ✅ SOLUTION (3 Steps)

### STEP 1: Deploy Edge Function (5 minutes)

Open terminal in your project folder:

```bash
cd c:\Users\saile\Desktop\huhu\KUSTOMKOATS

# Login to Supabase (opens browser)
supabase login

# Link to your project (get project ref from Supabase Dashboard → Settings → General)
supabase link --project-ref YOUR_PROJECT_REF_HERE

# Deploy the Edge Function
supabase functions deploy verify-razorpay-payment

# Set the Razorpay secret (get from https://dashboard.razorpay.com/)
supabase secrets set RAZORPAY_KEY_SECRET=YOUR_RAZORPAY_SECRET_HERE
```

### STEP 2: Fix The Stuck Payment

Your current payment is stuck in "pending" status. Run this SQL in **Supabase Dashboard → SQL Editor**:

```sql
-- Find your stuck order
SELECT id, payment_status, razorpay_payment_id FROM orders ORDER BY created_at DESC LIMIT 1;

-- Update it manually (replace <order_id> with the ID from above)
UPDATE orders
SET 
  payment_status = 'paid',
  order_status = 'confirmed',
  updated_at = NOW()
WHERE id = '<order_id>';

-- Manually queue the 3 emails
INSERT INTO email_queue (order_id, email_type, recipient_email, status)
SELECT 
  o.id,
  'customer_confirmation',
  COALESCE(o.guest_email, u.email),
  'pending'
FROM orders o
LEFT JOIN users u ON o.user_id = u.id
WHERE o.id = '<order_id>';

INSERT INTO email_queue (order_id, email_type, recipient_email, status)
VALUES 
  ('<order_id>', 'business_notification', 'kustomkoats@gmail.com', 'pending'),
  ('<order_id>', 'admin_notification', 'kustomkoats@gmail.com', 'pending');
```

### STEP 3: Test New Payment

After deploying the Edge Function:
1. Go to your website
2. Add a ₹1 item to cart
3. Complete checkout
4. Payment should work now! ✅

---

## 🔍 Check If Edge Function Is Deployed

**Option 1: Supabase Dashboard**
- Go to https://supabase.com/dashboard
- Select your project
- Click **Edge Functions** in left sidebar
- Look for `verify-razorpay-payment`
- If NOT there → not deployed yet

**Option 2: Command Line**
```bash
supabase functions list
```
Should show `verify-razorpay-payment` in the list

---

## 📊 Verify Everything Works

After deployment, run this SQL:

```sql
-- Check Edge Function is callable
SELECT * FROM pg_available_extensions WHERE name LIKE '%http%';

-- Check RPC function exists
SELECT routine_name FROM information_schema.routines 
WHERE routine_name = 'update_order_payment_status';

-- Check your fixed order
SELECT id, payment_status, order_status FROM orders 
ORDER BY created_at DESC LIMIT 1;
```

---

## 🆘 Still Not Working?

1. **Check Edge Function logs**:
   - Supabase Dashboard → Edge Functions → verify-razorpay-payment → Logs
   
2. **Check if secret is set**:
   ```bash
   supabase secrets list
   ```
   Should show `RAZORPAY_KEY_SECRET`

3. **Test Edge Function directly**:
   ```bash
   curl -X POST \
     'https://YOUR_PROJECT_REF.supabase.co/functions/v1/verify-razorpay-payment' \
     -H 'Authorization: Bearer YOUR_ANON_KEY' \
     -H 'Content-Type: application/json' \
     -d '{
       "razorpay_order_id": "test",
       "razorpay_payment_id": "test",
       "razorpay_signature": "test",
       "order_id": "test-uuid"
     }'
   ```

---

## ⚡ Why This Happens

Payment flow:
```
Before: React → Razorpay ✅ → Edge Function ❌ (not deployed) → Database
After:  React → Razorpay ✅ → Edge Function ✅ (deployed) → Database ✅
```

The Edge Function code was created locally but never deployed to Supabase servers.

---

## Next Steps

1. Deploy the Edge Function (Step 1 above)
2. Fix the stuck payment (Step 2 above)
3. Test a new payment (Step 3 above)
4. All future payments will work automatically ✅
