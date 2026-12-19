# 📧 Who Gets Emails After Payment?

## Overview

When a customer completes payment, **3 emails** are automatically sent:

---

## 1️⃣ **Customer Email** (Order Confirmation)

**Recipient:** The customer who placed the order

**Email Address:** Customer's email from their account  
(The email they used to register/login)

**Email Type:** `order_confirmation`

**Purpose:** Confirms their order was received and payment successful

**Content:** Order details, items purchased, total amount, order number

---

## 2️⃣ **Business Email** (Order Notification)

**Recipient:** Your business email

**Email Address:** `orders@kustomkoats.in`

**Email Type:** `order_notification_business`

**Purpose:** Notifies your business that a new paid order was placed

**Content:** 
- Order ID
- Customer email
- Customer name
- Total amount
- Order details

---

## 3️⃣ **Admin Email(s)** (Order Notification)

**Recipient:** All users with admin role

**Email Address:** Emails of all users in `admin_users` table with `role = 'admin'`

**Email Type:** `order_notification_admin`

**Purpose:** Notifies admins about new paid orders

**Content:**
- Order ID
- Customer details
- Total amount
- Admin can take action

---

## Email Sending Details

### SMTP Configuration

**From Address:** `orders@kustomkoats.in` (via your Hostinger SMTP)

**SMTP Server:** `smtp.hostinger.com:465`

**All emails sent from:** `KUSTOM KOATS <orders@kustomkoats.in>`

### Timing

- Emails are queued **immediately** when payment status changes to 'paid'
- Supabase Edge Function sends them in **< 5 seconds**
- All 3 emails sent in parallel (almost simultaneously)

---

## Example Flow

```
Customer "John Doe" (john@example.com) completes payment for Order #123
                               ↓
        3 emails are queued in email_queue table
                               ↓
            ┌──────────────────┼──────────────────┐
            ↓                  ↓                  ↓
     Email 1 to:          Email 2 to:        Email 3 to:
  john@example.com    orders@kustomkoats.in  admin@example.com
  (Customer)          (Business)              (Admin)
```

---

## Check Who Will Receive Emails

### Check Business Email:

The business email is **hardcoded** as `orders@kustomkoats.in` in the RPC function.

### Check Admin Emails:

Run this query to see which admin users will receive emails:

```sql
SELECT 
  u.email,
  au.role,
  'Will receive admin notification emails' as status
FROM admin_users au
JOIN auth.users u ON au.user_id = u.id
WHERE au.role = 'admin';
```

### Check Recent Emails Sent:

```sql
SELECT 
  email_type,
  recipient_email,
  recipient_name,
  status,
  created_at
FROM email_queue
WHERE metadata->>'order_id' = 'your-order-id-here'
ORDER BY created_at DESC;
```

---

## Modify Email Recipients

### Change Business Email:

You need to modify the RPC function `update_order_payment_status`.

Find this line:
```sql
'orders@kustomkoats.in',
```

Change to your desired business email address.

### Add/Remove Admin Email Recipients:

Add or remove users from the `admin_users` table:

**Add an admin:**
```sql
INSERT INTO admin_users (user_id, role)
VALUES ('user-uuid-here', 'admin');
```

**Remove an admin:**
```sql
DELETE FROM admin_users
WHERE user_id = 'user-uuid-here';
```

---

## Summary Table

| Email # | Recipient Type | Email Address | Email Type | Priority |
|---------|---------------|---------------|------------|----------|
| 1 | Customer | Customer's registered email | `order_confirmation` | High (1) |
| 2 | Business | `orders@kustomkoats.in` | `order_notification_business` | High (1) |
| 3 | Admin(s) | All admin users' emails | `order_notification_admin` | High (1) |

---

## Important Notes

1. **Customer email** comes from their `auth.users` account
2. **Business email** is hardcoded in the RPC function
3. **Admin emails** come from `admin_users` table (users with `role = 'admin'`)
4. All emails have **high priority** (1) so they're sent first
5. All emails sent via your **Hostinger SMTP** (`orders@kustomkoats.in`)
6. Edge Function sends all 3 emails in **< 5 seconds**

---

## Need to Change Recipients?

**For business email:** Modify the RPC function (requires SQL migration)  
**For admin emails:** Add/remove from `admin_users` table (simple SQL query)  
**For customer email:** Automatic - uses customer's account email

---

**Last Updated:** 2024-12-20
