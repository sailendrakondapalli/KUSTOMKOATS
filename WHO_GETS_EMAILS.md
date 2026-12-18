# 📧 Who Will Receive Emails?

## ✅ For Every Successful Payment:

### 1. 👤 THE CUSTOMER
- **Email:** The email used during checkout
  - Guest checkout → `guest_email` from order
  - Logged-in user → email from `auth.users` table
- **Subject:** "Order Confirmed #12345 — KUSTOM KOATS"
- **Content:** Order confirmation with order number and total

---

### 2. 🏢 BUSINESS EMAIL
- **Email:** `orders@kustomkoats.in`
- **Subject:** "New Order #12345 — ₹999"
- **Content:** New order notification with customer details

---

### 3. 👨‍💼 ADMIN EMAIL
- **Email:** `sailendrakondapalli@gmail.com`
- **Subject:** "New Order #12345 — ₹999"  
- **Content:** Admin notification with order details

---

## 📊 Total Emails Per Order

**1 successful payment = 3 emails:**
1. ✅ Customer
2. ✅ orders@kustomkoats.in
3. ✅ sailendrakondapalli@gmail.com

---

## 🚀 Next Step

**Run this file in Supabase SQL Editor:**
👉 **`RESTORE_EMAILS_FIXED.sql`**

This will activate automatic emails for all future orders!

---

## 📝 Note

Your database doesn't have an `admin_users` table, so the system will send to the admin email from your `.env` file (sailendrakondapalli@gmail.com).

If you want to add more admin emails in the future, just edit the trigger function to include additional email addresses.
