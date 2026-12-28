# 🛠️ Fix Checkout Errors - Complete Guide

## Errors You're Seeing:

```
1. ❌ Error: Could not find the 'address_data' column of 'addresses' in the schema cache
2. ⚠️ Missing required address fields for Shiprocket
3. ⚠️ Shiprocket order creation failed (payment still successful)
```

---

## Root Cause:

Your `addresses` table is missing the `address_data` JSONB column that the backend code expects.

**What happened:**
- Migration036 created the `addresses` table with only basic columns (id, user_id, address, is_active)
- BUT your backend code (profile.js routes) expects an `address_data` JSONB column
- This column stores structured address data needed for Shiprocket integration

---

## Quick Fix (3 Steps):

### Step 1: Add the Missing Column

1. Open **Supabase Dashboard** → **SQL Editor**
2. Open the file: `FIX_ADDRESS_DATA_COLUMN.sql` (I just created it)
3. Copy ALL the SQL
4. Paste and run it in Supabase

**What this does:**
- Adds `address_data` JSONB column to `addresses` table
- Populates existing addresses with structured data
- Creates an index for performance

---

### Step 2: Verify the Fix

Run this query in Supabase to verify:

```sql
-- Check if column was added
SELECT column_name, data_type 
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'addresses';

-- Should show: address_data | jsonb
```

---

### Step 3: Test Checkout Again

1. Clear browser cache (Ctrl+Shift+Delete)
2. Reload the checkout page
3. Try placing an order again
4. The errors should be gone ✅

---

## What is address_data?

It's a JSONB column that stores structured address information:

```json
{
  "label": "Home",
  "full_name": "John Doe",
  "phone": "9876543210",
  "address1": "123 Main Street",
  "address2": "Apartment 4B",
  "city": "Mumbai",
  "state": "Maharashtra",
  "pincode": "400001",
  "country": "India"
}
```

This structured format is required for:
- **Shiprocket API** (needs separate city, state, pincode fields)
- **Backend address validation**
- **Frontend address display**
- **Order processing**

---

## Why Did This Happen?

Your `migration036.sql` created a simplified `addresses` table:

```sql
CREATE TABLE addresses (
  id UUID,
  user_id UUID,
  address TEXT,  -- ❌ Only a plain text field
  is_active BOOLEAN,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

But your backend code expects:

```sql
CREATE TABLE addresses (
  id UUID,
  user_id UUID,
  address TEXT,
  address_data JSONB,  -- ✅ Structured data
  is_active BOOLEAN,
  created_at TIMESTAMP,
  updated_at TIMESTAMP
);
```

---

## Expected Behavior After Fix:

### Before Fix:
```
❌ Could not find 'address_data' column
❌ Shiprocket fails (undefined fields)
❌ Address save fails
```

### After Fix:
```
✅ address_data column exists
✅ Shiprocket gets structured address
✅ Address saves successfully
✅ Orders process correctly
```

---

## Alternative: Update Migration036 (For Future)

If you want to prevent this issue in the future, update `migration036.sql`:

```sql
-- Step 3: Create addresses table
CREATE TABLE addresses (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  address TEXT NOT NULL,
  address_data JSONB DEFAULT '{}'::jsonb,  -- ✅ ADD THIS LINE
  is_active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create indexes
CREATE INDEX idx_addresses_user_id ON addresses(user_id);
CREATE INDEX idx_addresses_is_active ON addresses(is_active);
CREATE INDEX idx_addresses_address_data ON addresses USING GIN (address_data);  -- ✅ ADD THIS LINE
```

---

## Troubleshooting:

### Error still appears after fix?
- Restart your frontend dev server
- Clear browser cache completely
- Check Supabase logs for any RLS policy issues

### Shiprocket still failing?
- Check if address_data is being populated correctly
- Verify all required fields: address1, city, state, pincode, phone
- Check Shiprocket API credentials in backend .env

### Address not saving?
- Check RLS policies on addresses table
- Verify user is authenticated
- Check Supabase logs for permission errors

---

## Summary:

**Problem**: Missing `address_data` column in database
**Solution**: Run `FIX_ADDRESS_DATA_COLUMN.sql` in Supabase
**Result**: Checkout works, Shiprocket integration works, addresses save properly

---

## Need More Help?

After running the fix, if you still see errors, run this diagnostic:

```sql
-- Check addresses table structure
SELECT 
  a.id,
  a.user_id,
  a.address,
  a.address_data,
  a.address_data->>'address1' as address1,
  a.address_data->>'city' as city,
  a.address_data->>'state' as state,
  a.address_data->>'pincode' as pincode,
  a.address_data->>'phone' as phone
FROM addresses a
LIMIT 5;
```

This will show you if the data is being stored correctly.

