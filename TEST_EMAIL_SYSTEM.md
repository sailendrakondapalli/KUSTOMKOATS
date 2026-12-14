# Quick Test Guide - Email Notification System

## Prerequisites
- Backend server running on port 3001
- Supabase edge functions deployed
- SMTP credentials configured in backend/.env

## Quick Test Commands

### 1. Test SMTP Connection First
```bash
curl http://localhost:3001/api/emails/test-connection \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "message": "SMTP connection verified successfully",
  "details": {
    "host": "smtp.hostinger.com",
    "port": "465",
    "user": "your@kustomkoats.in"
  }
}
```

### 2. Send Test Email to Verify SMTP Works
```bash
curl -X POST http://localhost:3001/api/emails/send-test \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN" \
  -d '{
    "recipient_email": "your-test-email@gmail.com"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Test email queued successfully to your-test-email@gmail.com",
  "queueId": "uuid-here"
}
```

Check your inbox for the test email!

### 3. Test Payment Success Email (Using Real Order ID)

First, find a real order ID from your database:
```bash
curl http://localhost:3001/api/orders \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

Then trigger payment success email:
```bash
curl -X POST http://localhost:3001/api/internal/notifications/payment-success \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SUPABASE_SERVICE_ROLE_KEY" \
  -d '{
    "orderId": "PASTE_REAL_ORDER_UUID_HERE",
    "userId": "PASTE_REAL_USER_UUID_HERE"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Payment success emails sent"
}
```

**What should happen:**
- Customer receives 2 emails:
  1. Payment success confirmation
  2. Order confirmation with items
- Admin receives 1 email:
  1. New order notification

### 4. Test Payment Failure Email (Using Real Failure Record)

First, check if you have any payment failures:
```bash
curl http://localhost:3001/api/payment-failures \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

Then trigger payment failure email:
```bash
curl -X POST http://localhost:3001/api/internal/notifications/payment-failure \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SUPABASE_SERVICE_ROLE_KEY" \
  -d '{
    "paymentFailureId": "PASTE_PAYMENT_FAILURE_UUID_HERE",
    "orderId": "OPTIONAL_ORDER_UUID",
    "userId": "OPTIONAL_USER_UUID"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "message": "Payment failure emails sent"
}
```

**What should happen:**
- Customer receives 1 email: Payment failure with retry instructions
- Admin receives 1 email: Payment failure alert with details

### 5. Test Order Status Update Email

Update an order status:
```bash
curl -X PATCH http://localhost:3001/api/orders/ORDER_UUID_HERE/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN" \
  -d '{
    "status": "shipped",
    "tracking_number": "TRACK12345",
    "courier_name": "Delhivery",
    "tracking_url": "https://www.delhivery.com/track/TRACK12345"
  }'
```

**Expected Response:**
```json
{
  "success": true,
  "data": { ... order details ... },
  "message": "Order status updated successfully"
}
```

**What should happen:**
- Customer receives 1 email: Order shipped notification with tracking details

**Other status values to test:**
- `"status": "processing"` - Order being prepared
- `"status": "delivered"` - Order delivered
- `"status": "cancelled"` with `"cancellation_reason": "Out of stock"`

### 6. Monitor Email Queue

Check pending emails:
```bash
curl "http://localhost:3001/api/emails/queue?status=pending" \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

Check sent emails:
```bash
curl "http://localhost:3001/api/emails/queue?status=sent" \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

Check failed emails:
```bash
curl "http://localhost:3001/api/emails/queue?status=failed" \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

### 7. View Email Statistics

```bash
curl http://localhost:3001/api/emails/stats \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

**Expected Response:**
```json
{
  "success": true,
  "data": {
    "total": 150,
    "pending": 5,
    "sent": 140,
    "failed": 5,
    "byType": {
      "payment_success": 50,
      "order_confirmation": 50,
      "payment_failure_user": 10,
      "payment_failure_admin": 10,
      "order_status": 30
    }
  }
}
```

### 8. View Payment Failures Dashboard

```bash
curl http://localhost:3001/api/payment-failures \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

## End-to-End Test: Simulate Real Payment

### Test Payment Success Flow

1. **Create a test order** via your frontend or API
2. **Simulate payment capture** by calling the webhook manually:
   
```bash
# This would normally come from Razorpay, but you can simulate it:
curl -X POST http://localhost:3001/api/orders/ORDER_ID/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN" \
  -d '{"status": "confirmed"}'
```

3. **Check emails were sent**:
```bash
curl "http://localhost:3001/api/emails/logs?limit=10" \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

### Test Payment Failure Flow

1. **Manually create a payment failure record** in the database
2. **Trigger the email**:
```bash
curl -X POST http://localhost:3001/api/internal/notifications/payment-failure \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SUPABASE_SERVICE_ROLE_KEY" \
  -d '{"paymentFailureId": "FAILURE_ID"}'
```

3. **Verify emails**:
   - Check customer inbox
   - Check admin inbox
   - Check email queue

## Troubleshooting

### No Emails Being Sent

1. **Check SMTP connection**:
```bash
curl http://localhost:3001/api/emails/test-connection \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

2. **Check email queue for failures**:
```bash
curl "http://localhost:3001/api/emails/queue?status=failed&limit=20" \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

3. **Check backend logs** for errors:
```bash
cd backend
npm start
# Watch for "Error sending email" or "SMTP connection failed"
```

### Emails Stuck in Pending

1. **Check if email processor is running**:
```bash
curl http://localhost:3001/api/emails/processor-status \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

2. **Manually trigger processor**:
```bash
curl -X POST http://localhost:3001/api/emails/process-queue \
  -H "Authorization: Bearer YOUR_ADMIN_JWT_TOKEN"
```

### Webhook Not Calling Backend

1. **Check edge function logs**:
```bash
supabase functions logs razorpay-webhook
```

2. **Verify BACKEND_URL** in `supabase/.env`

3. **Test webhook directly**:
```bash
# This simulates a Razorpay webhook call
curl -X POST https://YOUR_PROJECT.supabase.co/functions/v1/razorpay-webhook \
  -H "Content-Type: application/json" \
  -H "x-razorpay-signature: test_signature" \
  -d '{
    "event": "payment.captured",
    "payload": {
      "payment": {
        "entity": {
          "id": "pay_test123",
          "order_id": "order_test123",
          "amount": 50000,
          "status": "captured"
        }
      }
    }
  }'
```

## Expected Email Content

### Payment Success Email (Customer)
- ✅ Subject: "Payment Successful — Order #ORDER_ID — KUSTOM KOATS"
- ✅ Contains: Amount paid, Payment ID, Order ID, Date/Time
- ✅ Links: View Order, Continue Shopping

### Order Confirmation Email (Customer)
- ✅ Subject: "Order Confirmed #ORDER_ID — KUSTOM KOATS"
- ✅ Contains: Order items, Quantities, Prices, Total, Shipping address
- ✅ Links: Track Order, Continue Shopping

### New Order Notification (Admin)
- ✅ Subject: "🛍️ New Order #ORDER_ID — ₹AMOUNT"
- ✅ Contains: Customer name, email, phone, Order items, Payment method
- ✅ Links: View Order Details

### Payment Failure Email (Customer)
- ✅ Subject: "Payment Failed for Order #ORDER_ID — KUSTOM KOATS"
- ✅ Contains: Error reason, Troubleshooting steps, Retry instructions
- ✅ Links: Retry Payment, Contact Support

### Payment Failure Alert (Admin)
- ✅ Subject: "🚨 Payment Failed — Order #ORDER_ID — ₹AMOUNT"
- ✅ Contains: Customer details, Error code, Error reason, Order items, Recommended actions
- ✅ Links: View Details, Contact Customer

### Order Shipped Email (Customer)
- ✅ Subject: "Order Shipped — Order #ORDER_ID"
- ✅ Contains: Tracking number, Courier name, Estimated delivery
- ✅ Links: Track Package, View Order

## Production Testing Checklist

Before deploying to production:

- [ ] Test SMTP connection works
- [ ] Send test email and verify receipt
- [ ] Test payment success emails with real order
- [ ] Test payment failure emails with real failure
- [ ] Test all order status updates (shipped, delivered, cancelled)
- [ ] Verify customer emails arrive in inbox (not spam)
- [ ] Verify admin emails arrive at ADMIN_EMAIL
- [ ] Check email templates render correctly on mobile
- [ ] Test with Gmail, Yahoo, Outlook addresses
- [ ] Monitor email queue for 24 hours after deployment
- [ ] Verify no duplicate emails are sent
- [ ] Test retry mechanism for failed emails
- [ ] Confirm payment failures trigger both user and admin emails

## Success Metrics

After deployment, monitor:

1. **Email Delivery Rate**: Should be >95%
   ```bash
   curl http://localhost:3001/api/emails/stats
   ```

2. **Failed Emails**: Should be <5%
   ```bash
   curl "http://localhost:3001/api/emails/queue?status=failed"
   ```

3. **Payment Failure Notifications**: Both customer and admin should receive
   ```bash
   curl "http://localhost:3001/api/emails/logs?email_type=payment_failure_user"
   curl "http://localhost:3001/api/emails/logs?email_type=payment_failure_admin"
   ```

4. **Order Status Emails**: Check sent after each status change
   ```bash
   curl "http://localhost:3001/api/emails/logs?email_type=order_status"
   ```

---

**Happy Testing! 🎉**

If you encounter any issues, check:
1. Backend server logs
2. Email queue status
3. SMTP connection test
4. Edge function logs (for payment webhooks)
