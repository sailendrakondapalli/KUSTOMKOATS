/**
 * Send ALL order emails: Customer + Business + All Admins
 * Usage: node send-all-order-emails.js <order_id>
 */

import dotenv from 'dotenv';
import { supabase } from './config/supabase.js';
import { sendEmailQueued } from './src/services/emailServiceEnhanced.js';

dotenv.config();

const orderId = process.argv[2];

if (!orderId) {
  console.error('❌ Please provide an order ID');
  console.log('Usage: node send-all-order-emails.js <order_id>');
  process.exit(1);
}

async function sendAllEmails() {
  console.log(`📧 Sending ALL order emails for: ${orderId}\n`);

  try {
    // Get order details
    const { data: order, error: orderError } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          *,
          products (name, sku)
        )
      `)
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      console.error('❌ Order not found:', orderError?.message);
      process.exit(1);
    }

    // Get customer details
    let customerEmail = order.guest_email;
    let customerName = order.guest_name || 'Customer';
    
    if (!customerEmail && order.user_id) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('email')
        .eq('id', order.user_id)
        .single();
      customerEmail = profile?.email;
    }

    if (!customerEmail) {
      console.error('❌ No customer email found for this order');
      process.exit(1);
    }

    console.log('📦 Order:', order.display_order_id || order.id);
    console.log('💰 Total: ₹' + (order.total_amount || order.total));
    console.log('👤 Customer:', customerName, `(${customerEmail})\n`);

    // Format items for email
    const itemsHtml = (order.order_items || []).map(item => `
      <tr>
        <td style="padding: 12px; border-bottom: 1px solid #eee;">${item.products?.name || 'Product'}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: center;">${item.quantity}</td>
        <td style="padding: 12px; border-bottom: 1px solid #eee; text-align: right;">₹${item.price}</td>
      </tr>
    `).join('');

    // 1. CUSTOMER EMAIL
    console.log('📨 1/3 Sending to customer...');
    
    const customerEmailHtml = `
      <h2 style="color: #CA2A31; margin: 0 0 20px 0;">Order Confirmed!</h2>
      
      <p>Hi ${customerName},</p>
      <p>Thank you for your order! We're preparing it for shipment.</p>
      
      <p><strong>Order #${order.display_order_id || order.id}</strong></p>
      
      <h3 style="margin: 24px 0 12px 0;">Order Items:</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background: #f5f5f5;">
            <th style="padding: 12px; text-align: left;">Product</th>
            <th style="padding: 12px; text-align: center;">Qty</th>
            <th style="padding: 12px; text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>
      
      <table style="width: 100%; margin-top: 20px;">
        <tr>
          <td style="padding: 8px 0; text-align: right;"><strong>Total:</strong></td>
          <td style="padding: 8px 0 8px 20px; text-align: right;"><strong style="font-size: 18px;">₹${order.total_amount || order.total}</strong></td>
        </tr>
      </table>
      
      <p style="margin-top: 24px;">We'll notify you when your order ships!</p>
    `;

    await sendEmailQueued({
      to: customerEmail,
      recipientName: customerName,
      emailType: 'order_confirmation',
      subject: `Order Confirmed #${order.display_order_id || order.id} — KUSTOM KOATS`,
      html: customerEmailHtml,
      relatedOrderId: order.id,
      relatedUserId: order.user_id,
      priority: 1,
    });
    console.log(`   ✅ ${customerEmail}\n`);

    // 2. BUSINESS EMAIL
    console.log('📨 2/3 Sending to business...');
    
    const businessEmailHtml = `
      <h2 style="color: #CA2A31; margin: 0 0 20px 0;">New Order Received!</h2>
      
      <p><strong>Order #${order.display_order_id || order.id}</strong></p>
      
      <table style="width: 100%; margin: 20px 0;">
        <tr><td style="padding: 8px 0;"><strong>Customer:</strong></td><td>${customerName}</td></tr>
        <tr><td style="padding: 8px 0;"><strong>Email:</strong></td><td>${customerEmail}</td></tr>
        <tr><td style="padding: 8px 0;"><strong>Payment:</strong></td><td>${order.payment_method || 'razorpay'}</td></tr>
        <tr><td style="padding: 8px 0;"><strong>Total:</strong></td><td><strong>₹${order.total_amount || order.total}</strong></td></tr>
      </table>
      
      <h3 style="margin: 24px 0 12px 0;">Order Items:</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <thead>
          <tr style="background: #f5f5f5;">
            <th style="padding: 12px; text-align: left;">Product</th>
            <th style="padding: 12px; text-align: center;">Qty</th>
            <th style="padding: 12px; text-align: right;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemsHtml}
        </tbody>
      </table>
      
      <p style="margin-top: 24px;"><a href="https://www.kustomkoats.in/admin/orders/${order.id}" style="background: #CA2A31; color: white; padding: 12px 24px; text-decoration: none; border-radius: 4px; display: inline-block;">View Order Details →</a></p>
    `;

    await sendEmailQueued({
      to: 'orders@kustomkoats.in',
      recipientName: 'KUSTOM KOATS',
      emailType: 'order_notification_business',
      subject: `New Order #${order.display_order_id || order.id} — ₹${order.total_amount || order.total}`,
      html: businessEmailHtml,
      relatedOrderId: order.id,
      relatedUserId: order.user_id,
      priority: 1,
    });
    console.log('   ✅ orders@kustomkoats.in\n');

    // 3. ADMIN EMAILS
    console.log('📨 3/3 Sending to admins...');
    
    const { data: admins } = await supabase
      .from('users')
      .select('id, email')
      .eq('role', 'admin');

    if (admins && admins.length > 0) {
      for (const admin of admins) {
        if (admin.email) {
          await sendEmailQueued({
            to: admin.email,
            recipientName: 'Admin',
            emailType: 'new_order_admin',
            subject: `New Order #${order.display_order_id || order.id} — ₹${order.total_amount || order.total}`,
            html: businessEmailHtml,
            relatedOrderId: order.id,
            relatedUserId: order.user_id,
            priority: 1,
          });
          console.log(`   ✅ ${admin.email}`);
        }
      }
    }

    console.log('\n📬 Processing queue...\n');
    
    // Process the queue
    const { processEmailQueue } = await import('./src/services/emailQueueProcessor.js');
    await processEmailQueue();
    
    console.log('\n🎉 All emails sent successfully!\n');
    console.log('Recipients:');
    console.log(`  • Customer: ${customerEmail}`);
    console.log(`  • Business: orders@kustomkoats.in`);
    console.log(`  • Admins: ${admins?.length || 0} users\n`);

  } catch (error) {
    console.error('❌ Error:', error.message);
    process.exit(1);
  }

  process.exit(0);
}

sendAllEmails();
