# Razorpay Payment Amount Fix

## Issue

**Symptom**: When proceeding to payment, Checkout page shows correct amount (e.g., ₹2,250), but Razorpay payment modal shows incorrect amount (e.g., ₹1 or ₹22.50).

**Screenshot Evidence**: 
- Checkout shows: "Total Amount ₹2,250"
- Razorpay modal shows: "Pay ₹1"

---

## Root Cause

The edge function `create-razorpay-order` returns a response object:
```typescript
{ success: true, order: { id, amount, currency, ... } }
```

But the frontend `orderService.js` was returning the entire response:
```javascript
return data  // Returns { success: true, order: {...} }
```

This caused the CheckoutPage to try accessing `razorpayOrder.amount` which was `undefined`, because the amount is actually at `razorpayOrder.order.amount`.

When Razorpay receives `undefined` or incorrect amount, it defaults to a minimal value (₹1).

---

## The Fix

Updated `frontend/src/services/orderService.js`:

**Before:**
```javascript
export async function createRazorpayOrder(amount, receipt = null) {
  try {
    const { data, error } = await supabase.functions.invoke('create-razorpay-order', {
      body: { amount, currency: 'INR', receipt: receipt || `receipt_${Date.now()}` }
    })
    
    if (error) {
      throw new Error(error.message || 'Failed to create Razorpay order')
    }
    
    return data  // ❌ Returns { success, order }
  } catch (error) {
    throw new Error(error.message || 'Failed to create payment order')
  }
}
```

**After:**
```javascript
export async function createRazorpayOrder(amount, receipt = null) {
  try {
    const { data, error } = await supabase.functions.invoke('create-razorpay-order', {
      body: { amount, currency: 'INR', receipt: receipt || `receipt_${Date.now()}` }
    })
    
    if (error) {
      throw new Error(error.message || 'Failed to create Razorpay order')
    }
    
    // Edge function returns { success: true, order: {...} }
    // Extract and return just the order object
    return data.order  // ✅ Returns just the order
  } catch (error) {
    throw new Error(error.message || 'Failed to create payment order')
  }
}
```

---

## How It Works Now

### 1. CheckoutPage calculates total:
```javascript
const shipping = getShippingCost(addr)
const discount = appliedPromo?.discountAmount || 0
const grandTotal = Math.ceil(total + shipping - discount)  // e.g., 2250
```

### 2. Create Razorpay order (sends amount in rupees):
```javascript
const razorpayOrder = await createRazorpayOrder(grandTotal, `order_${Date.now()}`)
// grandTotal = 2250 (₹2,250)
```

### 3. Edge function converts to paise:
```typescript
// In create-razorpay-order/index.ts
body: JSON.stringify({
  amount: Math.round(amount * 100),  // 2250 * 100 = 225000 paise
  currency,
  receipt,
  notes,
})
```

### 4. CheckoutPage receives order object:
```javascript
// razorpayOrder now contains:
{
  id: "order_xxx",
  amount: 225000,  // in paise
  currency: "INR",
  ...
}
```

### 5. Razorpay modal opens with correct amount:
```javascript
const options = {
  key: import.meta.env.VITE_RAZORPAY_KEY_ID,
  amount: razorpayOrder.amount,  // ✅ 225000 paise = ₹2,250
  currency: razorpayOrder.currency,  // ✅ "INR"
  order_id: razorpayOrder.id,
  ...
}
```

---

## Testing

1. Add products to cart (e.g., total ₹2,250)
2. Go to checkout
3. Fill in address
4. Click "Proceed to Payment"
5. **Expected**: Razorpay modal should show "Pay ₹2,250" (not ₹1)
6. Complete payment with any test card
7. Order should be created successfully

---

## Razorpay Test Cards

For testing in test mode:

| Card Number | CVV | Expiry | Outcome |
|-------------|-----|--------|---------|
| 4111 1111 1111 1111 | Any | Any future | Success |
| 4000 0000 0000 0002 | Any | Any future | Failure |
| 5555 5555 5555 4444 | Any | Any future | Success |

---

## Related Files

- `frontend/src/services/orderService.js` - Fixed to return `data.order`
- `supabase/functions/create-razorpay-order/index.ts` - Converts rupees to paise
- `frontend/src/pages/CheckoutPage.jsx` - Uses `razorpayOrder.amount`

---

## Notes

- **Currency conversion is correct**: Edge function multiplies by 100 to convert rupees to paise
- **No breaking changes**: The fix only affects the return value structure
- **Frontend will auto-reload**: Vite HMR will pick up the changes
- **Test thoroughly**: Try different cart totals to ensure amounts are always correct
