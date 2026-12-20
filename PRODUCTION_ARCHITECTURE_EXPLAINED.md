# Production Architecture: Payments & Emails

## **SHORT ANSWER: NO, production does NOT use Render for payments and emails! ✅**

---

## Payment Flow (Production)

### Your Current Setup:
```
Customer Browser (React)
    ↓
Razorpay (Payment Gateway)
    ↓
Supabase Edge Function (verify-razorpay-payment)
    ↓
Supabase Database (orders table)
```

**NO RENDER BACKEND INVOLVED IN PAYMENTS!**

### How It Works:

1. **Create Payment Order**:
   ```javascript
   // frontend/src/services/orderService.js
   await supabase.functions.invoke('create-razorpay-order')
   ```
   - Goes directly to **Supabase Edge Function**
   - NOT to Render backend

2. **Verify Payment**:
   ```javascript
   // frontend/src/services/orderService.js
   await supabase.functions.invoke('verify-razorpay-payment')
   ```
   - Goes directly to **Supabase Edge Function**
   - NOT to Render backend

---

## Email Flow (Production)

### Your Current Setup:
```
Supabase Edge Function (verify-razorpay-payment)
    ↓
Supabase RPC Function (update_order_payment_status)
    ↓
Supabase Database (email_queue table with 3 emails)
```

**NO RENDER BACKEND INVOLVED IN EMAILS!**

### How It Works:

1. **After Payment Verification**:
   - Edge Function calls RPC function `update_order_payment_status`
   - RPC function updates order status to "paid"
   - RPC function inserts 3 emails into `email_queue`:
     - Customer order confirmation
     - Business notification
     - Admin notification

2. **Email Sending**:
   - Emails sit in queue waiting for processor
   - You need to set up an email processor (cron job or Edge Function)

---

## What VITE_API_URL is Actually Used For

Your `.env.production` has:
```
VITE_API_URL=https://kustomkoats-backend.onrender.com/api
```

**This is ONLY used for:**
- Product listings (GET /products)
- Category operations (GET /categories)
- Admin user management
- FTP file uploads
- Search functionality
- Other non-payment, non-email operations

**NOT used for:**
- ❌ Payment creation
- ❌ Payment verification
- ❌ Email sending

---

## Production Environment Files

### frontend/.env.production
```env
VITE_SUPABASE_URL=https://gozoxlueuwnyujvvafdl.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
VITE_API_URL=https://kustomkoats-backend.onrender.com/api  ← Only for products/admin/etc
VITE_RAZORPAY_KEY_ID=rzp_live_Tm8zdwG0mHgj7d
```

### How Code Uses These:

```javascript
// PAYMENTS - Uses Supabase directly (NOT Render)
import { supabase } from '../lib/supabase'  
await supabase.functions.invoke('verify-razorpay-payment')

// PRODUCTS - Uses Render backend
import api from './apiClient'  
await api.products.getAll()  // → hits VITE_API_URL (Render)
```

---

## Verification: Where Does Each Request Go?

| Operation | Goes To | URL |
|-----------|---------|-----|
| Create Razorpay Order | **Supabase Edge Function** | `https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/create-razorpay-order` |
| Verify Payment | **Supabase Edge Function** | `https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/verify-razorpay-payment` |
| Queue Emails | **Supabase RPC** | Called from Edge Function → Database |
| List Products | **Render Backend** | `https://kustomkoats-backend.onrender.com/api/products` |
| Upload Images | **Render Backend** | `https://kustomkoats-backend.onrender.com/api/ftp/upload` |

---

## Why This Architecture?

### Benefits:
1. **Payment Security**: Razorpay secrets stored in Supabase (not in Render)
2. **Performance**: Edge Functions are faster than Render for critical operations
3. **Reliability**: Payments don't depend on Render backend availability
4. **Separation of Concerns**: 
   - Supabase = Payments, Auth, Real-time data
   - Render = Admin operations, File uploads, Search

### The Flow You Verified on Localhost:
```
✅ React (localhost:5173)
   ↓
✅ Razorpay (Payment)
   ↓
✅ Supabase Edge Function (verify-razorpay-payment) ← DEPLOYED
   ↓
✅ Supabase Database (order status = paid)
   ↓
✅ Email Queue (3 emails inserted)
```

**This exact same flow runs in production!**

---

## Summary

**Production Architecture:**

1. **Payments**: React → Razorpay → **Supabase Edge Functions** → Database ✅
2. **Emails**: Edge Function → **Supabase RPC** → Email Queue → Processor ✅
3. **Products/Admin**: React → **Render Backend** → Supabase Database ✅

**Render backend is NOT involved in payments or emails.**

The `VITE_API_URL` pointing to Render is fine — it's only for non-critical operations like product browsing and admin features.

---

## Next Steps for Shiprocket Issue

The Shiprocket problem you're seeing is because addresses stored in the database don't have the structured fields (address1, city, state, pincode, phone) that Shiprocket requires.

**Solution**: Run the SQL fix I created:
1. `FIX_ADDRESSES_FOR_SHIPROCKET.sql` - Adds `address_data` JSONB column
2. Backend updates to `backend/routes/profile.js` - Already done ✅

After running the SQL, test a new order with a fresh address.
