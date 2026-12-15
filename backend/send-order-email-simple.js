/**
 * Simple script to send order confirmation email
 */

import dotenv from 'dotenv';
import { supabase } from './config/supabase.js';
import { sendOrderConfirmationEmail } from './src/services/emailServiceEnhanced.js';

dotenv.config();

const orderId = process.argv[2] || 'c618b57f-5cff-4184-8d37-7df01315701b';

async function sendEmail() {
  console.log(`📧 Sending order confirmation email for order: ${orderId}\n`);

  try {
    // Get order details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          *,
          products (
            id,
            name,
            sku
          )
        )
      `)
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      console.error('❌ Error fetching order:', orderError);
      return;
    }

    console.log('📦 Order found:');
    console.log(`   ID: ${order.id}`);
    console.log(`   Total: ₹${order.total_amount || order.total}`);
    console.log(`   Payment: ${order.payment_status}\n`);

    // Get user details
    let customerEmail, customerName;
    
    if (order.user_id) {
      // Try profiles table first
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, full_name')
        .eq('id', order.user_id)
        .single();
      
      if (profile?.email) {
        customerEmail = profile.email;
        customerName = profile.full_name || 'Customer';
      } else {
        // Fallback to auth.users
        const { data: authUser } = await supabase.auth.admin.getUserById(order.user_id);
        if (authUser?.user?.email) {
          customerEmail = authUser.user.email;
          customerName = authUser.user.user_metadata?.full_name || 'Customer';
        }
      }
    }
    
    // If still no email, check guest_email
    if (!customerEmail && order.guest_email) {
      customerEmail = order.guest_email;
      customerName = order.guest_name || 'Customer';
    }

    if (!customerEmail) {
      console.error('❌ No customer email found');
      return;
    }

    console.log(`👤 Customer: ${customerName} (${customerEmail})\n`);
    console.log('📨 Sending email...\n');

    // Send email
    const result = await sendOrderConfirmationEmail({
      name: customerName,
      email: customerEmail,
      orderId: order.id,
      displayOrderId: order.display_order_id || order.id,
      items: order.order_items || [],
      total: order.total_amount || order.total,
      address: order.shipping_address || {},
      relatedOrderId: order.id,
      relatedUserId: order.user_id,
    });

    if (result.success) {
      console.log('✅ Email queued successfully!');
      console.log(`   Queue ID: ${result.queueId}`);
      console.log('\n📬 The email will be sent within 1 minute by the email processor.');
    } else {
      console.error('❌ Failed to queue email:', result.error);
    }

  } catch (error) {
    console.error('❌ Error:', error.message);
  }

  process.exit(0);
}

sendEmail();
