# 🚀 Run Edge Functions Locally

## ⚠️ Docker Required for Full Supabase Local

Supabase local development requires Docker Desktop. You have two options:

---

## Option 1: Install Docker and Run Full Local Supabase (Recommended)

### Step 1: Install Docker Desktop
1. Download from: https://www.docker.com/products/docker-desktop/
2. Install and start Docker Desktop
3. Verify installation:
   ```powershell
   docker --version
   ```

### Step 2: Start Supabase Locally
```powershell
cd C:\Users\saile\Desktop\huhu\KUSTOMKOATS
supabase start
```

This will start:
- PostgreSQL database (localhost:54322)
- Studio dashboard (http://localhost:54323)
- API server (http://localhost:54321)
- Edge Functions (http://localhost:54321/functions/v1/)

### Step 3: Serve Edge Functions
```powershell
cd supabase
supabase functions serve
```

Your functions will be available at:
- http://localhost:54321/functions/v1/send-order-email
- http://localhost:54321/functions/v1/razorpay-webhook
- http://localhost:54321/functions/v1/create-razorpay-order
- etc.

---

## Option 2: Run Edge Functions with Deno (Without Docker)

If you don't want to install Docker, you can run edge functions directly with Deno:

### Step 1: Install Deno
```powershell
# Install Deno
irm https://deno.land/install.ps1 | iex
```

### Step 2: Run Individual Edge Functions

#### Run send-order-email function:
```powershell
cd C:\Users\saile\Desktop\huhu\KUSTOMKOATS\supabase\functions\send-order-email

deno run --allow-net --allow-env --allow-read index.ts
```

#### Run razorpay-webhook function:
```powershell
cd C:\Users\saile\Desktop\huhu\KUSTOMKOATS\supabase\functions\razorpay-webhook

deno run --allow-net --allow-env --allow-read index.ts
```

**Note**: You'll need to set environment variables before running.

---

## Option 3: Deploy to Supabase and Test (Easiest!)

Since setting up local development requires Docker, the **easiest way** is to deploy to your Supabase project and test there:

### Step 1: Deploy Edge Functions
```powershell
cd C:\Users\saile\Desktop\huhu\KUSTOMKOATS\supabase

# Deploy all functions
supabase functions deploy razorpay-webhook
supabase functions deploy send-order-email
supabase functions deploy create-razorpay-order
supabase functions deploy verify-razorpay-payment
```

### Step 2: Set Environment Variables

Go to Supabase Dashboard → Edge Functions → (function name) → Settings

Add the environment variables from `supabase/.env`

### Step 3: Test Functions

#### Test send-order-email:
```powershell
curl -X POST https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email `
  -H "Content-Type: application/json" `
  -H "Authorization: Bearer YOUR_ANON_KEY" `
  -d '{
    "email_id": "test-123",
    "recipient_email": "your-email@example.com",
    "recipient_name": "Test User",
    "subject": "Test Email",
    "html_content": "<h1>Test</h1>"
  }'
```

#### Test razorpay-webhook:
You can use Razorpay's webhook test feature in their dashboard.

---

## 📝 My Recommendation

**Deploy to Supabase and test there** (Option 3)

Why?
✅ No local setup needed
✅ Test in real environment
✅ Faster development cycle
✅ Same as production setup

---

## 🔧 If You Want Local Development with Docker

### After Installing Docker:

1. **Start Supabase**:
   ```powershell
   cd C:\Users\saile\Desktop\huhu\KUSTOMKOATS
   supabase start
   ```

2. **Link to your project** (optional):
   ```powershell
   supabase link --project-ref gozoxlueuwnyujvvafdl
   ```

3. **Run database migrations**:
   ```powershell
   supabase db push
   ```

4. **Serve functions**:
   ```powershell
   supabase functions serve
   ```

5. **Test locally**:
   ```powershell
   curl -X POST http://localhost:54321/functions/v1/send-order-email `
     -H "Content-Type: application/json" `
     -d '{"recipient_email":"test@example.com","subject":"Test","html_content":"Test"}'
   ```

---

## 🎯 Quick Start (Without Docker)

If you want to test immediately without Docker:

### Deploy and Test on Supabase:

```powershell
# 1. Deploy functions
cd C:\Users\saile\Desktop\huhu\KUSTOMKOATS\supabase
supabase functions deploy send-order-email
supabase functions deploy razorpay-webhook

# 2. Test send-order-email
curl -X POST https://gozoxlueuwnyujvvafdl.supabase.co/functions/v1/send-order-email `
  -H "Content-Type: application/json" `
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" `
  -d '{
    "email_id": "test-456",
    "recipient_email": "sailendrakondapalli@gmail.com",
    "recipient_name": "Test",
    "subject": "Test from Supabase",
    "html_content": "<h1>It works!</h1>"
  }'
```

**Check your email!** You should receive the test email.

---

## ❓ What Do You Want to Do?

1. **Install Docker** and run full local Supabase? (Most complete)
2. **Deploy to Supabase** and test there? (Easiest, no Docker needed)
3. **Run with Deno** directly? (Advanced, manual setup)

Let me know and I'll help you with the specific approach!

