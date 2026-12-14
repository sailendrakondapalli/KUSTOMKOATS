# Email Notifications System - Implementation Guide

## Overview

This system automatically sends email notifications for all payment and order events to both customers and admins.

## Implemented Email Notifications

### 1. **Payment Success Emails** ✅
**When**: Payment is successfully completed via Razorpay
**Recipients**:
- **Customer**: Payment confirmation email with payment details
- **Customer**: Order confirmation email with order details and items
- **Admin**: New order notification with customer and order information

**Triggered by**: `razorpay-webhook` edge function when payment is captured

### 2. **Payment Failure Emails** ✅
**When**: Payment fails at Razorpay
**Recipients**:
- **Customer**: Payment failure notification with:
  - Error reason
  - What went wrong
  - Suggested actions to retry
  - Support contact information
- **Admin**: Payment failure alert with:
  - Customer details
  - Error code and reason
  - Order details
  - Action recommendations

**Triggered by**: `razorpay-webhook` edge function when payment fails

### 3. **Order Status Update Emails** ✅
**When**: Admin updates order status
**Recipient**: Customer
**Statuses covered**:
- ✓ **Confirmed**: Order confirmed and processing
- ⚙️ **Processing**: Order being prepared
- 📦 **Shipped**: Order dispatched with tracking details
- ✅ **Delivered**: Order successfully delivered
- ❌ **Cancelled**: Order cancelled with reason
- 💰 **Refunded**: Refund processed

**Triggered by**: PATCH `/api/orders/:id/status` endpoint

**Additional data supported**:
- Tracking number
- Courier name
- Tracking URL
- Estimated delivery date
- Cancellation reason
- Refund amount

## Architecture

### Components

1. **Email Service** (`backend/src/services/emailServiceEnhanced.js`)
   - Core email functions
   - Email templates (HTML)
   - Queue-based sending
   - Idempotency keys to prevent duplicate emails

2. **Payment Email Trigger** (`backend/src/services/paymentEmailTrigger.js`)
   - Fetches order/payment details from database
   - Formats data for email templates
   - Triggers appropriate email functions

3. **Payment Notifications API** (`backend/routes/paymentNotifications.js`)
   - Internal endpoint for edge functions
   - Secured with service role key
   - Routes:
     - `POST /api/internal/notifications/payment-success`
     - `POST /api/internal/notifications/payment-failure`

4. **Razorpay Webhook** (`supabase/functions/razorpay-webhook/index.ts`)
   - Receives payment events from Razorpay
   - Updates database
   - Calls backend notification API

5. **Orders Route** (`backend/routes/orders.js`)
   - Admin order status updates
   - Automatically sends status update emails

## Setup Instructions

### 1. Environment Variables

**Backend** (`backend/.env`):
```env
# SMTP Configuration
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=orders@kustomkoats.in
SMTP_PASS=your_secure_password

# Email Recipients
RECEIVER_EMAIL=info@kustomkoats.in
ADMIN_EMAIL=admin@kustomkoats.in

# Backend URL (for edge function callbacks)
BACKEND_URL=http://localhost:3001

# Edge function authentication (use service role key)
EDGE_FUNCTION_SECRET=your_supabase_service_role_key
```

**Supabase Edge Functions** (`supabase/.env`):
```env
# Razorpay
RAZORPAY_KEY_ID=rzp_live_xxx
RAZORPAY_KEY_SECRET=xxx
RAZORPAY_WEBHOOK_SECRET=whsec_xxx

# Backend API URL
BACKEND_URL=http://localhost:3001

# Note: SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are auto-provided by Supabase
```

### 2. Deploy Edge Function

```bash
cd supabase
supabase functions deploy razorpay-webhook
```

### 3. Configure Razorpay Webhook

1. Go to Razorpay Dashboard → Settings → Webhooks
2. Add webhook URL: `https://your-project.supabase.co/functions/v1/razorpay-webhook`
3. Select events:
   - ✓ payment.captured
   - ✓ payment.failed
4. Copy webhook secret to `supabase/.env`

### 4. Start Backend Server

```bash
cd backend
npm install
npm start
```

The server should log:
```
✅ Payment notification routes registered at /api/internal/notifications
```

## Email Flow Diagrams

### Payment Success Flow
```
Razorpay Payment Success
         ↓
Razorpay Webhook POST
         ↓
Edge Function (razorpay-webhook)
         ↓
Update DB (orders table)
         ↓
Call Backend API: POST /api/internal/notifications/payment-success
         ↓
Payment Email Trigger Service
         ↓
Fetch order + customer details from DB
         ↓
Queue 3 Emails:
├─→ Customer: Payment Success Email
├─→ Customer: Order Confirmation Email
└─→ Admin: New Order Notification Email
```

### Payment Failure Flow
```
Razorpay Payment Failure
         ↓
Razorpay Webhook POST
         ↓
Edge Function (razorpay-webhook)
         ↓
Update DB (orders table, payment_failures table)
         ↓
Call Backend API: POST /api/internal/notifications/payment-failure
         ↓
Payment Email Trigger Service
         ↓
Fetch failure + customer details from DB
         ↓
Queue 2 Emails:
├─→ Customer: Payment Failure Email (with retry instructions)
└─→ Admin: Payment Failure Alert Email
```

### Order Status Update Flow
```
Admin Updates Order Status
         ↓
PATCH /api/orders/:id/status
         ↓
Fetch customer details
         ↓
Update order in DB
         ↓
Send Order Status Update Email
         ↓
Email queued with status-specific content
```

## Email Templates

All emails use a branded template with:
- KUSTOM KOATS header (black background)
- Responsive design
- Clear call-to-action buttons
- Footer with contact information
- Consistent styling

### Template Sections

1. **Header**: Black background with KUSTOM KOATS logo
2. **Content**: White background with status badges, tables, and content
3. **Footer**: Red background (CA2A31) with website and contact info
4. **Legal Footer**: Small gray text with email sender info

## Testing

### Test Payment Success Email
```bash
curl -X POST http://localhost:3001/api/internal/notifications/payment-success \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -d '{"orderId":"ORDER_ID","userId":"USER_ID"}'
```

### Test Payment Failure Email
```bash
curl -X POST http://localhost:3001/api/internal/notifications/payment-failure \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -d '{"paymentFailureId":"FAILURE_ID","userId":"USER_ID"}'
```

### Test Order Status Update
```bash
curl -X PATCH http://localhost:3001/api/orders/ORDER_ID/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "status":"shipped",
    "tracking_number":"TRACK123",
    "courier_name":"Delhivery",
    "tracking_url":"https://delhivery.com/track/TRACK123"
  }'
```

## Admin Features

### View Email Queue
```
GET /api/emails/queue
```
See all pending, sent, and failed emails.

### View Email Logs
```
GET /api/emails/logs
```
Search and filter email history.

### View Email Statistics
```
GET /api/emails/stats
```
See counts by status and type.

### View Payment Failures
```
GET /api/payment-failures
```
Admin dashboard to view all payment failures with filters.

### Retry Failed Email
```
POST /api/emails/retry/:id
```
Manually retry a failed email.

## Database Schema

### email_queue Table
- Stores all emails before sending
- Status tracking (pending, processing, sent, failed)
- Priority levels
- Retry mechanism
- Idempotency keys

### payment_failures Table
- Records all failed payments
- Error codes and descriptions
- Customer information
- Review status
- Admin notes

## Security

1. **Edge Function Authentication**: Webhook signature verification from Razorpay
2. **Internal API Authentication**: Service role key required for notification endpoints
3. **Email Queue**: Prevents duplicate emails using idempotency keys
4. **Data Sanitization**: All user input is escaped before email rendering

## Monitoring

### Check Email Queue Status
```bash
curl http://localhost:3001/api/emails/stats \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Check SMTP Connection
```bash
curl http://localhost:3001/api/emails/test-connection \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
```

### Send Test Email
```bash
curl -X POST http://localhost:3001/api/emails/send-test \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_ADMIN_TOKEN" \
  -d '{"recipient_email":"test@example.com"}'
```

## Troubleshooting

### Emails Not Sending

1. **Check SMTP Configuration**
   ```bash
   curl http://localhost:3001/api/emails/test-connection \
     -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
   ```

2. **Check Email Queue**
   ```bash
   curl http://localhost:3001/api/emails/queue?status=failed \
     -H "Authorization: Bearer YOUR_ADMIN_TOKEN"
   ```

3. **Check Backend Logs**
   ```bash
   cd backend
   npm start
   # Look for email-related errors
   ```

4. **Check Edge Function Logs**
   ```bash
   supabase functions logs razorpay-webhook
   ```

### Payment Emails Not Triggering

1. **Verify Webhook URL** in Razorpay Dashboard
2. **Check BACKEND_URL** in `supabase/.env`
3. **Verify Edge Function is deployed**:
   ```bash
   supabase functions list
   ```

### Duplicate Emails

The system uses idempotency keys to prevent duplicates:
- Payment success: `payment_success_{orderId}`
- Payment failure: `payment_failure_admin_{paymentFailureId}`
- Order confirmation: `order_confirmation_{orderId}`

If duplicates occur, check the `email_queue` table for existing entries.

## Production Deployment

### Backend
1. Update `BACKEND_URL` in `supabase/.env` to production URL
2. Update `FRONTEND_URL` in `backend/.env` to production URL
3. Ensure SMTP credentials are for production mailbox
4. Set `NODE_ENV=production` in `backend/.env`

### Edge Functions
```bash
supabase functions deploy razorpay-webhook --project-ref YOUR_PROJECT_REF
```

### Razorpay Webhook
Update webhook URL in Razorpay Dashboard to:
```
https://YOUR_PROJECT_REF.supabase.co/functions/v1/razorpay-webhook
```

## Future Enhancements

Potential additions:
- Shiprocket webhook integration for real-time tracking updates
- WhatsApp notifications
- SMS notifications for critical events
- Email templates customization UI
- Scheduled reminder emails
- Abandoned cart emails

## Support

For issues or questions:
- Check logs: `backend` server logs and `supabase functions logs`
- Review email queue: `/api/emails/queue`
- Test SMTP: `/api/emails/test-connection`
- Contact: admin@kustomkoats.in
