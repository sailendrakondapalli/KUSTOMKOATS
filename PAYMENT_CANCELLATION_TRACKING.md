# Payment Cancellation Tracking

## Overview

When users cancel payment by closing the Razorpay modal, the cancellation is now logged to the database and displayed in the admin payment failures dashboard.

---

## What Was Added

### 1. Frontend - Cancellation Logging

**File**: `frontend/src/pages/CheckoutPage.jsx`

When user closes Razorpay modal (clicks X, presses ESC, or clicks outside):

```javascript
modal: {
  ondismiss: async function() {
    // Log payment cancellation to database
    await supabase.from('payment_failures').insert({
      order_id: dbOrder.id,
      razorpay_order_id: razorpayOrder.id,
      razorpay_payment_id: null,
      user_id: user?.id || null,
      customer_email: user?.email || guestEmail,
      customer_phone: user ? user.user_metadata?.phone : guestPhone,
      customer_name: user ? user.user_metadata?.full_name : guestName,
      error_code: 'USER_CANCELLED',  // Special code for cancellations
      error_description: 'Payment cancelled by user',
      error_source: 'client',
      error_step: 'checkout',
      error_reason: 'user_cancelled',
      payment_method: 'unknown',
      amount: grandTotal,
      currency: 'INR',
      metadata: { 
        cancelled_at: new Date().toISOString(),
        order_items: items.map(i => ({ 
          product_id: i.product_id, 
          name: i.products?.name,
          quantity: i.quantity 
        }))
      },
      failed_at: new Date().toISOString()
    })
  }
}
```

### 2. Admin Dashboard - Special Display for Cancellations

**File**: `frontend/src/pages/admin/AdminPaymentFailuresPage.jsx`

#### Cancellation Badge (Table View)
- **Cancelled payments**: Orange badge with "USER CANCELLED"
- **Failed payments**: Red badge with error code

#### Details Modal
- **Cancelled payments**: Orange-themed panel titled "Cancellation Details"
- **Failed payments**: Red-themed panel titled "Error Details"
- Special messaging: "User closed the payment window before completing the transaction"

---

## How It Works

### User Flow
1. User adds items to cart
2. Goes to checkout
3. Fills address
4. Clicks "Proceed to Payment"
5. Razorpay modal opens
6. **User closes modal** (cancels payment)
7. ✅ Cancellation logged to database
8. ✅ Toast message: "Payment cancelled. You can retry anytime."
9. Order stays in "pending" status (can retry later)

### Admin View
1. Admin opens Payment Failures dashboard
2. Sees cancellation with **orange "USER CANCELLED"** badge
3. Can filter by error code = "USER_CANCELLED"
4. Click "View" to see details:
   - Customer information
   - Cancellation time
   - Order items (what they were trying to buy)
   - Amount
   - Order ID

---

## Database Schema

### payment_failures Table

Cancelled payments have these special values:

| Field | Value |
|-------|-------|
| error_code | `USER_CANCELLED` |
| error_description | `Payment cancelled by user` |
| error_source | `client` |
| error_step | `checkout` |
| error_reason | `user_cancelled` |
| razorpay_payment_id | `null` (no payment was initiated) |
| metadata | JSON with cancellation time and order items |

---

## Why Track Cancellations?

### Business Intelligence
- **Abandonment rate**: How many users start payment but don't complete
- **Peak times**: When do most cancellations happen
- **Product insights**: Which products have highest cart abandonment
- **UX issues**: Identify if something is scaring users away

### Recovery Opportunities
- **Follow-up emails**: "Complete your purchase" reminders
- **Cart recovery**: Send discount codes to encourage completion
- **Customer support**: Reach out to users who repeatedly cancel

### Financial Planning
- **Lost revenue**: Track potential sales that didn't complete
- **Conversion funnel**: See where users drop off in checkout
- **A/B testing**: Test different checkout flows

---

## Admin Dashboard Features

### Statistics Card
Shows total cancellations and percentage of failed payments

### Filters
- Filter by error code: Select "USER_CANCELLED"
- Date range: See cancellations in specific period
- Review status: Track which cancellations have been reviewed

### Table View
| Customer | Error | Method | Amount | Status | Actions |
|----------|-------|--------|--------|--------|---------|
| John Doe | **USER CANCELLED** ⚠️ | unknown | ₹2,250 | Unreviewed | View |
| Jane Smith | GATEWAY_ERROR ❌ | card | ₹1,500 | Reviewed | View |

**Color coding:**
- 🟠 Orange = User cancelled (not an error, user choice)
- 🔴 Red = Payment failed (actual error)

### Details Modal

**For Cancellations:**
```
┌─────────────────────────────────────┐
│ 🟠 Cancellation Details             │
├─────────────────────────────────────┤
│ Status: Payment Cancelled by User   │
│ Description: User closed the        │
│   payment window before completing  │
│   the transaction                   │
├─────────────────────────────────────┤
│ Customer: John Doe                  │
│ Email: john@example.com             │
│ Amount: ₹2,250                      │
│ Cancelled At: 13 Dec 2026, 10:45 AM│
│                                     │
│ Order Items:                        │
│ - Product A (Qty: 2)                │
│ - Product B (Qty: 1)                │
└─────────────────────────────────────┘
```

**For Failures:**
```
┌─────────────────────────────────────┐
│ 🔴 Error Details                    │
├─────────────────────────────────────┤
│ Error Code: BAD_REQUEST_ERROR       │
│ Description: Card declined          │
├─────────────────────────────────────┤
│ Customer: Jane Smith                │
│ Email: jane@example.com             │
│ Amount: ₹1,500                      │
└─────────────────────────────────────┘
```

---

## Differences: Cancellation vs Failure

| Aspect | Cancellation | Failure |
|--------|-------------|---------|
| **Trigger** | User closes modal | Payment processing error |
| **error_code** | USER_CANCELLED | Various (BAD_REQUEST, GATEWAY_ERROR, etc.) |
| **razorpay_payment_id** | null | Usually present |
| **Color** | 🟠 Orange | 🔴 Red |
| **Urgency** | Low (user choice) | Medium-High (investigate issue) |
| **Action** | Follow up with reminder | Fix technical issue/contact customer |

---

## Email Notifications

### When Payment Cancelled
According to `EMAIL_NOTIFICATIONS_GUIDE.md`:
- ❌ **NO email sent** (user intentionally cancelled)
- User can retry at any time

### When Payment Fails
- ✅ **Email sent to customer**: "Payment failed for your order"
- ✅ **Email sent to admin**: "Payment failure alert"

**Why no email for cancellations?**
- User intentionally closed the modal
- Sending email would be annoying
- Order is still "pending" - they can retry anytime
- Can implement follow-up email campaigns separately (outside real-time flow)

---

## Testing

### Test Cancellation
1. Add products to cart
2. Go to checkout
3. Click "Proceed to Payment"
4. Razorpay modal opens
5. **Click X or press ESC** to close modal
6. ✅ Check admin dashboard - should see orange "USER_CANCELLED" entry

### Test Failure
1. Add products to cart
2. Go to checkout
3. Click "Proceed to Payment"
4. Enter test card: **4000 0000 0000 0002** (triggers failure)
5. ✅ Check admin dashboard - should see red error entry with specific error code

---

## Analytics Queries

### Get cancellation rate:
```sql
SELECT 
  COUNT(*) FILTER (WHERE error_code = 'USER_CANCELLED') as cancellations,
  COUNT(*) FILTER (WHERE error_code != 'USER_CANCELLED') as failures,
  ROUND(
    COUNT(*) FILTER (WHERE error_code = 'USER_CANCELLED')::numeric / COUNT(*) * 100, 
    2
  ) as cancellation_percentage
FROM payment_failures
WHERE failed_at >= NOW() - INTERVAL '30 days';
```

### Get top cancelled products:
```sql
SELECT 
  metadata->'order_items' as items,
  COUNT(*) as times_cancelled,
  SUM(amount) as lost_revenue
FROM payment_failures
WHERE error_code = 'USER_CANCELLED'
  AND failed_at >= NOW() - INTERVAL '30 days'
GROUP BY metadata->'order_items'
ORDER BY times_cancelled DESC
LIMIT 10;
```

---

## Future Enhancements

### Automatic Follow-ups
- Send "Complete your purchase" email 24 hours after cancellation
- Offer 5% discount code if user cancels twice
- Track if follow-up emails convert to sales

### Cancellation Reasons Survey
- When user cancels, show quick survey:
  - "Changed my mind"
  - "Unexpected costs"
  - "Payment method not available"
  - "Just browsing"
- Store reason in metadata for analysis

### Smart Retries
- If user cancels, offer "Save for later" option
- Add items to wishlist automatically
- One-click retry from email

---

## Notes

- Cancellations are logged even for guest checkouts
- Order stays in "pending" status (not deleted)
- User can retry payment from orders page
- No email notification for cancellations (user initiated)
- Can be reviewed and marked as handled in admin dashboard

---

## Files Modified

1. **frontend/src/pages/CheckoutPage.jsx**
   - Added cancellation logging in `modal.ondismiss` handler
   
2. **frontend/src/pages/admin/AdminPaymentFailuresPage.jsx**
   - Added orange styling for USER_CANCELLED entries
   - Updated details modal to show cancellation-specific messaging

---

## Status

✅ **Ready to use!**
- Cancellations are now logged to database
- Admin dashboard shows them with special orange styling
- Can filter and review cancellations separately from failures
