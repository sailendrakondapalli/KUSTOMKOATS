# Execute These Queries in Supabase SQL Editor

## Purpose
Complete Task 3.1 by gathering diagnostic information about the `update_order_payment_status` RPC function.

---

## Quick Start

1. **Open Supabase Dashboard** → Your Project → SQL Editor
2. **Copy and paste** the queries from `DIAGNOSTIC_RPC_ANALYSIS.sql`
3. **Run all queries** (or run them one by one)
4. **Review the output** to identify the issue

---

## What We're Looking For

### 1. Current Function Definition
**Query**: `SELECT pg_get_functiondef('update_order_payment_status'::regproc);`

**What to check**:
- ✅ Does the function exist?
- ✅ Does it have `SECURITY DEFINER`?
- ❌ Does it contain any `COALESCE()` calls mixing text and uuid?
- ✅ Does it access `orders` table directly?

### 2. Function Attributes
**What to check**:
- `prosecdef` = `t` (true) → SECURITY DEFINER is enabled ✅
- `prosecdef` = `f` (false) → SECURITY DEFINER is missing ❌

### 3. Function Permissions
**What to check**:
- Should see: `authenticated`, `anon`, `service_role` with EXECUTE privilege
- If missing roles: need to add GRANT statements

### 4. RLS Policies on Orders Table
**What to check**:
- Look for `COALESCE()` in the `qual` or `with_check` columns
- Look for type mismatches like `COALESCE(uuid_column, text_value)`

### 5. Orders Table Schema
**What to check**:
- Verify column types match function parameters:
  - `id` → UUID
  - `payment_status` → TEXT
  - `order_status` → TEXT
  - `razorpay_payment_id` → TEXT

---

## Expected Findings

### Scenario A: Migration045 NOT Applied
If you see an OLD function version without SECURITY DEFINER or with COALESCE errors:

**Solution**: Apply migration045 to production
```sql
-- Run the entire migration045_fix_payment_update.sql file
```

### Scenario B: Migration045 IS Applied
If you see the correct function from migration045:

**Check RLS policies** → May find COALESCE in policies causing the error

---

## Common Issues & Solutions

### Issue 1: Function Not Found
**Error**: `function "update_order_payment_status" does not exist`

**Solution**: Function was never created → Apply migration045

### Issue 2: COALESCE in Function Definition
**Finding**: Function source contains `COALESCE(text, uuid)` or similar

**Solution**: Replace function with migration045 version

### Issue 3: Missing SECURITY DEFINER
**Finding**: `prosecdef = false`

**Solution**: Add SECURITY DEFINER to function:
```sql
ALTER FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) 
SECURITY DEFINER;
```

### Issue 4: Missing Permissions
**Finding**: Only `postgres` role has EXECUTE permission

**Solution**: Add GRANT statements:
```sql
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) 
TO authenticated, anon, service_role;
```

### Issue 5: COALESCE in RLS Policies
**Finding**: `pg_policies.qual` contains `COALESCE(uuid_col, text_val)`

**Solution**: Fix the RLS policy to use proper type casting:
```sql
-- Bad
COALESCE(user_id, 'guest')

-- Good
COALESCE(user_id::text, 'guest')
```

---

## After Running Diagnostics

### Share the Results
1. Copy the query outputs
2. Share with the developer/agent
3. We'll determine:
   - If migration045 needs to be applied
   - If RLS policies need fixing
   - If additional security improvements are needed

### Next Step (Task 3.2)
Once we identify the issue, we'll apply the appropriate SQL fix.

---

## Files Reference

- **Diagnostic Queries**: `DIAGNOSTIC_RPC_ANALYSIS.sql`
- **Findings Document**: `TASK_3_1_FINDINGS.md`
- **Current Migration**: `database/migrations/migration045_fix_payment_update.sql`
- **Backend Route**: `backend/routes/payment.js`

---

## Questions?

If you're unsure about any output, share the results and we'll analyze them together.

The goal is to identify **WHERE** the COALESCE error is coming from so we can fix it in Task 3.2.
