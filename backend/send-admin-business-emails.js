/**
 * Send business and admin notification emails for an order
 */

import dotenv from 'dotenv';
import { supabase } from './config/supabase.js';
import { sendNotification } from './src/services/notificationEngine.js';

dotenv.config();

const orderId = process.argv[2] || '6bf26c7d-253a-4b79-a1ea-a33749f34660';

async function sendEmails() {
  console.log(`📧 Sending business and admin emails for order: ${orderId}\n`);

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

    if (orderError || !order) {
      console.error('❌ Error fetching order:', orderError);
      return;
    }

    console.log('📦 Order found:');
    console.log(`   ID: ${order.id}`);
    console.log(`   Total: ₹${order.total_amount || order.total}`);
    console.log(`   Payment: ${order.payment_status}\n`);

    // Get customer details
    let customerEmail, customerName;
    
    if (order.user_id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email, full_name')
        .eq('id', order.user_id)
        .single();
      
      customerEmail = profile?.email || order.guest_email;
      customerName = profile?.full_name || order.guest_name || 'Customer';
    } else {
      customerEmail = order.guest_email;
      customerName = order.guest_name || 'Customer';
    }

    console.log(`👤 Customer: ${customerName} (${customerEmail})\n`);

    // Send notification using notificationEngine
    console.log('📨 Sending emails to business and admins...\n');
    
    const result = await sendNotification({
      eventType: 'order_placed',
      orderId: order.id,
      displayOrderId: order.display_order_id || order.id,
      relatedOrderId: order.id,
      relatedUserId: order.user_id,
      
      // Email recipients - only business and admins (skip customer)
      recipients: [
        {
          type: 'business',
          email: process.env.RECEIVER_EMAIL || 'orders@kustomkoats.in',
          name: 'KUSTOM KOATS',
        },
      ],
      
      // Admin notification
      adminNotification: {
        severity: 'SUCCESS',
        title: 'New Order Received',
        message: `Order from ${customerName} - ₹${order.total_amount || order.total}`,
        actionUrl: `/admin/orders/${order.id}`,
        metadata: {
          customer_email: customerEmail,
          customer_name: customerName,
          total_amount: order.total_amount || order.total,
          payment_status: order.payment_status,
          order_status: order.order_status || order.status,
        },
      },
      
      // Business email template data  
      businessEmailData: {
        orderId: order.id,
        displayOrderId: order.display_order_id || order.id,
        customerName,
        customerEmail,
        totalAmount: order.total_amount || order.total,
        paymentMethod: order.payment_method || 'razorpay',
        items: order.order_items || [],
        shippingAddress: order.shipping_address || {},
      },
    });

    console.log('\n✅ Result:', JSON.stringify(result, null, 2));
    
    if (result.businessEmailQueued) {
      console.log('\n✅ Business email (orders@kustomkoats.in) queued');
    }
    if (result.adminEmailsQueued > 0) {
      console.log(`✅ ${result.adminEmailsQueued} admin email(s) queued`);
    }
    if (result.adminNotificationCreated) {
      console.log('✅ Admin notification created in dashboard');
    }

    console.log('\n📬 Emails have been queued. Processing them now...\n');
    
    // Process the queue immediately
    const { processEmailQueue } = await import('./src/services/emailQueueProcessor.js');
    await processEmailQueue();
    
    console.log('\n✅ All emails sent!\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }

  process.exit(0);
}

sendEmails();
