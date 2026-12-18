# Payment Verification RPC Failure Bugfix Design

## Overview

The bug occurs when Razorpay payments are successfully debited from customer accounts and signature verification succeeds in the backend, but the database RPC function `update_order_payment_status` fails with "Failed to update order" error. This is a critical production bug where real customer money is debited but orders remain in "pending" status instead of "confirmed", and payment status remains "pending" instead of "paid".

**Root Cause Hypothesis:** The RPC function is failing due to one or more of the following:
1. **RLS Policy Restrictions**: The function may not have sufficient privileges to bypass RLS policies on the `orders` table
2. **Missing SECURITY DEFINER**: Function may be running with caller's privileges instead of owner's privileges
3. **search_path Issues**: Function may not be finding the correct schema for the `orders` table
4. **Permission Issues**: GRANT statements may not be properly applied for authenticated/anon roles
5. **Type Coercion Issues**: Parameters may have type mismatches causing silent failures

**Fix Approach:** Verify and correct the RPC function implementation to ensure it has SECURITY DEFINER, proper search_path, correct permissions, and handles errors explicitly with proper exception raising.

## Glossary

- **Bug_Condition (C)**: The condition that triggers the bug - when `update_order_payment_status` RPC is called with valid parameters but fails to update the order
- **Property (P)**: The desired behavior when the RPC is called - orders should be successfully updated with payment confirmation
- **Preservation**: Existing error handling behaviors (invalid signature, missing parameters, missing Razorpay key) must remain unchanged by the fix
- **update_order_payment_status**: The RPC function in the database that updates order payment status and triggers email notifications
- **SECURITY DEFINER**: PostgreSQL function attribute that runs the function with the privileges of the user who created it, bypassing RLS
- **RLS (Row-Level Security)**: Supabase/PostgreSQL security policies that restrict which rows users can access
- **service_role**: Supabase role with unrestricted database access, bypassing all RLS policies

## Bug Details

### Bug Condition

The bug manifests when the backend calls `supabase.rpc('update_order_payment_status', {...})` with valid parameters after Razorpay signature verification succeeds. The RPC function either:
1. Returns an error message "Failed to update order"
2. Fails silently and returns null
3. Encounters an RLS policy violation
4. Encounters a permission error when trying to UPDATE the orders table

**Formal Specification:**
```
FUNCTION isBugCondition(input)
  INPUT: input of type RPCCallContext
  OUTPUT: boolean
  
  RETURN input.functionName == 'update_order_payment_status'
         AND input.parameters.p_order_id IS VALID UUID
         AND input.parameters.p_payment_status == 'paid'
         AND input.parameters.p_order_status == 'confirmed'
         AND input.parameters.p_razorpay_payment_id IS NOT NULL
         AND input.parameters.p_razorpay_order_id IS NOT NULL
         AND input.parameters.p_razorpay_signature IS NOT NULL
         AND input.orderExists(p_order_id) == TRUE
         AND input.razorpaySignatureVerified == TRUE
         AND (input.rpcError IS NOT NULL OR input.rpcResult IS NULL)
END FUNCTION
```

### Examples

**Example 1: RLS Policy Violation**
- Input: `update_order_payment_status('a1b2c3d4-...', 'paid', 'confirmed', 'pay_...', 'order_...', 'sig_...')`
- Expected: Order updated successfully, returns order JSON
- Actual: RPC returns error "Failed to update order" because function runs with caller's privileges and RLS policy blocks UPDATE

**Example 2: Permission Denied**
- Input: Valid order ID and payment details
- Expected: Order payment_status = 'paid', order_status = 'confirmed'
- Actual: PostgreSQL error "permission denied for table orders" because GRANT EXECUTE was not applied to authenticated role

**Example 3: search_path Issue**
- Input: Valid parameters
- Expected: Updates `public.orders` table
- Actual: Error "relation 'orders' does not exist" because function doesn't specify search_path = public

**Example 4: Silent NULL Return**
- Input: Valid parameters
- Expected: Returns updated order as JSONB
- Actual: Returns NULL without error because UPDATE affects 0 rows due to RLS policy filtering

## Expected Behavior

### Preservation Requirements

**Unchanged Behaviors:**
- Razorpay signature verification logic must continue to work exactly as before
- Error handling for invalid signatures must continue to return 400 "Invalid payment signature"
- Error handling for missing parameters must continue to return 400 "Missing required payment parameters"
- Error handling for missing RAZORPAY_KEY_SECRET must continue to return 500 "Server configuration error"
- The `/api/payment/create-razorpay-order` endpoint must continue to work unchanged
- Order creation flow through the frontend must remain unchanged

**Scope:**
All inputs that do NOT involve calling `update_order_payment_status` RPC should be completely unaffected by this fix. This includes:
- Razorpay order creation flow
- Signature verification logic in `backend/routes/payment.js`
- Other order-related operations (viewing orders, creating orders)
- Other RPC functions in the database

## Hypothesized Root Cause

Based on the bug description and analysis of `FINAL_RPC_NO_TEST.sql` and `migration045_fix_payment_update.sql`, the most likely issues are:

1. **Missing or Incorrect SECURITY DEFINER**: 
   - The function may not have `SECURITY DEFINER` attribute, causing it to run with the caller's (authenticated user's) privileges
   - RLS policies on the `orders` table block authenticated users from updating orders they don't own
   - Even though the user owns their order, Supabase's RLS may require admin privileges for certain UPDATE operations

2. **Insufficient GRANT Permissions**:
   - GRANT EXECUTE statements may not be properly applied to `authenticated` and `anon` roles
   - Even with SECURITY DEFINER, the function owner may not have sufficient privileges
   - The function may need to be owned by a superuser or have explicit grants on the orders table

3. **search_path Not Set**:
   - Without `SET search_path = public`, the function may not find the `orders` table
   - This can cause "relation does not exist" errors or silent failures

4. **Inadequate Error Handling**:
   - The function may fail silently instead of raising explicit exceptions
   - Backend code interprets NULL return or generic errors as "Failed to update order"
   - Actual root cause is hidden in PostgreSQL logs

5. **RLS Policy Conflicts**:
   - Even with SECURITY DEFINER, if function owner is not exempt from RLS, policies still apply
   - Orders table has policy "Admins can update orders" using `auth.jwt() ->> 'role' = 'admin'`
   - Function context may not have access to `auth.jwt()` or may not resolve to 'admin'

## Correctness Properties

Property 1: Bug Condition - RPC Successfully Updates Order Payment Status

_For any_ call to `update_order_payment_status` RPC where valid parameters are provided (p_order_id exists, p_payment_status='paid', p_order_status='confirmed', p_razorpay_payment_id/order_id/signature are not null), the fixed function SHALL successfully update the orders table, set payment_status to 'paid', order_status to 'confirmed', store Razorpay details, and return the updated order as JSONB without errors.

**Validates: Requirements 2.1, 2.2, 2.3, 2.5**

Property 2: Preservation - Non-RPC Payment Flows Unchanged

_For any_ payment-related operation that does NOT call the `update_order_payment_status` RPC (signature verification, parameter validation, Razorpay order creation), the fixed code SHALL produce exactly the same behavior as the original code, preserving all existing error handling and validation logic.

**Validates: Requirements 3.1, 3.2, 3.3, 3.5**

## Fix Implementation

### Changes Required

Assuming our root cause analysis is correct, the fix requires updating the `update_order_payment_status` RPC function in the database:

**File**: Database migration file (new migration or manual SQL update)

**Function**: `update_order_payment_status`

**Specific Changes**:

1. **Ensure SECURITY DEFINER is Set**:
   - Add or verify `SECURITY DEFINER` attribute to run function with owner's privileges
   - This bypasses RLS policies that would block authenticated users

2. **Set search_path Explicitly**:
   - Add `SET search_path = public` to ensure the function finds the orders table
   - Prevents "relation does not exist" errors

3. **Verify GRANT Permissions**:
   - Ensure `GRANT EXECUTE ON FUNCTION update_order_payment_status(...) TO authenticated;`
   - Ensure `GRANT EXECUTE ON FUNCTION update_order_payment_status(...) TO anon;`
   - Ensure `GRANT EXECUTE ON FUNCTION update_order_payment_status(...) TO service_role;`

4. **Add Explicit Error Handling**:
   - Check if order exists BEFORE attempting update using `SELECT EXISTS(...)`
   - Raise explicit exception if order not found: `RAISE EXCEPTION 'Order not found: %', p_order_id;`
   - Ensure UPDATE uses base table `public.orders` directly, not views

5. **Verify Function Signature**:
   - Ensure parameters match exactly: `(UUID, TEXT, TEXT, TEXT, TEXT, TEXT)`
   - Ensure return type is `JSONB` to match backend expectations

6. **Test on Base Table Directly**:
   - Use `UPDATE public.orders` instead of just `UPDATE orders`
   - Build response from `public.orders` table directly
   - Avoid any views that might have COALESCE or type issues

### Implementation Code

```sql
-- Drop existing function first
DROP FUNCTION IF EXISTS update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT);

-- Create improved RPC function with SECURITY DEFINER to bypass RLS
CREATE OR REPLACE FUNCTION update_order_payment_status(
  p_order_id UUID,
  p_payment_status TEXT,
  p_order_status TEXT,
  p_razorpay_payment_id TEXT,
  p_razorpay_order_id TEXT,
  p_razorpay_signature TEXT
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER -- Runs with owner's privileges, bypassing RLS
SET search_path = public -- Explicitly set schema
AS $$
DECLARE
  v_order JSONB;
  v_order_exists BOOLEAN;
BEGIN
  -- First check if order exists (using base table, not view)
  SELECT EXISTS(
    SELECT 1 FROM public.orders WHERE id = p_order_id
  ) INTO v_order_exists;

  IF NOT v_order_exists THEN
    RAISE EXCEPTION 'Order not found: %', p_order_id;
  END IF;

  -- Update the order directly on base table
  UPDATE public.orders
  SET 
    payment_status = p_payment_status,
    order_status = p_order_status,
    razorpay_payment_id = p_razorpay_payment_id,
    razorpay_order_id = p_razorpay_order_id,
    razorpay_signature = p_razorpay_signature
  WHERE id = p_order_id;

  -- Verify update succeeded
  IF NOT FOUND THEN
    RAISE EXCEPTION 'Failed to update order: % (UPDATE affected 0 rows)', p_order_id;
  END IF;

  -- Build response object from base table
  SELECT jsonb_build_object(
    'id', o.id,
    'user_id', o.user_id,
    'total_amount', o.total_amount,
    'payment_status', o.payment_status,
    'order_status', o.order_status,
    'razorpay_payment_id', o.razorpay_payment_id,
    'razorpay_order_id', o.razorpay_order_id,
    'razorpay_signature', o.razorpay_signature,
    'created_at', o.created_at
  ) INTO v_order
  FROM public.orders o
  WHERE o.id = p_order_id;

  RETURN v_order;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO authenticated;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO anon;
GRANT EXECUTE ON FUNCTION update_order_payment_status(UUID, TEXT, TEXT, TEXT, TEXT, TEXT) TO service_role;

-- Add comment
COMMENT ON FUNCTION update_order_payment_status IS 'Updates order payment status bypassing views/RLS. Triggers handle emails automatically.';
```

## Testing Strategy

### Validation Approach

The testing strategy follows a three-phase approach:
1. **Exploratory Phase**: Surface counterexamples by attempting RPC calls on the UNFIXED code and observing failures
2. **Fix Verification Phase**: Verify the fix works correctly for all buggy inputs
3. **Preservation Phase**: Verify existing error handling behaviors remain unchanged

### Exploratory Bug Condition Checking

**Goal**: Surface counterexamples that demonstrate the bug BEFORE implementing the fix. Confirm or refute the root cause analysis. If we refute, we will need to re-hypothesize.

**Test Plan**: 
1. Examine current function definition in Supabase SQL Editor
2. Check if SECURITY DEFINER is present
3. Check if search_path is set
4. Check if GRANT statements are applied
5. Attempt a manual RPC call with test order data
6. Review PostgreSQL logs for actual error messages
7. Run test payment through frontend and capture exact error

**Test Cases**:
1. **Manual RPC Call Test**: Execute `SELECT update_order_payment_status('existing-order-id', 'paid', 'confirmed', 'test_pay', 'test_order', 'test_sig');` in SQL editor (will fail on unfixed code)
2. **Frontend Payment Test**: Complete ₹1 test payment and observe backend terminal error (will fail on unfixed code)
3. **Permission Test**: Check function owner and verify they have UPDATE privileges on orders table (may reveal permission issue)
4. **RLS Policy Test**: Query `pg_policies` table to see active UPDATE policies on orders (may reveal RLS conflict)

**Expected Counterexamples**:
- Error: "permission denied for table orders"
- Error: "relation 'orders' does not exist"
- RPC returns NULL without error
- RPC returns error "Failed to update order" with no additional details
- Possible root causes: missing SECURITY DEFINER, missing search_path, insufficient GRANT permissions, RLS policy blocking update

### Fix Checking

**Goal**: Verify that for all inputs where the bug condition holds, the fixed function produces the expected behavior.

**Pseudocode:**
```
FOR ALL input WHERE isBugCondition(input) DO
  result := update_order_payment_status_fixed(
    input.p_order_id,
    input.p_payment_status,
    input.p_order_status,
    input.p_razorpay_payment_id,
    input.p_razorpay_order_id,
    input.p_razorpay_signature
  )
  ASSERT result IS NOT NULL
  ASSERT result.payment_status == 'paid'
  ASSERT result.order_status == 'confirmed'
  ASSERT result.razorpay_payment_id == input.p_razorpay_payment_id
  ASSERT no error raised
END FOR
```

**Test Cases**:
1. **Valid Order Update**: Call RPC with valid existing order ID and payment details - should return updated order JSON
2. **Email Trigger Verification**: Verify email_queue table contains new entries for customer/business/admin after successful update
3. **Multiple Order Updates**: Call RPC for 5 different test orders - all should succeed
4. **Edge Case - Long Razorpay IDs**: Test with maximum-length Razorpay payment/order/signature strings - should handle without truncation

### Preservation Checking

**Goal**: Verify that for all inputs where the bug condition does NOT hold, the fixed function produces the same result as the original function (i.e., error handling remains unchanged).

**Pseudocode:**
```
FOR ALL input WHERE NOT isBugCondition(input) DO
  ASSERT payment_verification_flow_original(input) = payment_verification_flow_fixed(input)
END FOR
```

**Testing Approach**: Property-based testing is recommended for preservation checking because:
- It generates many test cases automatically across the input domain
- It catches edge cases that manual unit tests might miss
- It provides strong guarantees that behavior is unchanged for all non-buggy inputs

**Test Plan**: Test existing error handling paths to ensure they still work correctly after the fix.

**Test Cases**:
1. **Invalid Signature Preservation**: Send payment verification request with wrong signature - should return 400 "Invalid payment signature"
2. **Missing Parameters Preservation**: Send payment verification without razorpay_order_id - should return 400 "Missing required payment parameters"
3. **Missing Razorpay Key Preservation**: Temporarily unset RAZORPAY_KEY_SECRET env var and call verify endpoint - should return 500 "Server configuration error"
4. **Non-Existent Order Preservation**: Call RPC with non-existent order UUID - should return 404 "Order not found" or raise exception
5. **Create Razorpay Order Preservation**: Call `/api/payment/create-razorpay-order` - should work exactly as before

### Unit Tests

- Test RPC function directly in SQL editor with various order IDs
- Test with NULL parameters to ensure validation works
- Test with non-existent order IDs to verify error handling
- Test backend payment.js route with mock Razorpay responses
- Test that GRANT permissions allow authenticated role to execute function

### Property-Based Tests

- Generate random valid order IDs and payment details - RPC should succeed for all
- Generate random invalid UUIDs - RPC should raise "Order not found" exception for all
- Generate random invalid signatures in payment.js - all should return 400 error
- Test across many different order states (pending, confirmed, cancelled) - RPC should update all successfully

### Integration Tests

- Full payment flow: Create Razorpay order → Complete payment → Verify signature → RPC update → Check database
- Email notification flow: After RPC success, verify email_queue has 3 entries (customer, business, admin)
- Frontend to backend to database: Complete test purchase through UI and verify order status changes
- Error recovery: Simulate RPC failure and verify frontend shows appropriate error message
- Multiple concurrent payments: Process 3-5 test payments simultaneously and verify all succeed

### Manual Testing Checklist

**Before Applying Fix:**
1. ✅ Document current function definition from Supabase
2. ✅ Attempt test payment and capture exact error message
3. ✅ Check PostgreSQL logs in Supabase for detailed errors

**After Applying Fix:**
1. ✅ Verify function definition in Supabase matches fix implementation
2. ✅ Run test payment (₹1) through frontend
3. ✅ Check backend terminal logs for success message "✅ Order updated successfully"
4. ✅ Verify order status changed from "pending" to "confirmed" in database
5. ✅ Verify payment_status changed from "pending" to "paid" in database
6. ✅ Check email_queue table for 3 new entries (customer, business, admin)
7. ✅ Test invalid signature to ensure error handling still works
8. ✅ Test with missing parameters to ensure validation still works
