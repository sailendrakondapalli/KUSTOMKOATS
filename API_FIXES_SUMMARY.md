# API Fixes Summary

## Issues Fixed

### 1. Promo Code Validation Error
**Error**: `API Error [/promo/validate?code=undefined]: The requested endpoint does not exist`

**Root Cause**: 
- Frontend was calling `api.promo.validate(code)` as a GET request with query parameter
- Backend expects POST request with JSON body containing `code` and optional `cart_total`

**Fix Applied**:
- Updated `frontend/src/services/apiClient.js`:
  - Changed `promoAPI.validate()` from GET to POST
  - Now sends `{ code, cart_total }` in request body
  - Added `promoAPI.getAll()` for fetching all promo codes (admin)

- Updated `frontend/src/services/promoService.js`:
  - `fetchActiveCodes()` now calls `api.promo.getAll()` and filters active codes
  - `fetchAllCodes()` now calls `api.promo.getAll()` for all codes
  - `validatePromoCode()` now passes `cartSubtotal` to the validate endpoint

**Backend Endpoint**:
```
POST /api/promo/validate
Body: { code: string, cart_total?: number }
```

---

### 2. Address Save Validation Error
**Error**: `API Error [/profile/addresses]: Error: Validation failed`

**Root Cause**:
- Frontend sends structured address object with fields: `label`, `full_name`, `phone`, `address1`, `address2`, `city`, `state`, `pincode`, `is_default`
- Backend only expected single `address` string field
- Database `addresses` table only has `address TEXT` field (not structured fields)

**Fix Applied**:
- Updated `backend/routes/profile.js`:
  - POST `/profile/addresses` now accepts both structured fields AND single `address` string
  - Automatically formats structured fields into a single formatted address string
  - Format: `[Label] Full Name, Ph: Phone, Address1, Address2, City, State - Pincode`
  - Handles `is_default` flag - sets other addresses to inactive when default is selected
  - PUT `/profile/addresses/:id` updated with same structured field handling

**Backend Endpoints**:
```
POST /api/profile/addresses
Body: {
  // Option 1: Structured (recommended)
  label?: string,          // e.g., "Home", "Work", "Other"
  full_name?: string,
  phone?: string,
  address1?: string,
  address2?: string,
  city?: string,
  state?: string,
  pincode?: string,
  is_default?: boolean,
  is_active?: boolean
  
  // Option 2: Single string
  address?: string,
  is_active?: boolean
}

PUT /api/profile/addresses/:id
Body: Same as POST
```

---

## Files Modified

### Frontend
1. `frontend/src/services/apiClient.js`
   - Fixed `promoAPI.validate()` to use POST instead of GET
   - Added `promoAPI.getAll()` for admin promo code management

2. `frontend/src/services/promoService.js`
   - Fixed `fetchActiveCodes()` to call `api.promo.getAll()`
   - Fixed `fetchAllCodes()` to call `api.promo.getAll()`
   - Updated `validatePromoCode()` to pass cart total correctly

### Backend
3. `backend/routes/profile.js`
   - Updated POST `/addresses` to accept structured address fields
   - Updated PUT `/addresses/:id` to accept structured address fields
   - Added address formatting logic to convert structured fields to single string
   - Added `is_default` handling to unset other default addresses

---

## Testing

### Test Promo Code Validation
```bash
# Using curl
curl -X POST http://localhost:3001/api/promo/validate \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{"code":"SAVE10","cart_total":1000}'
```

### Test Address Save
```bash
# Using curl - Structured fields
curl -X POST http://localhost:3001/api/profile/addresses \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_TOKEN" \
  -d '{
    "label": "Home",
    "full_name": "John Doe",
    "phone": "9876543210",
    "address1": "123 Main Street",
    "address2": "Apartment 4B",
    "city": "Mumbai",
    "state": "Maharashtra",
    "pincode": "400001",
    "is_default": true
  }'
```

---

## Notes

1. **Database Schema**: The `addresses` table still has a single `address TEXT` field. Consider migrating to structured fields in future for better querying/filtering.

2. **Address Display**: Frontend will need to parse the formatted address string for display. Consider adding a parser function or storing structured data as JSON in the future.

3. **Promo Code GET Endpoint**: The backend already has `GET /api/promo` for admins to fetch all promo codes (requires authentication + admin role).

4. **Validation**: Both endpoints now have proper validation with clear error messages.

---

## Impact

✅ **Promo code validation** now works correctly on checkout page
✅ **Address save** now works without validation errors  
✅ **Admin promo management** can fetch all promo codes
✅ **Default address** handling works correctly
✅ **No breaking changes** - endpoints still accept simple string address format
