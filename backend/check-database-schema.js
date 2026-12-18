/**
 * Check Database Schema
 * This script checks if all required columns and functions exist
 */

import { supabase } from './config/supabase.js';

async function checkDatabaseSchema() {
  console.log('🔍 Checking Database Schema\n');

  const issues = [];
  const warnings = [];

  try {
    // Step 1: Check if orders table exists and has required columns
    console.log('Step 1: Checking orders table schema...');
    
    const { data: testOrder, error: schemaError } = await supabase
      .from('orders')
      .select('id, user_id, guest_email, guest_name, guest_phone, total_amount, payment_status, order_status, razorpay_payment_id, razorpay_order_id, razorpay_signature, created_at')
      .limit(1);

    if (schemaError) {
      if (schemaError.message.includes('column') && schemaError.message.includes('does not exist')) {
        const columnMatch = schemaError.message.match(/column "([^"]+)"/);
        const missingColumn = columnMatch ? columnMatch[1] : 'unknown';
        issues.push(`❌ Missing column in orders table: ${missingColumn}`);
        console.error(`❌ Missing column: ${missingColumn}`);
      } else {
        issues.push(`❌ Error accessing orders table: ${schemaError.message}`);
        console.error('❌ Error accessing orders table:', schemaError);
      }
    } else {
      console.log('✅ Orders table has all required columns');
    }

    // Step 2: Check if email_queue table exists
    console.log('\nStep 2: Checking email_queue table...');
    const { data: emailQueue, error: emailError } = await supabase
      .from('email_queue')
      .select('id')
      .limit(1);

    if (emailError) {
      if (emailError.message.includes('relation') && emailError.message.includes('does not exist')) {
        warnings.push('⚠️  email_queue table does not exist (emails won\'t be queued)');
        console.warn('⚠️  email_queue table does not exist');
      } else {
        warnings.push(`⚠️  Error accessing email_queue: ${emailError.message}`);
        console.warn('⚠️  Error accessing email_queue:', emailError);
      }
    } else {
      console.log('✅ email_queue table exists');
    }

    // Step 3: Check if RPC function exists
    console.log('\nStep 3: Checking RPC function...');
    const { data: rpcTest, error: rpcError } = await supabase
      .rpc('update_order_payment_status', {
        p_order_id: '00000000-0000-0000-0000-000000000000',
        p_payment_status: 'paid',
        p_order_status: 'confirmed',
        p_razorpay_payment_id: 'test',
        p_razorpay_order_id: 'test',
        p_razorpay_signature: 'test',
      });

    if (rpcError) {
      if (rpcError.message.includes('Order not found')) {
        console.log('✅ RPC function exists and is callable');
      } else if (rpcError.message.includes('function') && rpcError.message.includes('does not exist')) {
        issues.push('❌ RPC function update_order_payment_status does not exist');
        console.error('❌ RPC function does not exist');
      } else if (rpcError.message.includes('column') && rpcError.message.includes('does not exist')) {
        const columnMatch = rpcError.message.match(/column "([^"]+)"/);
        const missingColumn = columnMatch ? columnMatch[1] : 'unknown';
        issues.push(`❌ RPC function references missing column: ${missingColumn}`);
        console.error(`❌ RPC function has outdated schema (references missing column: ${missingColumn})`);
      } else {
        issues.push(`❌ RPC function error: ${rpcError.message}`);
        console.error('❌ RPC function error:', rpcError);
      }
    }

    // Print summary
    console.log('\n' + '='.repeat(50));
    console.log('SUMMARY');
    console.log('='.repeat(50));

    if (issues.length === 0 && warnings.length === 0) {
      console.log('✅ All checks passed!');
      console.log('\nYour database schema is correct.');
      console.log('The payment verification should work now.\n');
      return;
    }

    if (issues.length > 0) {
      console.log('\n🔴 CRITICAL ISSUES FOUND:');
      issues.forEach(issue => console.log('  ' + issue));
    }

    if (warnings.length > 0) {
      console.log('\n🟡 WARNINGS:');
      warnings.forEach(warning => console.log('  ' + warning));
    }

    console.log('\n📋 TO FIX:');
    console.log('1. Open Supabase Dashboard → SQL Editor');
    console.log('2. Run the FIX_PAYMENT_VERIFICATION.sql file');
    console.log('3. Run this script again to verify\n');

  } catch (error) {
    console.error('\n❌ Unexpected error:');
    console.error(error);
    process.exit(1);
  }
}

// Run the check
checkDatabaseSchema();
