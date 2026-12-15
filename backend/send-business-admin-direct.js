/**
 * Direct approach to send business and admin emails
 */

import dotenv from 'dotenv';
import { supabase } from './config/supabase.js';
import { sendEmailQueued } from './src/services/emailServiceEnhanced.js';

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
          products (name, sku)
        )
      `)
      .eq('id', orderId)
      .single();

    if (orderError || !order) {
      console.error('❌ Error fetching order:', orderError);
      return;
    }

    // Get customer details
    let customerEmail = order.guest_email;
    let customerName = order.guest_name || 'Customer';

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

    // 1. Send to business email (orders@kustomkoats.in)
    console.log('📨 Sending to business email...');
    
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

    const businessResult = await sendEmailQueued({
      to: 'orders@kustomkoats.in',
      recipientName: 'KUSTOM KOATS',
      emailType: 'order_notification_business',
      subject: `New Order #${order.display_order_id || order.id} — ₹${order.total_amount || order.total}`,
      html: businessEmailHtml,
      relatedOrderId: order.id,
      relatedUserId: order.user_id,
      priority: 1,
    });

    if (businessResult.success) {
      console.log('✅ Business email queued\n');
    }

    // 2. Send to all active admins
    console.log('📨 Sending to admin users...');
    
    const { data: admins } = await supabase
      .from('users')
      .select('id, email')
      .eq('role', 'admin');

    if (admins && admins.length > 0) {
      console.log(`Found ${admins.length} admin(s)\n`);
      
      for (const admin of admins) {
        if (admin.email) {
          const adminResult = await sendEmailQueued({
            to: admin.email,
            recipientName: 'Admin',
            emailType: 'new_order_admin',
            subject: `New Order #${order.display_order_id || order.id} — ₹${order.total_amount || order.total}`,
            html: businessEmailHtml,
            relatedOrderId: order.id,
            relatedUserId: order.user_id,
            priority: 1,
          });
          
          if (adminResult.success) {
            console.log(`✅ Email queued for ${admin.email}`);
          }
        }
      }
    }

    console.log('\n📬 Processing queue...\n');
    
    // Process the queue
    const { processEmailQueue } = await import('./src/services/emailQueueProcessor.js');
    await processEmailQueue();
    
    console.log('\n✅ All emails sent!');
    console.log('Check orders@kustomkoats.in and admin inboxes.\n');

  } catch (error) {
    console.error('❌ Error:', error.message);
    console.error(error.stack);
  }

  process.exit(0);
}

sendEmails();
