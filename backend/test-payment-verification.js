/**
 * Test Payment Verification Flow
 * This script tests the payment verification without actually making a payment
 */

import crypto from 'crypto';
import { supabase } from './config/supabase.js';

async function testPaymentVerification() {
  console.log('🧪 Testing Payment Verification Flow\n');

  try {
    // Step 1: Check if RAZORPAY_KEY_SECRET is set
    console.log('Step 1: Checking environment variables...');
    if (!process.env.RAZORPAY_KEY_SECRET) {
      console.error('❌ RAZORPAY_KEY_SECRET is not set!');
      process.exit(1);
    }
    console.log('✅ RAZORPAY_KEY_SECRET is configured\n');

    // Step 2: Check if RPC function exists
    console.log('Step 2: Checking if RPC function exists...');
    const { data: functionExists, error: funcError } = await supabase
      .rpc('update_order_payment_status', {
        p_order_id: '00000000-0000-0000-0000-000000000000', // Fake UUID
        p_payment_status: 'paid',
        p_order_status: 'confirmed',
        p_razorpay_payment_id: 'test',
        p_razorpay_order_id: 'test',
        p_razorpay_signature: 'test',
      });

    if (funcError) {
      if (funcError.message.includes('Order not found')) {
        console.log('✅ RPC function exists and is working (returned expected "Order not found" error)\n');
      } else if (funcError.message.includes('function') && funcError.message.includes('does not exist')) {
        console.error('❌ RPC function does NOT exist in database!');
        console.error('Please run the FIX_PAYMENT_VERIFICATION.sql file in Supabase SQL Editor\n');
        process.exit(1);
      } else {
        console.error('❌ Unexpected error:', funcError.message);
        console.error('Full error:', funcError);
        process.exit(1);
      }
    }

    // Step 3: Create a test order
    console.log('Step 3: Creating a test order...');
    const { data: testOrder, error: orderError } = await supabase
      .from('orders')
      .insert({
        user_id: null,
        guest_email: 'test@test.com',
        guest_name: 'Test User',
        guest_phone: '1234567890',
        total_amount: 100,
        payment_status: 'pending',
        order_status: 'pending',
        payment_method: 'razorpay',
        address: JSON.stringify({
          full_name: 'Test User',
          phone: '1234567890',
          address_line1: 'Test Address',
          city: 'Test City',
          state: 'Test State',
          pincode: '123456'
        }),
        razorpay_order_id: 'test_razorpay_order_' + Date.now()
      })
      .select()
      .single();

    if (orderError) {
      console.error('❌ Failed to create test order:', orderError);
      process.exit(1);
    }
    console.log('✅ Test order created:', testOrder.id, '\n');

    // Step 4: Test the RPC function with the real order
    console.log('Step 4: Testing RPC function with real order...');
    const { data: updatedOrder, error: updateError } = await supabase
      .rpc('update_order_payment_status', {
        p_order_id: testOrder.id,
        p_payment_status: 'paid',
        p_order_status: 'confirmed',
        p_razorpay_payment_id: 'pay_test_' + Date.now(),
        p_razorpay_order_id: testOrder.razorpay_order_id,
        p_razorpay_signature: 'test_signature_' + Date.now(),
      });

    if (updateError) {
      console.error('❌ RPC function failed:', updateError);
      console.error('Error details:', updateError);
      
      // Clean up test order
      await supabase.from('orders').delete().eq('id', testOrder.id);
      process.exit(1);
    }

    console.log('✅ RPC function executed successfully!');
    console.log('Updated order:', updatedOrder, '\n');

    // Step 5: Verify the update
    console.log('Step 5: Verifying the update...');
    const { data: verifyOrder, error: verifyError } = await supabase
      .from('orders')
      .select('*')
      .eq('id', testOrder.id)
      .single();

    if (verifyError) {
      console.error('❌ Failed to verify order:', verifyError);
      process.exit(1);
    }

    if (verifyOrder.payment_status === 'paid' && verifyOrder.order_status === 'confirmed') {
      console.log('✅ Order status correctly updated!');
      console.log('   Payment Status:', verifyOrder.payment_status);
      console.log('   Order Status:', verifyOrder.order_status);
      console.log('   Razorpay Payment ID:', verifyOrder.razorpay_payment_id, '\n');
    } else {
      console.error('❌ Order status not updated correctly:');
      console.error('   Payment Status:', verifyOrder.payment_status, '(expected: paid)');
      console.error('   Order Status:', verifyOrder.order_status, '(expected: confirmed)\n');
      process.exit(1);
    }

    // Step 6: Check if emails were queued
    console.log('Step 6: Checking if emails were queued...');
    const { data: queuedEmails, error: emailError } = await supabase
      .from('email_queue')
      .select('*')
      .contains('metadata', { order_id: testOrder.id });

    if (emailError) {
      console.warn('⚠️  Could not check email queue:', emailError.message);
    } else if (queuedEmails && queuedEmails.length > 0) {
      console.log('✅ Emails queued successfully!');
      console.log('   Number of emails:', queuedEmails.length);
      queuedEmails.forEach(email => {
        console.log(`   - ${email.email_type} to ${email.recipient_email}`);
      });
    } else {
      console.warn('⚠️  No emails found in queue (might be normal if email_queue table doesn\'t exist)');
    }

    // Clean up test order
    console.log('\nStep 7: Cleaning up test order...');
    const { error: deleteError } = await supabase
      .from('orders')
      .delete()
      .eq('id', testOrder.id);

    if (deleteError) {
      console.warn('⚠️  Could not delete test order:', deleteError.message);
      console.warn('   Please manually delete order:', testOrder.id);
    } else {
      console.log('✅ Test order cleaned up');
    }

    console.log('\n' + '='.repeat(50));
    console.log('✅ ALL TESTS PASSED!');
    console.log('='.repeat(50));
    console.log('\nYour payment verification should work now!');
    console.log('Try making a ₹1 test payment on the website.\n');

  } catch (error) {
    console.error('\n❌ Unexpected error during testing:');
    console.error(error);
    process.exit(1);
  }
}

// Run the test
testPaymentVerification();
