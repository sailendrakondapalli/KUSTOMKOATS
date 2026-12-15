/**
 * Script to send emails for existing paid orders that didn't receive notifications
 * Run this after fixing the email system to catch up on missed notifications
 */

import dotenv from 'dotenv';
import { supabase } from './config/supabase.js';
import { handlePaymentSuccess } from './src/services/paymentEmailTrigger.js';

dotenv.config();

async function sendMissingEmails() {
  console.log('📧 Sending missing email notifications for paid orders...\n');

  try {
    // Get all paid orders
    const { data: orders, error } = await supabase
      .from('orders')
      .select('id, display_order_id, user_id, payment_status, created_at')
      .eq('payment_status', 'paid')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('❌ Error fetching orders:', error);
      return;
    }

    if (!orders || orders.length === 0) {
      console.log('No paid orders found.');
      return;
    }

    console.log(`Found ${orders.length} paid orders. Checking for missing emails...\n`);

    let processed = 0;
    let skipped = 0;
    let errors = 0;

    for (const order of orders) {
      // Check if emails were already sent for this order
      const { data: existingEmails } = await supabase
        .from('email_queue')
        .select('id')
        .eq('related_order_id', order.id);

      if (existingEmails && existingEmails.length > 0) {
        console.log(`⏭️  Order #${order.display_order_id || order.id.substring(0, 8)} - emails already sent (${existingEmails.length})`);
        skipped++;
        continue;
      }

      // Send emails for this order
      console.log(`📨 Processing Order #${order.display_order_id || order.id.substring(0, 8)}...`);
      
      try {
        const result = await handlePaymentSuccess({
          orderId: order.id,
          userId: order.user_id
        });

        if (result.success) {
          console.log(`   ✅ Emails queued successfully`);
          processed++;
        } else {
          console.log(`   ❌ Failed: ${result.error}`);
          errors++;
        }
      } catch (err) {
        console.log(`   ❌ Error: ${err.message}`);
        errors++;
      }

      // Small delay to avoid overwhelming the system
      await new Promise(resolve => setTimeout(resolve, 500));
    }

    console.log('\n' + '='.repeat(50));
    console.log('📊 Summary:');
    console.log(`   Total orders: ${orders.length}`);
    console.log(`   Processed: ${processed}`);
    console.log(`   Skipped (already sent): ${skipped}`);
    console.log(`   Errors: ${errors}`);
    console.log('='.repeat(50) + '\n');

    if (processed > 0) {
      console.log('✅ Emails have been queued. The email processor will send them shortly.');
      console.log('   Check the email_queue table to monitor sending status.\n');
    }

  } catch (err) {
    console.error('Fatal error:', err);
    process.exit(1);
  }
}

sendMissingEmails()
  .then(() => {
    console.log('✅ Done!');
    process.exit(0);
  })
  .catch(err => {
    console.error('Fatal error:', err);
    process.exit(1);
  });
