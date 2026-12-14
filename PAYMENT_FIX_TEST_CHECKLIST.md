# Payment Fix - Test Checklist

## ✅ What Was Fixed

**Problem**: Razorpay showing wrong amount (₹1 instead of actual cart total)

**Root Cause**: Edge function response wasn't being parsed correctly - was accessing `razorpayOrder.amount` but should access `razorpayOrder.order.amount`

**Solution**: Updated `orderService.js` to return `data.order` instead of `data`

---

## 🧪 Testing Steps

### Test 1: Simple Checkout
1. ✅ Add 1-2 products to cart
2. ✅ Go to checkout
3. ✅ Add or select address
4. ✅ Click "Proceed to Payment" or "Pay ₹XXX" button
5. ✅ **Verify**: Razorpay modal shows SAME amount as checkout page
6. ✅ **Verify**: Amount matches your cart total (not ₹1)

### Test 2: With Shipping
1. ✅ Add products to cart
2. ✅ Check cart total (e.g., ₹1,500)
3. ✅ Go to checkout
4. ✅ Note if shipping charges are added (e.g., +₹50)
5. ✅ Click "Proceed to Payment"
6. ✅ **Verify**: Razorpay shows total INCLUDING shipping (₹1,550)

### Test 3: With Promo Code
1. ✅ Add products to cart (e.g., ₹2,000)
2. ✅ Go to checkout
3. ✅ Apply promo code (e.g., 10% off = -₹200)
4. ✅ **Verify**: Checkout shows discounted total (₹1,800)
5. ✅ Click "Proceed to Payment"
6. ✅ **Verify**: Razorpay shows DISCOUNTED amount (₹1,800)

### Test 4: With Shipping + Promo
1. ✅ Add products (₹1,500)
2. ✅ Shipping (+₹50)
3. ✅ Apply promo (-₹150)
4. ✅ **Verify**: Checkout shows ₹1,400 (1500 + 50 - 150)
5. ✅ **Verify**: Razorpay shows ₹1,400

### Test 5: Guest Checkout
1. ✅ Logout or use incognito mode
2. ✅ Add products to cart
3. ✅ Go to checkout
4. ✅ Fill guest details (name, email, phone)
5. ✅ Add address
6. ✅ Click "Proceed to Payment"
7. ✅ **Verify**: Razorpay shows correct amount

### Test 6: Logged-in User
1. ✅ Login as user
2. ✅ Add products to cart
3. ✅ Go to checkout
4. ✅ Use saved address
5. ✅ Click "Proceed to Payment"
6. ✅ **Verify**: Razorpay shows correct amount

---

## 🔍 What to Check in Razorpay Modal

When Razorpay opens, verify:
- ✅ **Amount**: Shows correct total (matches checkout page)
- ✅ **Currency**: Shows ₹ symbol (INR)
- ✅ **Business Name**: Shows "Kustom Koats"
- ✅ **Order Description**: Shows something like "Order for X item(s)"

**Example of CORRECT modal:**
```
Pay ₹2,250
Kustom Koats
Order for 3 item(s)
[Payment options...]
```

**Example of INCORRECT modal (before fix):**
```
Pay ₹1  ❌ WRONG!
```

---

## 🧪 Test Payment Options

You can test with Razorpay test mode:

### Test Credit Cards
- **Success**: 4111 1111 1111 1111 (any CVV, any future expiry)
- **Success**: 5555 5555 5555 4444 (Mastercard)
- **Failure**: 4000 0000 0000 0002 (to test failure scenario)

### Test UPI IDs
- **Success**: success@razorpay
- **Failure**: failure@razorpay

### Test Wallets
- Use any test wallet option (they all succeed in test mode)

---

## ✅ Expected Results

After entering payment details and clicking pay:

1. **Payment Success**:
   - ✅ Redirects to order success page
   - ✅ Shows order confirmation
   - ✅ Email sent to customer
   - ✅ Email sent to admin
   - ✅ Order visible in "My Orders"
   - ✅ Payment status: "Paid"

2. **Payment Failure**:
   - ✅ Error message shown
   - ✅ Payment failure logged to database
   - ✅ Email sent to admin and customer
   - ✅ Order status: "Pending"
   - ✅ User can retry payment

---

## 🐛 Troubleshooting

### If amount is still wrong:

1. **Check browser console** for errors
2. **Refresh the page** (Ctrl+Shift+R / Cmd+Shift+R)
3. **Clear cart** and add items again
4. **Restart dev servers**:
   ```bash
   # Terminal 1
   cd frontend
   npm run dev
   
   # Terminal 2
   cd backend
   npm run dev
   ```

### If Razorpay doesn't open:

1. Check if `VITE_RAZORPAY_KEY_ID` is set in `frontend/.env`
2. Check browser console for errors
3. Verify Razorpay script is loaded (check Network tab)

### If payment succeeds but order not created:

1. Check backend logs for errors
2. Check Supabase edge function logs
3. Verify webhook is configured in Razorpay dashboard

---

## 📝 Notes

- Changes are live - Vite HMR has reloaded the app
- Fix only affects new checkout sessions (clear your cart if testing)
- Both logged-in and guest checkout should work
- Test in incognito mode to ensure guest checkout works

---

## ✨ Summary

**Before Fix**: Razorpay showed ₹1 (or other wrong amount)
**After Fix**: Razorpay shows exact cart total including shipping and discounts

**Files Changed**: `frontend/src/services/orderService.js`
**Status**: ✅ Ready to test
