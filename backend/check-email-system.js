/**
 * Email System Diagnostic Script
 * Run this to check if the email notification system is working
 */

import dotenv from 'dotenv';
import { supabase } from './config/supabase.js';

dotenv.config();

async function checkEmailSystem() {
  console.log('🔍 Checking Email Notification System...\n');

  // 1. Check environment variables
  console.log('1. Environment Variables:');
  console.log(`   SMTP_HOST: ${process.env.SMTP_HOST ? '✅' : '❌ MISSING'}`);
  console.log(`   SMTP_PORT: ${process.env.SMTP_PORT || '❌ MISSING'}`);
  console.log(`   SMTP_USER: ${process.env.SMTP_USER ? '✅ ' + process.env.SMTP_USER : '❌ MISSING'}`);
  console.log(`   SMTP_PASS: ${process.env.SMTP_PASS ? '✅ (hidden)' : '❌ MISSING'}`);
  console.log(`   RECEIVER_EMAIL: ${process.env.RECEIVER_EMAIL || '❌ MISSING'}`);
  console.log(`   ADMIN_EMAIL: ${process.env.ADMIN_EMAIL || '❌ MISSING'}`);
  console.log(`   BACKEND_URL: ${process.env.BACKEND_URL || '❌ MISSING'}\n`);

  // 2. Check database connection
  console.log('2. Database Connection:');
  try {
    const { data, error } = await supabase.from('email_queue').select('count').limit(1);
    if (error) {
      console.log(`   ❌ Database error: ${error.message}`);
    } else {
      console.log('   ✅ Connected to Supabase');
    }
  } catch (err) {
    console.log(`   ❌ Connection failed: ${err.message}`);
  }

  // 3. Check email queue status
  console.log('\n3. Email Queue Status:');
  try {
    const { data: pending, error: pendingError } = await supabase
      .from('email_queue')
      .select('*')
      .eq('status', 'pending')
      .order('created_at', { ascending: false })
      .limit(5);

    const { data: failed, error: failedError } = await supabase
      .from('email_queue')
      .select('*')
      .eq('status', 'failed')
      .order('created_at', { ascending: false })
      .limit(5);

    const { data: sent, error: sentError } = await supabase
      .from('email_queue')
      .select('*')
      .eq('status', 'sent')
      .order('sent_at', { ascending: false })
      .limit(5);

    console.log(`   Pending emails: ${pending?.length || 0}`);
    console.log(`   Failed emails: ${failed?.length || 0}`);
    console.log(`   Recently sent: ${sent?.length || 0}`);

    if (pending && pending.length > 0) {
      console.log('\n   📧 Pending Emails:');
      pending.forEach((email, i) => {
        console.log(`   ${i + 1}. ${email.email_type} to ${email.recipient_email}`);
        console.log(`      Created: ${email.created_at}`);
        console.log(`      Retries: ${email.retry_count}/${email.max_retries}`);
      });
    }

    if (failed && failed.length > 0) {
      console.log('\n   ❌ Failed Emails:');
      failed.forEach((email, i) => {
        console.log(`   ${i + 1}. ${email.email_type} to ${email.recipient_email}`);
        console.log(`      Error: ${email.last_error}`);
        console.log(`      Failed at: ${email.failed_at}`);
      });
    }
  } catch (err) {
    console.log(`   ❌ Error checking queue: ${err.message}`);
  }

  // 4. Check for recent orders without emails
  console.log('\n4. Recent Orders:');
  try {
    const { data: orders, error } = await supabase
      .from('orders')
      .select('id, display_order_id, payment_status, created_at')
      .eq('payment_status', 'paid')
      .order('created_at', { ascending: false })
      .limit(5);

    if (orders && orders.length > 0) {
      console.log(`   Found ${orders.length} paid orders:`);
      for (const order of orders) {
        console.log(`   - Order #${order.display_order_id || order.id.substring(0, 8)}`);
        console.log(`     Created: ${order.created_at}`);
        
        // Check if emails were sent for this order
        const { data: emails } = await supabase
          .from('email_queue')
          .select('email_type, status')
          .eq('related_order_id', order.id);

        if (emails && emails.length > 0) {
          console.log(`     Emails: ${emails.map(e => `${e.email_type}(${e.status})`).join(', ')}`);
        } else {
          console.log('     ❌ NO EMAILS FOUND!');
        }
      }
    } else {
      console.log('   No paid orders found');
    }
  } catch (err) {
    console.log(`   ❌ Error checking orders: ${err.message}`);
  }

  // 5. Check active admins
  console.log('\n5. Active Administrators:');
  try {
    const { data: admins, error } = await supabase
      .from('users')
      .select('id, email, name, role, is_active')
      .eq('role', 'admin')
      .eq('is_active', true);

    if (admins && admins.length > 0) {
      console.log(`   Found ${admins.length} active admin(s):`);
      admins.forEach(admin => {
        console.log(`   - ${admin.name || 'No name'} <${admin.email}>`);
      });
    } else {
      console.log('   ❌ No active admins found!');
    }
  } catch (err) {
    console.log(`   ❌ Error checking admins: ${err.message}`);
  }

  console.log('\n✅ Diagnostic complete!\n');
  console.log('📋 Next Steps:');
  console.log('   1. If SMTP config is missing, update backend/.env');
  console.log('   2. If emails are pending, make sure the backend server is running');
  console.log('   3. If emails failed, check the error messages above');
  console.log('   4. Check Supabase Edge Function logs: supabase functions logs razorpay-webhook');
  console.log('   5. Verify BACKEND_URL in supabase/.env matches your deployed backend\n');
}

checkEmailSystem()
  .then(() => process.exit(0))
  .catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
