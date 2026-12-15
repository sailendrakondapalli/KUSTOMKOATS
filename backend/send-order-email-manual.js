/**
 * Manual script to send order confirmation email for a specific order
 * Usage: node send-order-email-manual.js <order_id>
 */

import dotenv from 'dotenv';
import { supabase } from './config/supabase.js';
import { sendNotification } from './src/services/notificationEngine.js';

dotenv.config();

const orderId = process.argv[2] || 'c618b57f-5cff-4184-8d37-7df01315701b';

async function sendOrderEmail() {
  console.log(`📧 Sending order confirmation email for order: ${orderId}\n`);

  try {
    // Get order details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          *,
          products (*)
        )
      `)
      .eq('id', orderId)
      .single();

    if (orderError) {
      console.error('❌ Error fetching order:', orderError);
      return;
    }

    if (!order) {
      console.error('❌ Order not found');
      return;
    }

    console.log('📦 Order found:');
    console.log(`   ID: ${order.id}`);
    console.log(`   User ID: ${order.user_id || 'Guest'}`);
    console.log(`   Total: ₹${order.total_amount || order.total}`);
    console.log(`   Status: ${order.order_status || order.status}`);
    console.log(`   Payment: ${order.payment_status}\n`);

    // Get user details
    let customerEmail, customerName;
    
    if (order.user_id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, full_name')
        .eq('id', order.user_id)
        .single();
      
      customerEmail = profile?.email;
      customerName = profile?.full_name || 'Customer';
    } else {
      // Guest order
      customerEmail = order.guest_email;
      customerName = order.guest_name || 'Customer';
    }

    if (!customerEmail) {
      console.error('❌ No customer email found for this order');
      return;
    }

    console.log(`👤 Customer: ${customerName} (${customerEmail})\n`);

    // Send notification
    console.log('📨 Sending order confirmation emails...\n');
    
    const result = await sendNotification({
      eventType: 'order_placed',
      orderId: order.id,
      displayOrderId: order.display_order_id || order.id,
      relatedOrderId: order.id,
      relatedUserId: order.user_id,
      
      // Email recipients
      recipients: [
        {
          type: 'customer',
          email: customerEmail,
          name: customerName,
        },
        {
          type: 'business',
          email: process.env.RECEIVER_EMAIL || process.env.SMTP_USER,
          name: 'KUSTOM KOATS',
        },
      ],
      
      // Customer email template data
      customerEmailData: {
        name: customerName,
        email: customerEmail,
        orderId: order.id,
        displayOrderId: order.display_order_id || order.id,
        items: order.order_items || [],
        total: order.total_amount || order.total,
        address: order.shipping_address || {},
      },
      
      // Admin notification
      adminNotification: {
        severity: 'SUCCESS',
        title: 'New Order Received',
        message: `Order from ${customerName} - ₹${order.total_amount || order.total}`,
        actionUrl: `/admin/orders/${order.id}`,
      },
    });

    console.log('✅ Result:', JSON.stringify(result, null, 2));
    
    if (result.customerEmailQueued) {
      console.log('\n✅ Customer email queued successfully');
    }
    if (result.businessEmailQueued) {
      console.log('✅ Business email queued successfully');
    }
    if (result.adminEmailsQueued > 0) {
      console.log(`✅ ${result.adminEmailsQueued} admin email(s) queued successfully`);
    }

    console.log('\n📬 Emails have been queued. The email processor will send them within 1 minute.');
    console.log('   Check the email_queue table to monitor sending status.\n');

  } catch (error) {
    console.error('❌ Error:', error);
  }

  process.exit(0);
}

sendOrderEmail();
