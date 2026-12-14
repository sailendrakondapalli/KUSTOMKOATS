# 📧 Kustom Koats Email System - Complete Explanation

## Overview

Your email system is a **queue-based, automated notification system** that sends branded emails for orders, payments, and customer communications.

---

## 🔄 How It Works (Simple Flow)

```
Customer Action → Database Update → Email Queue → SMTP Server → Customer/Admin Inbox
```

---

## 📨 Email Types & Triggers

### 1. **Order Emails** 

#### A. Order Confirmation ✅
**When**: Payment succeeds via Razorpay
**Who gets it**: 
- Customer (order details, items, total, address)
- Admin (new order alert)

**Flow**:
```
Razorpay Payment Success
    ↓
Webhook calls Edge Function
    ↓
Edge Function calls Backend API
    ↓
Backend queues 3 emails:
    1. Customer: Payment Success
    2. Customer: Order Confirmation
    3. Admin: New Order Alert
    ↓
Email Queue Processor sends them
    ↓
Emails delivered via SMTP
```

**Template includes**:
- Order number
- Order items table (product, quantity, price)
- Subtotal, delivery charges, total
- Delivery address
- Payment status badge
- Track Order button

---

#### B. Order Status Updates ✅
**When**: Admin changes order status in Admin Orders page
**Who gets it**: Customer only

**Available Statuses**:
- ✅ **Confirmed** - "Your order is confirmed"
- ⚙️ **Processing** - "We're preparing your order"
- 📦 **Shipped** - "Your order is on the way" (includes tracking)
- ✅ **Delivered** - "Your order was delivered"
- ❌ **Cancelled** - "Your order was cancelled" (includes reason)
- 💰 **Refunded** - "Refund processed"

**Additional Data** (for shipped status):
- Tracking number
- Courier name (e.g., "Delhivery", "Blue Dart")
- Tracking URL
- Estimated delivery date

**Flow**:
```
Admin updates order status
    ↓
PATCH /api/orders/:id/status
    ↓
Fetch customer email from database
    ↓
Queue status update email
    ↓
Email sent with status-specific message
```

---

### 2. **Payment Emails**

#### A. Payment Success ✅
**When**: Razorpay payment is captured
**Who gets it**: Customer

**Template includes**:
- Payment ID
- Order ID
- Amount paid
- Payment method
- Payment date/time
- Success badge (green)
- View Order button

---

#### B. Payment Failure ❌
**When**: Razorpay payment fails
**Who gets it**: 
- Customer (with retry instructions)
- Admin (failure alert)

**Customer Email includes**:
- Error reason (plain language)
- What went wrong
- How to retry
- Support contact info
- Retry Payment button

**Admin Email includes**:
- Customer name and email
- Error code (e.g., "BAD_REQUEST_ERROR")
- Error description
- Amount attempted
- Order details
- Recommended actions

**Common Failure Reasons**:
- Insufficient funds
- Card declined
- Payment timeout
- Authentication failed
- Bank server error

**Flow**:
```
Razorpay Payment Fails
    ↓
Webhook calls Edge Function
    ↓
Edge Function saves to payment_failures table
    ↓
Edge Function calls Backend API
    ↓
Backend queues 2 emails:
    1. Customer: Payment Failed (with retry steps)
    2. Admin: Payment Failure Alert
    ↓
Emails delivered
```

---

### 3. **Other Emails**

#### Contact Form Submissions
- Customer receives auto-reply ("We got your message")
- Admin receives inquiry details

#### Product Enquiries
- Customer receives acknowledgment
- Admin receives enquiry with product details

#### Wholesale Applications
- Admin receives application details
- Customer receives status updates (approved/rejected)

---

## 🏗️ Technical Architecture

### Components

```
┌─────────────────────────────────────────────────────────┐
│                     Frontend                            │
│  (Checkout, Payment, Order Tracking)                    │
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────────┐
│                   Razorpay                              │
│  (Payment Gateway)                                      │
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓ Webhook POST
┌─────────────────────────────────────────────────────────┐
│          Supabase Edge Function                         │
│  (razorpay-webhook)                                     │
│  - Verifies webhook signature                           │
│  - Updates database (orders, payment_failures)          │
│  - Calls backend notification API                       │
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓ POST /api/internal/notifications
┌─────────────────────────────────────────────────────────┐
│              Backend Server (Node.js)                   │
│                                                         │
│  ┌──────────────────────────────────────────────────┐ │
│  │  Payment Email Trigger Service                   │ │
│  │  - Fetches order/payment details from DB         │ │
│  │  - Formats data for email templates              │ │
│  │  - Calls Email Service                           │ │
│  └────────────────┬─────────────────────────────────┘ │
│                   │                                     │
│                   ↓                                     │
│  ┌──────────────────────────────────────────────────┐ │
│  │  Email Service Enhanced                          │ │
│  │  - Creates HTML email from templates             │ │
│  │  - Adds to email queue (database)                │ │
│  │  - Prevents duplicates (idempotency)             │ │
│  └────────────────┬─────────────────────────────────┘ │
│                   │                                     │
│                   ↓                                     │
│  ┌──────────────────────────────────────────────────┐ │
│  │  Email Queue Processor                           │ │
│  │  - Runs every 30 seconds                         │ │
│  │  - Picks pending emails from queue               │ │
│  │  - Sends via SMTP                                │ │
│  │  - Updates status (sent/failed)                  │ │
│  │  - Retries failed emails (max 3 attempts)        │ │
│  └────────────────┬─────────────────────────────────┘ │
└───────────────────┼─────────────────────────────────────┘
                    │
                    ↓ SMTP Connection
┌─────────────────────────────────────────────────────────┐
│           Hostinger SMTP Server                         │
│  (smtp.hostinger.com:465)                               │
│  From: orders@kustomkoats.in                            │
└────────────────┬────────────────────────────────────────┘
                 │
                 ↓
┌─────────────────────────────────────────────────────────┐
│          Customer/Admin Email Inbox                     │
└─────────────────────────────────────────────────────────┘
```

---

## 🗄️ Database Tables

### 1. `email_queue` Table
Stores all emails before sending.

**Columns**:
- `id` - Unique email ID
- `recipient_email` - Who gets it
- `recipient_name` - Recipient's name
- `subject` - Email subject
- `html_body` - Email HTML content
- `plain_text` - Plain text version
- `email_type` - Type (order_confirmation, payment_success, etc.)
- `idempotency_key` - Prevents duplicate emails
- `status` - pending | processing | sent | failed
- `priority` - urgent | high | normal | low
- `retry_count` - Number of retry attempts
- `max_retries` - Maximum retries allowed (default: 3)
- `scheduled_for` - When to send (default: now)
- `sent_at` - When email was sent
- `failed_at` - When email failed
- `error_message` - Error details if failed
- `metadata` - JSON data (order_id, user_id, etc.)
- `created_at` - When queued

**Status Flow**:
```
pending → processing → sent ✅
                    → failed ❌ → pending (retry) → sent ✅
```

---

### 2. `payment_failures` Table
Records all failed payments for admin review.

**Columns**:
- `id` - Unique failure ID
- `order_id` - Associated order
- `user_id` - Customer who attempted payment
- `razorpay_payment_id` - Payment ID from Razorpay
- `razorpay_order_id` - Order ID from Razorpay
- `amount` - Amount attempted
- `currency` - Currency (INR)
- `error_code` - Error code (e.g., "BAD_REQUEST_ERROR")
- `error_description` - Detailed error message
- `error_source` - Where error occurred
- `error_reason` - Reason code
- `payment_method` - Card/UPI/Netbanking
- `customer_email` - Customer's email
- `customer_phone` - Customer's phone
- `failure_stage` - Which stage failed
- `is_reviewed` - Admin reviewed? (true/false)
- `admin_notes` - Admin comments
- `created_at` - When failure occurred

---

## 📧 Email Templates

All emails use a **branded HTML template** with:

### Structure:
```html
┌──────────────────────────────────────┐
│  HEADER (Black #000000)              │
│  - KUSTOM KOATS logo                 │
└──────────────────────────────────────┘
┌──────────────────────────────────────┐
│  CONTENT (White #FFFFFF)             │
│  - Status badges                     │
│  - Order/payment details             │
│  - Product tables                    │
│  - Call-to-action buttons            │
└──────────────────────────────────────┘
┌──────────────────────────────────────┐
│  FOOTER (Red #CA2A31)                │
│  - Website link                      │
│  - Contact information               │
└──────────────────────────────────────┘
┌──────────────────────────────────────┐
│  LEGAL (Gray text)                   │
│  - Unsubscribe link                  │
│  - Sent from: orders@kustomkoats.in  │
└──────────────────────────────────────┘
```

### Features:
- ✅ Fully responsive (mobile-friendly)
- ✅ Branded colors (Black, Red #CA2A31)
- ✅ Status badges (green for success, red for failure)
- ✅ Call-to-action buttons
- ✅ Product tables with images
- ✅ Professional typography

---

## ⚙️ Configuration

### Backend Environment Variables (`backend/.env`)

```env
# SMTP Configuration
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=orders@kustomkoats.in
SMTP_PASS=your_secure_password

# Email Recipients
RECEIVER_EMAIL=info@kustomkoats.in
ADMIN_EMAIL=admin@kustomkoats.in

# Backend URL
BACKEND_URL=http://localhost:3001

# Edge Function Auth
EDGE_FUNCTION_SECRET=your_supabase_service_role_key
```

### Edge Function Environment (`supabase/.env`)

```env
# Razorpay Credentials
RAZORPAY_KEY_ID=rzp_live_xxx
RAZORPAY_KEY_SECRET=xxx
RAZORPAY_WEBHOOK_SECRET=whsec_xxx

# Backend API URL
BACKEND_URL=http://localhost:3001
```

---

## 🔐 Security Features

### 1. Webhook Signature Verification
Razorpay webhooks are verified using HMAC SHA256 signature.

### 2. Idempotency Keys
Prevents duplicate emails:
- `payment_success_{orderId}`
- `order_confirmation_{orderId}`
- `payment_failure_admin_{paymentFailureId}`

### 3. Service Role Authentication
Internal notification endpoints require Supabase service role key.

### 4. HTML Sanitization
All user input is escaped before rendering in emails.

### 5. Rate Limiting
Email queue processor limits concurrent sends to prevent spam.

---

## 🔄 Email Queue Processing

### How It Works:

1. **Queue Worker Runs** every 30 seconds
2. **Picks up to 10 pending emails** (sorted by priority)
3. **Marks as "processing"** to prevent duplicate sends
4. **Attempts to send via SMTP**
5. **On Success**: Mark as "sent", record sent_at
6. **On Failure**: 
   - Increment retry_count
   - If retries < max_retries: Mark as "pending" (retry later)
   - If retries >= max_retries: Mark as "failed"
7. **Repeat** every 30 seconds

### Priority System:
- **urgent** - Sent first
- **high** - Sent second
- **normal** - Standard priority (most emails)
- **low** - Sent last

---

## 🛠️ Admin Tools

### 1. View Email Queue
**Endpoint**: `GET /api/emails/queue`

Filter by:
- Status (pending, sent, failed)
- Email type
- Date range

### 2. View Email Statistics
**Endpoint**: `GET /api/emails/stats`

Shows:
- Total emails sent
- Pending emails
- Failed emails
- Success rate

### 3. Retry Failed Email
**Endpoint**: `POST /api/emails/retry/:id`

Manually retry a failed email.

### 4. View Payment Failures
**Endpoint**: `GET /api/payment-failures`

Admin dashboard to review all failed payments.

### 5. Send Test Email
**Endpoint**: `POST /api/emails/send-test`

```json
{
  "recipient_email": "test@example.com"
}
```

---

## 🧪 Testing

### Test Payment Success
```bash
curl -X POST http://localhost:3001/api/internal/notifications/payment-success \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_SERVICE_ROLE_KEY" \
  -d '{"orderId":"ORDER_ID","userId":"USER_ID"}'
```

### Test Payment Failure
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

---

## 🚨 Troubleshooting

### Emails Not Sending?

1. **Check SMTP Connection**:
   ```bash
   curl http://localhost:3001/api/emails/test-connection
   ```

2. **Check Email Queue**:
   ```bash
   curl http://localhost:3001/api/emails/queue?status=failed
   ```

3. **Check Backend Logs**:
   ```bash
   cd backend
   npm start
   # Look for email errors
   ```

4. **Verify SMTP Credentials**:
   - Login to Hostinger email account
   - Verify credentials in `backend/.env`

### Payment Emails Not Triggering?

1. **Check Razorpay Webhook**:
   - Razorpay Dashboard → Settings → Webhooks
   - Verify URL is correct
   - Check webhook logs

2. **Check Edge Function**:
   ```bash
   supabase functions logs razorpay-webhook
   ```

3. **Check Backend URL**:
   - Verify `BACKEND_URL` in `supabase/.env`

### Duplicate Emails?

Check idempotency keys in `email_queue` table:
```sql
SELECT * FROM email_queue 
WHERE idempotency_key LIKE '%ORDER_ID%'
ORDER BY created_at DESC;
```

---

## 📊 Email Analytics

Track email performance:
- **Delivery Rate**: % of emails successfully sent
- **Failure Rate**: % of emails that failed
- **Average Retry Count**: How many retries needed
- **Email Types**: Distribution by type

---

## 🎯 Key Points

✅ **Automatic** - No manual intervention needed
✅ **Queue-Based** - Reliable, can retry failures
✅ **Branded** - Professional HTML templates
✅ **Secure** - Idempotency prevents duplicates
✅ **Monitored** - Admin can view queue and logs
✅ **Flexible** - Supports all order/payment scenarios

---

## 📞 Support

If emails aren't working:
1. Check backend logs
2. Verify SMTP settings
3. Test SMTP connection
4. Check email queue for failures
5. Contact: admin@kustomkoats.in
