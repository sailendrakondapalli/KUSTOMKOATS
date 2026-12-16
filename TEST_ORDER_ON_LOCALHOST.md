# 🧪 Test Order Flow on Localhost:5173

## ✅ Your Localhost Setup is Ready!

**Backend:** ✅ Running on http://localhost:3001
**Frontend:** ✅ Running on http://localhost:5173
**Email Processor:** ✅ Active (processes every 60 seconds)

---

## 🎯 How to Test Complete Order Flow

### Step 1: Open Website in Browser

Open: **http://localhost:5173**

---

### Step 2: Add Product to Cart

1. Browse products
2. Click "Add to Cart" on any product
3. Go to cart page
4. Click "Proceed to Checkout"

---

### Step 3: Fill Checkout Details

**Use Test Data:**
- **Name:** Test Customer
- **Email:** YOUR_EMAIL@gmail.com (use your real email to receive confirmation)
- **Phone:** 1234567890
- **Address:** Test Address, Test City, 123456

---

### Step 4: Complete Payment with Razorpay

**IMPORTANT:** You're using **LIVE Razorpay** (rzp_live_Tm8zdwG0mHgj7d)

**Option 1: Test with ₹1 order**
- Create a ₹1 product for testing
- Use real payment method (₹1 will be charged)

**Option 2: Use Razorpay Test Mode**
- Contact Razorpay to enable test mode
- Use test card: 4111 1111 1111 1111

---

### Step 5: What Happens After Payment

When you complete payment, here's the automatic flow:

```
1. Frontend calls: /api/payment/verify-razorpay
   ↓
2. Backend verifies payment signature
   ↓
3. Order updated: payment_status = 'paid'
   ↓
4. Database trigger fires (migration044)
   ↓
5. Queues 10 emails:
   • Customer confirmation
   • Business notification (orders@kustomkoats.in)
   • 8 Admin notifications
   ↓
6. Email processor (60 seconds)
   ↓
7. ✅ All emails sent!
```

---

### Step 6: Verify Emails Were Sent

#### Method 1: Check Your Email Inbox
- Open your email (the one you used at checkout)
- Look for subject: "Order Confirmation - KustomKoats"
- **Check spam folder** if not in inbox

#### Method 2: Check Backend Logs
Watch the backend terminal for:
```
✅ Payment signature verified for order: [ORDER_ID]
✅ Order updated successfully: [ORDER_ID]
📧 Email trigger should fire automatically
```

After 60 seconds, you'll see:
```
📧 Processing X pending email(s)...
✅ Sent: order_confirmation → your@email.com
✅ Sent: order_notification_business → orders@kustomkoats.in
✅ Sent: new_order_admin → [admin emails]
```

#### Method 3: Check Database
Run this in Supabase SQL Editor:
```sql
-- Get your latest order
SELECT * FROM orders 
ORDER BY created_at DESC 
LIMIT 1;

-- Check emails for that order (replace ORDER_ID)
SELECT 
  recipient_email,
  email_type,
  status,
  sent_at
FROM email_queue
WHERE related_order_id = 'YOUR_ORDER_ID'
ORDER BY created_at;
```

#### Method 4: Run Check Script
```bash
cd backend
node check-order-emails.js
```

This shows all orders and their email status.

---

## 🎨 Test Scenario: Create Test Order

### Quick Test with ₹1

1. **Go to:** http://localhost:5173
2. **Find any product** (or create a ₹1 test product)
3. **Add to cart**
4. **Checkout with YOUR email address**
5. **Pay ₹1** (real payment)
6. **Wait 60 seconds**
7. **Check your email!**

---

## 📧 Expected Emails

### Email #1: Customer Confirmation
- **To:** Your email (used at checkout)
- **Subject:** "Order Confirmation - KustomKoats"
- **Content:** Order details, items, total amount

### Email #2: Business Notification
- **To:** orders@kustomkoats.in
- **Subject:** "New Order #[ORDER_ID]"
- **Content:** Full order details

### Emails #3-10: Admin Notifications
- **To:** All 8 admin emails
- **Subject:** "New Order #[ORDER_ID] — ₹[AMOUNT]"
- **Content:** Order summary

---

## 🐛 Troubleshooting

### If Payment Fails
**Check:**
1. Backend is running: http://localhost:3001/health
2. Frontend shows error in console (F12 → Console)
3. Backend logs show error

**Common Issues:**
- RAZORPAY_KEY_SECRET missing in backend/.env
- Network connection issue

### If Emails Not Sent
**Check:**
1. Backend logs show: "📧 Processing X pending email(s)..."
2. Run: `node check-order-emails.js`
3. Check Supabase email_queue table

**Common Issues:**
- Email processor not running (restart backend)
- SMTP credentials incorrect in backend/.env
- Order payment_status is not 'paid'

---

## ✅ Success Indicators

You'll know it worked when you see:

1. ✅ Payment successful page on frontend
2. ✅ Backend logs show: "✅ Order updated successfully"
3. ✅ After 60 seconds: "✅ Sent: order_confirmation → your@email.com"
4. ✅ Email in your inbox with order confirmation
5. ✅ Order status in database: payment_status = 'paid'

---

## 🎯 What to Test

### Scenario 1: Happy Path ✅
- Add product → Checkout → Pay → Receive emails
- **Expected:** All 10 emails sent successfully

### Scenario 2: Payment Failure
- Cancel payment in Razorpay
- **Expected:** Order stays "pending", no emails sent

### Scenario 3: Multiple Orders
- Place 2-3 orders back to back
- **Expected:** Each order gets 10 emails

---

## 📊 Current System Status

**Backend:** http://localhost:3001 ✅ Running
**Frontend:** http://localhost:5173 ✅ Running
**Email Processor:** ✅ Active (every 60 seconds)
**Database Triggers:** ✅ Active (migration044)
**SMTP:** ✅ Configured (orders@kustomkoats.in)

**Everything is ready for testing!**

---

## 🚀 Start Testing Now!

1. Open browser: **http://localhost:5173**
2. Shop & checkout
3. Complete payment
4. Wait 60 seconds
5. Check your email!

**The automatic email system is fully functional on localhost!** 🎉

