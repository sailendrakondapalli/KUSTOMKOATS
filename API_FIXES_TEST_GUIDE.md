# API Fixes - Testing Guide

## What Was Fixed

✅ **Promo Code Validation** - Fixed `/promo/validate?code=undefined` error
✅ **Address Save** - Fixed validation errors when saving addresses

---

## How to Test

### 1. Test Promo Code Validation

**Steps:**
1. Open your website in browser
2. Add some products to cart
3. Go to Checkout page
4. Try entering a promo code in the promo code field
5. Click "Apply"

**Expected Result:**
- ✅ No more "endpoint does not exist" error
- ✅ If code is valid: Shows discount applied message
- ✅ If code is invalid: Shows clear error message
- ✅ Discount amount is calculated and displayed

**Previously:**
- ❌ Error: "The requested endpoint does not exist"
- ❌ Console error: `API Error [/promo/validate?code=undefined]`

---

### 2. Test Address Save

**Steps:**
1. Open your website in browser
2. Go to Checkout page
3. Click "Add New Address" button
4. Fill in all address fields:
   - Full Name
   - Phone (10 digits)
   - Address Line 1
   - Address Line 2 (optional)
   - City
   - State (select from dropdown)
   - PIN Code (6 digits)
5. Optionally check "Save as default address"
6. Click "Save & Use"

**Expected Result:**
- ✅ Address saves successfully
- ✅ Shows "Address saved" success message
- ✅ Address appears in the address list
- ✅ If "default" was checked, other addresses are unmarked as default
- ✅ No validation errors in console

**Previously:**
- ❌ Error: "Validation failed"
- ❌ Console error: `API Error [/profile/addresses]: Error: Validation failed`

---

## Technical Changes

### Frontend Changes
1. **apiClient.js**
   - Changed promo validate from GET to POST
   - Now sends `{ code, cart_total }` in body

2. **promoService.js**
   - Fixed `fetchActiveCodes()` and `fetchAllCodes()` to use correct endpoint
   - Updated `validatePromoCode()` to pass cart total

### Backend Changes
3. **routes/profile.js**
   - POST `/addresses` now accepts structured address fields
   - PUT `/addresses/:id` now accepts structured address fields
   - Automatically formats fields into single address string
   - Handles default address logic

---

## Address Format

When you save an address with structured fields, the backend formats it as:

```
[Home] John Doe, Ph: 9876543210, 123 Main Street, Apartment 4B, Mumbai, Maharashtra - 400001
```

This is stored in the database `addresses.address` field as a TEXT string.

---

## Troubleshooting

### If promo code still doesn't work:
1. Check browser console for errors
2. Check if backend is running (`http://localhost:3001`)
3. Verify you're logged in (promo validation may require auth)
4. Check if promo code exists in database and is active

### If address save still fails:
1. Check all required fields are filled:
   - Full Name ✓
   - Phone (10 digits) ✓
   - Address Line 1 ✓
   - City ✓
   - State ✓
   - PIN Code (6 digits) ✓
2. Check browser console for specific error
3. Verify backend is running
4. Check if you're logged in (address save requires auth)

---

## Database Verification

### Check if address was saved:
```sql
SELECT * FROM addresses WHERE user_id = 'YOUR_USER_ID' ORDER BY created_at DESC;
```

### Check if promo codes exist:
```sql
SELECT code, discount_type, discount_value, is_active 
FROM promo_codes 
WHERE is_active = true;
```

---

## Notes

- Both fixes are **backward compatible** - old code will still work
- Changes have been applied to both frontend and backend
- Servers should auto-reload (Vite HMR for frontend, nodemon for backend)
- If issues persist, restart both servers:
  - Backend: `cd backend && npm run dev`
  - Frontend: `cd frontend && npm run dev`
