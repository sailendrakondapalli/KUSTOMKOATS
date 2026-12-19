# Email System After Successful Payment

## What Happens After Payment is Confirmed

When a customer completes a successful Razorpay payment, the RPC function `update_order_payment_status` automatically queues **3 emails**:

---

## 1. Customer Order Confirmation Email

### Recipients
- **TO**: Customer's email (from `auth.users` table or `guest_email` from orders table)
- **Email Type**: `order_confirmation`
- **Priority**: High (1)

### Subject Line Format
```
Order Confirmed #[ORDER-ID] — KUSTOM KOATS
```
Example: `Order Confirmed #4413aa60-6d6d-47c8-ad61-b6b54b4445fd — KUSTOM KOATS`

### Email Content Includes
- ✓ Green checkmark icon with "Order Confirmed!" message
- Customer name personalization
- Order number (highlighted in red)
- Payment status (Completed/Pending)
- **Full order summary table**:
  - Product name and SKU
  - Quantity
  - Price per item
  - Subtotal
  - Discount (if any)
  - Shipping charges (if any)
  - **Total amount in red**
- Shipping address (formatted and escaped)
- "What happens next?" section with:
  - Order processing status
  - Shipping confirmation promise
  - Estimated delivery (3-5 business days)
- Track Order button (if tracking URL available)
- Contact support link

### Visual Design
- Professional branded template
- Brand colors: Red (#CA2A31) for accents
- Clean table layout with borders
- Responsive design
- Mobile-friendly

---

## 2. Business Notification Email

### Recipients
- **TO**: `orders@kustomkoats.in` (from env variable `RECEIVER_EMAIL`)
- **Email Type**: `order_notification_business`
- **Priority**: High (1)

### Subject Line Format
```
New Order #[ORDER-ID] — ₹[AMOUNT]
```
Example: `New Order #4413aa60-6d6d-47c8-ad61-b6b54b4445fd — ₹100`

### Email Content Includes
- 🛒 "New Order Received!" banner (green background)
- Order ID
- Customer name and email (clickable mailto link)
- **Total amount (in red, large font)**
- Payment method and status
- **Order items list** with quantities and prices
- Shipping address
- "View Order in Dashboard" button linking to admin panel

### Purpose
This email notifies the business team about new orders so they can:
- Process and prepare orders
- Coordinate with warehouse/fulfillment
- Track revenue
- Monitor order volume

---

## 3. Admin Notification Email

### Recipients
- **TO**: All admin users from `admin_users` table with `role = 'admin'`
- **Email Type**: `order_notification_admin`
- **Priority**: High (1)

### Current Issue ⚠️
The RPC function tries to query `admin_users` table which **does not exist** in your database. This was fixed by using a fixed admin email instead.

### Fixed Recipients
- **TO**: `sailendrakondapalli@gmail.com` (from env variable `ADMIN_EMAIL`)

### Subject Line Format
```
New Order #[ORDER-ID] — ₹[AMOUNT]
```

### Email Content Includes
Similar to business notification but may include additional admin-specific information:
- Order metadata
- Customer ID
- Quick action links
- Admin dashboard link

---

## Email Metadata Stored in `email_queue`

Each queued email includes the following metadata:

```json
{
  "order_id": "uuid-string",
  "user_id": "uuid-string",
  "total_amount": 100,
  "order_number": "order-id-string",
  "customer_email": "customer@example.com",
  "customer_name": "Customer Name"
}
```

For admin emails, additional fields:
```json
{
  "admin_email": "admin@kustomkoats.in"
}
```

---

## Email Queue Fields

Each email in the `email_queue` table has:

| Field | Description | Example |
|-------|-------------|---------|
| `id` | UUID primary key | Auto-generated |
| `recipient_email` | Who receives it | customer@example.com |
| `recipient_name` | Display name | John Doe |
| `email_type` | Type of email | order_confirmation |
| `subject` | Email subject line | Order Confirmed #123 — KUSTOM KOATS |
| `html_content` | Full HTML email body | (HTML template) |
| `status` | Current status | pending/sent/failed |
| `priority` | Send priority | 1 (high) |
| `attempts` | Send attempt count | 0, 1, 2, 3 |
| `last_attempt_at` | Last send try | timestamp |
| `error_message` | If failed, why | SMTP configuration is incomplete |
| `metadata` | JSON data | Order details |
| `order_id` | Related order | UUID reference |
| `created_at` | When queued | timestamp |

---

## Current Email Sending Issue

### Problem
Emails are **queued successfully** ✅ but **failing to send** ❌

### Error Message
```
SMTP configuration is incomplete
```

### Root Cause
Render backend service is missing SMTP environment variables:
- `SMTP_HOST`
- `SMTP_PORT`
- `SMTP_USER`
- `SMTP_PASS`

### Evidence from Render Logs
```
❌ Email failed (attempt 1/3): 1a276abd-f459-4b68-8e37-61cfe5795efa
⏰ Will retry in 10 minutes
❌ Failed: order_confirmation → bugtest@kustomkoats.in: SMTP configuration is incomplete

❌ Email failed (attempt 1/3): 0fa38bba-64ad-4b35-98ed-8fde9297424d
⏰ Will retry in 10 minutes
❌ Failed: order_notification_business → orders@kustomkoats.in: SMTP configuration is incomplete

❌ Email failed (attempt 1/3): bd5759c8-51bc-4e7e-9ff8-7d8ef8d3767b
⏰ Will retry in 10 minutes
❌ Failed: order_notification_admin → sailendrakondapalli@gmail.com: SMTP configuration is incomplete
```

### Solution
Add these 4 environment variables to Render:
```
SMTP_HOST=smtp.hostinger.com
SMTP_PORT=465
SMTP_USER=orders@kustomkoats.in
SMTP_PASS=Orders1010@.com
```

---

## How to Check Emails After Payment

### SQL Query 1: Check Latest Order Emails
```sql
SELECT 
  eq.email_type,
  eq.recipient_email,
  eq.subject,
  eq.status,
  eq.attempts,
  eq.error_message,
  eq.created_at
FROM email_queue eq
WHERE eq.order_id = 'YOUR-ORDER-ID-HERE'
ORDER BY eq.created_at DESC;
```

### SQL Query 2: Check What's Being Sent
```sql
SELECT 
  o.id as order_id,
  o.total_amount,
  o.payment_status,
  o.order_status,
  u.email as customer_email,
  COUNT(eq.id) as emails_queued,
  array_agg(eq.email_type) as email_types,
  array_agg(eq.status) as email_statuses
FROM orders o
LEFT JOIN auth.users u ON o.user_id = u.id
LEFT JOIN email_queue eq ON eq.order_id = o.id
WHERE o.payment_status = 'paid'
GROUP BY o.id, o.total_amount, o.payment_status, o.order_status, u.email
ORDER BY o.created_at DESC
LIMIT 5;
```

### SQL Query 3: Check Email Content Preview
```sql
SELECT 
  email_type,
  recipient_email,
  subject,
  LEFT(html_content, 200) as content_preview,
  status,
  created_at
FROM email_queue
WHERE order_id = 'YOUR-ORDER-ID-HERE'
ORDER BY created_at DESC;
```

---

## Email Retry Logic

The email processor has automatic retry logic:

1. **First Attempt**: Immediate send
2. **If Failed**: Retry in 10 minutes (attempt 2/3)
3. **If Failed**: Retry in 30 minutes (attempt 3/3)
4. **If Failed**: Mark as permanently failed

### Current Status for Test Payment
All 3 emails are on **attempt 1/3** and will retry automatically every 10 minutes until SMTP is configured.

---

## Summary

### ✅ Working Correctly
- Payment processing
- Order status updates (confirmed, paid)
- Email queueing (3 emails per order)
- Email metadata and content generation

### ❌ Not Working
- Actual email delivery (SMTP config missing on Render)

### 🔧 To Fix
1. Go to Render Dashboard
2. Open Backend Service
3. Navigate to Environment tab
4. Add 4 SMTP variables
5. Save (auto-restarts service)
6. Test with a new payment

After fixing SMTP config, all queued emails will be sent on the next retry attempt (within 10 minutes).
