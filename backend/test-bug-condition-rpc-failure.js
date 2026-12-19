/**
 * Bug Condition Exploration Test - RPC Update Failure with Valid Parameters
 * 
 * **Validates: Requirements 1.1, 1.2, 1.3, 1.4, 1.5**
 * 
 * CRITICAL: This test MUST FAIL on unfixed code - failure confirms the bug exists
 * DO NOT attempt to fix the test or the code when it fails
 * 
 * GOAL: Surface counterexamples that demonstrate the RPC function fails with valid inputs
 * 
 * This test encodes the EXPECTED BEHAVIOR:
 * - RPC call should succeed (returns non-null result)
 * - order_status should be updated to "confirmed"
 * - payment_status should be updated to "paid"
 * - Razorpay details should be stored correctly
 * 
 * When this test passes after the fix is applied, it confirms the bug is resolved.
 */

import crypto from 'crypto';
import { supabase } from './config/supabase.js';

async function testBugCondition() {
  console.log('🧪 Bug Condition Exploration Test: RPC Update Failure with Valid Parameters\n');
  console.log('⚠️  EXPECTED TO FAIL on unfixed code - this proves the bug exists!\n');
  console.log('='.repeat(70));

  let testOrderId = null;
  let testPassed = false;
  const counterexamples = [];

  try {
    // Step 1: Create a test order in "pending" status
    console.log('\n📝 Step 1: Creating test order in "pending" status...');
    const { data: testOrder, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: null,
        guest_email: 'bugtest@kustomkoats.in',
        guest_name: 'Bug Test User',
        guest_phone: '9876543210',
        total_amount: 100,
        payment_status: 'pending',
        order_status: 'pending',
        payment_method: 'razorpay',
        address: JSON.stringify({
          full_name: 'Bug Test User',
          phone: '9876543210',
          address_line1: 'Test Address for Bug Condition',
          city: 'Test City',
          state: 'Test State',
          pincode: '123456'
        }),
        razorpay_order_id: 'order_bug_test_' + Date.now()
      })
      .select()
      .single();

    if (orderError) {
      console.error('❌ Failed to create test order:', orderError);
      throw new Error('Test setup failed: Could not create test order');
    }

    testOrderId = testOrder.id;
    console.log('✅ Test order created:', testOrderId);
    console.log('   - Order Status: pending');
    console.log('   - Payment Status: pending');
    console.log('   - Razorpay Order ID:', testOrder.razorpay_order_id);

    // Step 2: Simulate successful Razorpay payment
    console.log('\n💳 Step 2: Simulating successful Razorpay payment...');
    const razorpayPaymentId = 'pay_bug_test_' + Date.now();
    const razorpayOrderId = testOrder.razorpay_order_id;
    const razorpaySecret = process.env.RAZORPAY_KEY_SECRET;

    if (!razorpaySecret) {
      throw new Error('RAZORPAY_KEY_SECRET not configured');
    }

    // Generate valid signature (simulating successful Razorpay payment)
    const text = `${razorpayOrderId}|${razorpayPaymentId}`;
    const razorpaySignature = crypto
      .createHmac('sha256', razorpaySecret)
      .update(text)
      .digest('hex');

    console.log('✅ Razorpay payment simulated successfully');
    console.log('   - Payment ID:', razorpayPaymentId);
    console.log('   - Order ID:', razorpayOrderId);
    console.log('   - Signature verified: ✓');

    // Step 3: Call RPC function with valid parameters
    console.log('\n🔧 Step 3: Calling update_order_payment_status RPC with valid parameters...');
    console.log('Parameters:');
    console.log('   - p_order_id:', testOrderId);
    console.log('   - p_payment_status: paid');
    console.log('   - p_order_status: confirmed');
    console.log('   - p_razorpay_payment_id:', razorpayPaymentId);
    console.log('   - p_razorpay_order_id:', razorpayOrderId);
    console.log('   - p_razorpay_signature:', razorpaySignature.substring(0, 20) + '...');

    const { data: updatedOrder, error: rpcError } = await supabase
      .rpc('update_order_payment_status', {
        p_order_id: testOrderId,
        p_payment_status: 'paid',
        p_order_status: 'confirmed',
        p_razorpay_payment_id: razorpayPaymentId,
        p_razorpay_order_id: razorpayOrderId,
        p_razorpay_signature: razorpaySignature,
      });

    // Step 4: Check for RPC errors (this is where the bug manifests)
    console.log('\n📊 Step 4: Analyzing RPC call result...');
    
    if (rpcError) {
      console.error('\n❌ RPC ERROR DETECTED (Bug Condition Found!)');
      console.error('='.repeat(70));
      console.error('Error Message:', rpcError.message);
      console.error('Error Code:', rpcError.code);
      console.error('Error Hint:', rpcError.hint);
      console.error('Error Details:', rpcError.details);
      console.error('='.repeat(70));
      
      counterexamples.push({
        type: 'RPC_ERROR',
        message: rpcError.message,
        code: rpcError.code,
        hint: rpcError.hint,
        details: rpcError.details,
        orderId: testOrderId,
      });
    }

    if (!updatedOrder) {
      console.error('\n❌ NULL RESULT DETECTED (Bug Condition Found!)');
      console.error('='.repeat(70));
      console.error('RPC returned NULL instead of updated order');
      console.error('This indicates the update failed silently');
      console.error('='.repeat(70));
      
      counterexamples.push({
        type: 'NULL_RESULT',
        message: 'RPC returned NULL',
        orderId: testOrderId,
      });
    }

    // Step 5: Verify order status in database
    console.log('\n🔍 Step 5: Verifying order status in database...');
    const { data: dbOrder, error: verifyError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', testOrderId)
      .single();

    if (verifyError) {
      console.error('❌ Failed to verify order:', verifyError);
      throw new Error('Could not verify order status');
    }

    console.log('Database Order State:');
    console.log('   - Order Status:', dbOrder.order_status);
    console.log('   - Payment Status:', dbOrder.payment_status);
    console.log('   - Razorpay Payment ID:', dbOrder.razorpay_payment_id || '(null)');
    console.log('   - Razorpay Order ID:', dbOrder.razorpay_order_id || '(null)');
    console.log('   - Razorpay Signature:', dbOrder.razorpay_signature ? '(present)' : '(null)');

    // Step 6: Assertions (Expected behavior)
    console.log('\n✓ Step 6: Running assertions (Expected Behavior)...');
    const assertions = {
      rpcSucceeds: !rpcError && updatedOrder !== null,
      orderStatusConfirmed: dbOrder.order_status === 'confirmed',
      paymentStatusPaid: dbOrder.payment_status === 'paid',
      razorpayDetailsStored: 
        dbOrder.razorpay_payment_id === razorpayPaymentId &&
        dbOrder.razorpay_order_id === razorpayOrderId &&
        dbOrder.razorpay_signature === razorpaySignature,
    };

    console.log('\nAssertion Results:');
    console.log('   1. RPC call succeeds (non-null result):', assertions.rpcSucceeds ? '✅ PASS' : '❌ FAIL');
    console.log('   2. order_status = "confirmed":', assertions.orderStatusConfirmed ? '✅ PASS' : '❌ FAIL');
    console.log('   3. payment_status = "paid":', assertions.paymentStatusPaid ? '✅ PASS' : '❌ FAIL');
    console.log('   4. Razorpay details stored:', assertions.razorpayDetailsStored ? '✅ PASS' : '❌ FAIL');

    // Record counterexamples for each failed assertion
    if (!assertions.rpcSucceeds) {
      counterexamples.push({
        type: 'ASSERTION_FAILURE',
        assertion: 'RPC call succeeds',
        expected: true,
        actual: false,
        orderId: testOrderId,
      });
    }

    if (!assertions.orderStatusConfirmed) {
      counterexamples.push({
        type: 'ASSERTION_FAILURE',
        assertion: 'order_status = confirmed',
        expected: 'confirmed',
        actual: dbOrder.order_status,
        orderId: testOrderId,
      });
    }

    if (!assertions.paymentStatusPaid) {
      counterexamples.push({
        type: 'ASSERTION_FAILURE',
        assertion: 'payment_status = paid',
        expected: 'paid',
        actual: dbOrder.payment_status,
        orderId: testOrderId,
      });
    }

    if (!assertions.razorpayDetailsStored) {
      counterexamples.push({
        type: 'ASSERTION_FAILURE',
        assertion: 'Razorpay details stored',
        expected: {
          payment_id: razorpayPaymentId,
          order_id: razorpayOrderId,
          signature: razorpaySignature,
        },
        actual: {
          payment_id: dbOrder.razorpay_payment_id,
          order_id: dbOrder.razorpay_order_id,
          signature: dbOrder.razorpay_signature,
        },
        orderId: testOrderId,
      });
    }

    testPassed = Object.values(assertions).every(result => result === true);

    // Step 7: Check email notifications
    console.log('\n📧 Step 7: Checking email notifications...');
    const { data: queuedEmails, error: emailError } = await supabase
      .from('email_queue')
      .select('*')
      .contains('metadata', { order_id: testOrderId });

    if (emailError) {
      console.log('⚠️  Could not check email queue:', emailError.message);
    } else if (queuedEmails && queuedEmails.length > 0) {
      console.log('✅ Emails queued:', queuedEmails.length);
      queuedEmails.forEach(email => {
        console.log(`   - ${email.email_type} to ${email.recipient_email}`);
      });
    } else {
      console.log('❌ No emails queued (expected at least 3)');
      counterexamples.push({
        type: 'EMAIL_NOT_QUEUED',
        message: 'Email notifications not triggered',
        orderId: testOrderId,
      });
    }

  } catch (error) {
    console.error('\n💥 Unexpected error during test execution:');
    console.error(error);
    testPassed = false;
    counterexamples.push({
      type: 'UNEXPECTED_ERROR',
      message: error.message,
      stack: error.stack,
    });
  } finally {
    // Cleanup: Delete test order
    if (testOrderId) {
      console.log('\n🧹 Cleanup: Deleting test order...');
      const { error: deleteError } = await supabase
        .from('orders')
        .delete()
        .eq('id', testOrderId);

      if (deleteError) {
        console.warn('⚠️  Could not delete test order:', deleteError.message);
        console.warn('   Please manually delete order:', testOrderId);
      } else {
        console.log('✅ Test order cleaned up');
      }
    }
  }

  // Final Report
  console.log('\n' + '='.repeat(70));
  console.log('TEST RESULT SUMMARY');
  console.log('='.repeat(70));

  if (testPassed) {
    console.log('✅ TEST PASSED - Bug is FIXED!');
    console.log('All assertions passed. The RPC function successfully updates orders.');
    console.log('Expected behavior is working correctly.');
  } else {
    console.log('❌ TEST FAILED - Bug condition CONFIRMED!');
    console.log('\nThis is EXPECTED on unfixed code. The test proves the bug exists.\n');
    console.log('COUNTEREXAMPLES FOUND:', counterexamples.length);
    console.log('='.repeat(70));
    
    counterexamples.forEach((example, index) => {
      console.log(`\nCounterexample ${index + 1}:`);
      console.log('Type:', example.type);
      console.log('Details:', JSON.stringify(example, null, 2));
    });
    
    console.log('\n' + '='.repeat(70));
    console.log('ROOT CAUSE ANALYSIS:');
    console.log('='.repeat(70));
    console.log('The RPC function likely fails due to one or more of:');
    console.log('1. Missing SECURITY DEFINER - function runs with caller\'s privileges');
    console.log('2. RLS policy conflicts - authenticated users can\'t update orders');
    console.log('3. Missing search_path - function can\'t find orders table');
    console.log('4. Insufficient GRANT permissions - roles not granted EXECUTE');
    console.log('5. Type coercion issues - parameter types not matching');
    console.log('\nRecommended Action:');
    console.log('Apply the SQL fix from design.md to add SECURITY DEFINER,');
    console.log('set search_path=public, and grant proper permissions.');
  }

  console.log('='.repeat(70));
  console.log('\nTest execution completed.');
  console.log('Date:', new Date().toISOString());
  console.log('='.repeat(70));

  // Exit with appropriate code
  process.exit(testPassed ? 0 : 1);
}

// Run the bug condition exploration test
testBugCondition();
