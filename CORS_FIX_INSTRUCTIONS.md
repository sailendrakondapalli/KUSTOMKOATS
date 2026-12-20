# CORS Error Fix - Render Backend

## Problem
CORS errors for `/api/promo` and `/api/addresses` endpoints when accessing from `https://www.kustomkoats.in`

## Why This Happened
The Render backend's CORS configuration should allow `https://www.kustomkoats.in`, but there might be an environment variable issue or the deployment hasn't picked up the latest code.

## Quick Fix: Check Render Environment Variables

1. **Go to Render Dashboard**:
   - Navigate to: https://dashboard.render.com
   - Select your backend service (kustomkoats-backend)

2. **Check Environment Variables**:
   - Go to "Environment" tab
   - Look for `FRONTEND_URL` variable
   - It should be set to: `https://www.kustomkoats.in`

3. **If `FRONTEND_URL` is missing or wrong**:
   ```
   FRONTEND_URL=https://www.kustomkoats.in
   ```
   - Save and wait for automatic redeploy (~2 minutes)

## Alternative: Manually Trigger Redeploy

1. Go to Render Dashboard → Your Service
2. Click "Manual Deploy" → "Deploy latest commit"
3. Wait for deployment to complete (~2 minutes)

## Verify CORS is Working

After redeployment, test these URLs in browser console:

```javascript
// Test promo endpoint
fetch('https://kustomkoats-backend.onrender.com/api/promo')
  .then(r => r.json())
  .then(d => console.log('✅ Promo:', d))
  .catch(e => console.error('❌ Promo:', e))

// Test addresses endpoint
fetch('https://kustomkoats-backend.onrender.com/api/profile/addresses', {
  headers: { 'Authorization': 'Bearer YOUR_TOKEN_HERE' }
})
  .then(r => r.json())
  .then(d => console.log('✅ Addresses:', d))
  .catch(e => console.error('❌ Addresses:', e))
```

## Important Notes

**✅ Payments Are NOT Affected!**
- Payment flow uses Supabase Edge Functions (NOT Render)
- Flow: React → Razorpay → Supabase → Database
- Render backend is NOT involved in payment processing

**✅ Emails Are NOT Affected!**
- Emails use Supabase RPC functions (NOT Render)
- Flow: Edge Function → RPC → Email Queue
- Render backend is NOT involved in email sending

**What IS Affected:**
- ❌ Promo code validation (non-critical - checkout still works)
- ❌ Address fetching from Render (but addresses work via Supabase)
- ✅ All other APIs: products, categories, cart, etc.

## Current CORS Configuration

The backend `server.js` already has:

```javascript
const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:5174',
  'https://www.kustomkoats.in',    // ← YOUR DOMAIN IS HERE
  'https://kustomkoats.in',
  'https://kustomkoats.vercel.app',
  process.env.FRONTEND_URL          // ← AND HERE VIA ENV VAR
].filter(Boolean);
```

So the issue is likely:
1. Render hasn't fully deployed the latest code yet, OR
2. `FRONTEND_URL` env var is not set on Render

## Temporary Workaround

If Render redeploy doesn't help, you can temporarily allow all origins (NOT RECOMMENDED for production long-term):

In `backend/server.js`, change CORS to:

```javascript
app.use(cors({
  origin: '*',  // Allow all origins temporarily
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization']
}));
```

**But only do this if Render env var fix doesn't work!**

## Timeline

- Render typically takes 2-3 minutes to redeploy
- DNS propagation is not an issue (your domain is already working)
- The latest commit was pushed 5 minutes ago, so Render should be deploying now
