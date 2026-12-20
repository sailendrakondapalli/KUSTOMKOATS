# Deploy Direct Payment Flow (No Render Backend)

This guide will help you set up direct payment verification from React → Razorpay → Supabase → SMTP (bypassing Render backend).

## Architecture Change

**OLD FLOW:**
```
React → Razorpay → Render Backend → Supabase → Email
```

**NEW FLOW:**
```
React → Razorpay → Supabase Edge Function → Supabase RPC → Email
```

## Step 1: Deploy Supabase Edge Function

1. Open your terminal in the project root
2. Login to Supabase CLI:
   ```bash
   supabase login
   ```

3. Link to your project:
   ```bash
   supabase link --project-ref YOUR_PROJECT_REF
   ```
   
   Find your project ref in Supabase Dashboard → Project Settings → General → Reference ID

4. Deploy the Edge Function:
   ```bash
   supabase functions deploy verify-razorpay-payment
   ```

## Step 2: Set Environment Secrets in Supabase

The Edge Function needs your Razorpay secret key. Set it via CLI:

```bash
supabase secrets set RAZORPAY_KEY_SECRET=your_razorpay_key_secret_here
```

**Where to find your Razorpay secret:**
1. Go to https://dashboard.razorpay.com/
2. Navigate to Settings → API Keys
3. Copy your "Key Secret" (starts with something like `rzp_test_` or `rzp_live_`)

## Step 3: Verify RPC Function Exists

The RPC function `update_order_payment_status` should already exist from migration046. To verify:

1. Open Supabase Dashboard → SQL Editor
2. Run this query:
   ```sql
   SELECT proname, prosecdef 
   FROM pg_proc 
   WHERE proname = 'update_order_payment_status';
   ```

3. You should see one row with `prosecdef = true` (SECURITY DEFINER enabled)

If the function doesn't exist, run the migration:
```sql
-- Run the contents of database/migrations/migration046_fix_payment_update_improved.sql
```

## Step 4: Test the Flow

1. **Test Payment on Frontend:**
   - Open your website
   - Add an item to cart
   - Go to checkout
   - Complete a ₹1 test payment

2. **Check Backend Logs:**
   - Open Supabase Dashboard → Edge Functions → verify-razorpay-payment → Logs
   - You should see:
     ```
     ✅ Payment signature verified for order: <uuid>
     ✅ Order updated successfully: <uuid>
     📧 Emails queued automatically via RPC function
     ```

3. **Verify Database:**
   ```sql
   -- Check the order status
   SELECT id, payment_status, order_status, razorpay_payment_id
   FROM orders
   ORDER BY created_at DESC
   LIMIT 1;
   ```
   
   Payment status should be `paid` and order status should be `confirmed`

4. **Check Email Queue:**
   ```sql
   -- Check emails were queued
   SELECT *
   FROM email_queue
   WHERE created_at > NOW() - INTERVAL '5 minutes'
   ORDER BY created_at DESC;
   ```
   
   You should see 3 emails: customer confirmation, business notification, admin notification

## Step 5: Frontend is Already Updated

The frontend code has been updated to call the Supabase Edge Function directly instead of the Render backend. No frontend deployment needed if you're running locally - just refresh.

If deployed on Vercel/Netlify, redeploy the frontend:
```bash
git add .
git commit -m "Switch to direct Supabase payment verification"
git push
```

## Troubleshooting

### Edge Function Not Working

1. Check function logs in Supabase Dashboard
2. Verify RAZORPAY_KEY_SECRET is set:
   ```bash
   supabase secrets list
   ```

### Signature Verification Fails

- Ensure you're using the correct Razorpay Key ID in frontend (.env: `VITE_RAZORPAY_KEY_ID`)
- Ensure the secret key matches the Key ID (test keys with test secret, live keys with live secret)

### RPC Function Fails

- Run the diagnostic query:
  ```sql
  SELECT * FROM orders WHERE id = 'your-order-id';
  ```
- Check if the order exists and is in `pending` status

### Emails Not Sending

- Verify email_queue has entries
- Check if you have email triggers/processors set up
- Review migration047 for Supabase direct email webhook setup

## Render Backend Status

The Render backend (`/api/payment/verify-razorpay`) is now **unused** for new payments. You can:

1. Keep it running for other API endpoints (products, orders, etc.)
2. Or migrate those endpoints to Supabase Edge Functions too
3. The old endpoint won't interfere with the new flow

## Rollback (If Needed)

If something goes wrong, you can rollback by editing `frontend/src/services/orderService.js`:

```javascript
// Change this:
export async function verifyRazorpayPayment({ ... }) {
  const { data, error } = await supabase.functions.invoke('verify-razorpay-payment', {
    body: { ... }
  })
  ...
}

// Back to this:
export async function verifyRazorpayPayment({ ... }) {
  const response = await api.payment.verifyRazorpay({ ... });
  return response.data;
}
```

Then redeploy the frontend.
