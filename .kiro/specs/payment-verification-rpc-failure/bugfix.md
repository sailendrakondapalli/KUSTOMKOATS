# Payment Verification RPC Failure Bugfix Requirements

## Introduction

This document defines requirements for fixing a critical payment verification bug where Razorpay payments are successfully debited from customer accounts and signature verification succeeds, but the database RPC function `update_order_payment_status` fails with "Failed to update order" error. This causes orders to remain in "pending" status instead of "confirmed", and payment status remains "pending" instead of "paid", resulting in customers being charged but not receiving their orders.

**Critical Impact:**
- Real customer money is debited but orders are not created
- Customers see "Payment verification failed" error despite successful payment
- Requires manual intervention to process orders
- Affects all Razorpay payments on the production site

**Affected Flow:**
1. User completes ₹1 test payment (or any amount) through Razorpay
2. Payment is debited from user's account ✅ (successful)
3. Backend verifies Razorpay signature ✅ (successful)
4. Backend calls `supabase.rpc('update_order_payment_status', {...})` ❌ (fails)
5. RPC function returns error: "Failed to update order"
6. Order status remains "pending" (should be "confirmed")
7. Payment status remains "pending" (should be "paid")
8. User sees "Payment verification failed" error

## Bug Analysis

### Current Behavior (Defect)

1.1 WHEN Razorpay payment signature is verified successfully AND the RPC function `update_order_payment_status` is called with valid parameters (p_order_id, p_payment_status='paid', p_order_status='confirmed', p_razorpay_payment_id, p_razorpay_order_id, p_razorpay_signature) THEN the system returns an error "Failed to update order" instead of updating the order

1.2 WHEN the RPC function fails to update the order THEN the order_status remains "pending" instead of being updated to "confirmed"

1.3 WHEN the RPC function fails to update the order THEN the payment_status remains "pending" instead of being updated to "paid"

1.4 WHEN the order update fails THEN the customer sees "Payment verification failed" error despite their payment being successfully debited

1.5 WHEN the RPC function fails THEN the email notifications for order confirmation are not triggered

### Expected Behavior (Correct)

2.1 WHEN Razorpay payment signature is verified successfully AND the RPC function `update_order_payment_status` is called with valid parameters (p_order_id, p_payment_status='paid', p_order_status='confirmed', p_razorpay_payment_id, p_razorpay_order_id, p_razorpay_signature) THEN the system SHALL successfully update the order in the database without errors

2.2 WHEN the RPC function executes successfully THEN the order_status SHALL be updated from "pending" to "confirmed"

2.3 WHEN the RPC function executes successfully THEN the payment_status SHALL be updated from "pending" to "paid"

2.4 WHEN the order update succeeds THEN the customer SHALL see a success message confirming payment and order placement

2.5 WHEN the RPC function succeeds THEN the email notifications (customer confirmation, business notification, admin notification) SHALL be queued automatically

### Unchanged Behavior (Regression Prevention)

3.1 WHEN Razorpay signature verification fails (invalid signature) THEN the system SHALL CONTINUE TO return a 400 error "Invalid payment signature" without attempting to update the order

3.2 WHEN required payment parameters are missing (razorpay_order_id, razorpay_payment_id, razorpay_signature, or order_id) THEN the system SHALL CONTINUE TO return a 400 error "Missing required payment parameters"

3.3 WHEN RAZORPAY_KEY_SECRET is not configured in environment variables THEN the system SHALL CONTINUE TO return a 500 error "Server configuration error: Payment verification key not configured"

3.4 WHEN the order_id provided does not exist in the database THEN the system SHALL CONTINUE TO return a 404 error "Order not found"

3.5 WHEN creating a Razorpay order through `/api/payment/create-razorpay-order` endpoint THEN the system SHALL CONTINUE TO create Razorpay orders successfully without any changes to that flow
