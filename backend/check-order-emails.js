/**
 * Check Order Emails - See which orders have emails sent
 */

import dotenv from 'dotenv';
import { createClient } from '@supabase/supabase-js';

dotenv.config();

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

console.log('📧 Checking Order Emails\n');
console.log('=' .repeat(70));

// Get all orders
console.log('\n📦 Recent Orders:');
const { data: orders, error: ordersError } = await supabase
  .from('orders')
  .select('id, display_order_id, guest_email, guest_name, payment_status, order_status, total_amount, created_at')
  .order('created_at', { ascending: false })
  .limit(10);

if (ordersError) {
  console.error('❌ Error fetching orders:', ordersError.message);
  process.exit(1);
}

if (orders.length === 0) {
  console.log('   📭 No orders found');
} else {
  for (const order of orders) {
    console.log(`\n   Order ID: ${order.id}`);
    console.log(`   Display ID: ${order.display_order_id || 'N/A'}`);
    console.log(`   Customer: ${order.guest_name} (${order.guest_email})`);
    console.log(`   Amount: ₹${order.total_amount}`);
    console.log(`   Payment: ${order.payment_status}`);
    console.log(`   Status: ${order.order_status}`);
    console.log(`   Created: ${new Date(order.created_at).toLocaleString()}`);
    
    // Check emails for this order
    const { data: emails, error: emailsError } = await supabase
      .from('email_queue')
      .select('*')
      .eq('related_order_id', order.id)
      .order('created_at', { ascending: true });
    
    if (emailsError) {
      console.log(`   ⚠️  Error checking emails: ${emailsError.message}`);
    } else if (emails.length === 0) {
      console.log(`   📭 No emails queued/sent for this order`);
    } else {
      console.log(`   📧 Emails (${emails.length} total):`);
      
      const sent = emails.filter(e => e.status === 'sent');
      const pending = emails.filter(e => e.status === 'pending');
      const failed = emails.filter(e => e.status === 'failed');
      
      console.log(`      ✅ Sent: ${sent.length}`);
      console.log(`      ⏳ Pending: ${pending.length}`);
      console.log(`      ❌ Failed: ${failed.length}`);
      
      // Show details
      if (sent.length > 0) {
        console.log(`\n      ✅ Sent Emails:`);
        sent.forEach(email => {
          console.log(`         • ${email.email_type} → ${email.recipient_email}`);
          console.log(`           Sent: ${new Date(email.sent_at).toLocaleString()}`);
        });
      }
      
      if (pending.length > 0) {
        console.log(`\n      ⏳ Pending Emails:`);
        pending.forEach(email => {
          console.log(`         • ${email.email_type} → ${email.recipient_email}`);
          console.log(`           Queued: ${new Date(email.created_at).toLocaleString()}`);
        });
      }
      
      if (failed.length > 0) {
        console.log(`\n      ❌ Failed Emails:`);
        failed.forEach(email => {
          console.log(`         • ${email.email_type} → ${email.recipient_email}`);
          console.log(`           Error: ${email.error_message || 'Unknown'}`);
          console.log(`           Retries: ${email.retry_count}`);
        });
      }
    }
    
    console.log(`   ${'-'.repeat(66)}`);
  }
}

// Summary
console.log('\n' + '='.repeat(70));
console.log('📊 SUMMARY\n');

const { data: allEmails } = await supabase
  .from('email_queue')
  .select('status')
  .not('related_order_id', 'is', null);

if (allEmails) {
  const sent = allEmails.filter(e => e.status === 'sent').length;
  const pending = allEmails.filter(e => e.status === 'pending').length;
  const failed = allEmails.filter(e => e.status === 'failed').length;
  
  console.log(`Total Order Emails:`);
  console.log(`  ✅ Sent: ${sent}`);
  console.log(`  ⏳ Pending: ${pending}`);
  console.log(`  ❌ Failed: ${failed}`);
  console.log(`  📊 Total: ${sent + pending + failed}`);
}

console.log('\n' + '='.repeat(70));

process.exit(0);
