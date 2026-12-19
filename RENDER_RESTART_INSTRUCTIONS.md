# How to Restart Backend on Render

## Why Restart is Needed
The database RPC function is fixed in Supabase, but the backend server on Render is still using an old connection or hasn't picked up the changes.

## Steps to Restart Backend on Render

### Method 1: Manual Deploy (Recommended)
1. Go to https://dashboard.render.com
2. Find your **backend service** (Node.js service)
3. Click **"Manual Deploy"** button (top right)
4. Select **"Clear build cache & deploy"**
5. Wait 2-3 minutes for deploy to complete
6. Watch logs for "Server started" or similar message

### Method 2: Suspend & Resume
1. Go to https://dashboard.render.com
2. Find your **backend service**
3. Click **Settings** tab
4. Scroll down and click **"Suspend service"**
5. Wait 10 seconds
6. Click **"Resume service"**
7. Wait for service to start (check logs)

### Method 3: Environment Variable Trick
1. Go to backend service on Render
2. Click **Environment** tab
3. Add a dummy variable: `RESTART_TRIGGER=1`
4. Click **"Save Changes"**
5. This will trigger an automatic restart
6. After restart completes, you can delete this variable

## After Restart

### Test Again
1. Go to https://www.kustomkoats.in
2. Add item to cart
3. Complete ₹1 test payment
4. Should now show **"Order confirmed"** (not "Payment verification failed")

### Verify in Database
Run this in Supabase:
```sql
SELECT 
  id,
  order_status,
  payment_status,
  total_amount,
  created_at
FROM orders
ORDER BY created_at DESC
LIMIT 1;
```

**Expected Result:**
- order_status = "confirmed"
- payment_status = "paid"

## If It Still Fails

Check Render logs for the actual error message:
1. Go to backend service
2. Click **Logs** tab
3. Look for errors around the time of payment
4. Copy the error and share with Kiro
