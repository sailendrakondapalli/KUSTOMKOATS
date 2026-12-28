# First-Time User Discount Implementation

## Overview
Implemented a 10% discount coupon (`WELCOME10`) that can **only be used by first-time customers** (users who have never completed an order before).

## Changes Made

### 1. Database Migration
**File:** `ADD_FIRST_TIME_USER_PROMO.sql`

- Added `first_time_user_only` BOOLEAN column to `promo_codes` table
- Created/updated `WELCOME10` promo code with:
  - 10% discount
  - Unlimited uses (but restricted to first-time users only)
  - Valid for 10 years
  - Description: "First purchase discount - 10% off for new customers"

**To apply:** Run this SQL in your Supabase SQL Editor

### 2. Backend Changes
**File:** `backend/routes/promo.js`

- Added `user_id` parameter to `/promo/validate` endpoint
- Added validation logic that checks:
  - If promo has `first_time_user_only = true`
  - User must be logged in
  - User must have ZERO completed orders (`payment_status = 'paid'`)
- Returns error: "This promo code is only valid for first-time customers" if user has previous orders

### 3. Frontend Changes

**File:** `frontend/src/services/apiClient.js`
- Updated `promoAPI.validate()` to accept `user_id` parameter

**File:** `frontend/src/services/promoService.js`
- Updated `validatePromoCode()` to pass `userId` to backend validation

## How It Works

1. **User enters promo code "WELCOME10" at checkout**
2. **Frontend sends validation request** with:
   - Code: "WELCOME10"
   - Cart total
   - User ID
3. **Backend checks**:
   - Is code active and valid?
   - Is it marked as `first_time_user_only`?
   - Does user have any previous paid orders?
4. **If user has previous orders**: ❌ Error shown
5. **If user is first-time buyer**: ✅ 10% discount applied

## User Experience

### First-Time Users
- Can apply `WELCOME10` code
- Get 10% discount on their first purchase
- Code works unlimited times across different first-time users

### Returning Users
- Cannot use `WELCOME10` code
- See error: "This promo code is only valid for first-time customers"
- Must use other promo codes (if available)

## Admin Control

Admins can create more first-time user promos by:
1. Creating a new promo code in Admin → Promo Codes
2. Setting `first_time_user_only = true` in the database
3. The system will automatically restrict it to users with no order history

## Testing

1. **Test as new user:**
   - Create new account
   - Add items to cart
   - Apply `WELCOME10` → Should work ✅

2. **Test as returning user:**
   - Log in with existing account that has completed orders
   - Add items to cart
   - Apply `WELCOME10` → Should show error ❌

3. **Test without login:**
   - Don't log in
   - Try to apply `WELCOME10` → Should ask to log in first

## Database Query to Check
```sql
-- Check if promo code is set up correctly
SELECT code, discount_value, discount_type, first_time_user_only, is_active
FROM promo_codes
WHERE code = 'WELCOME10';

-- Check user's order history
SELECT COUNT(*) as completed_orders
FROM orders
WHERE user_id = '<user-id-here>' AND payment_status = 'paid';
```

## Future Enhancements
- Show "First-time user discount available!" banner to new users
- Auto-apply WELCOME10 for first-time users
- Track conversion rate of first-time user discount
- Send email with WELCOME10 code after account creation
