import { sendEmailQueued, emailTemplate } from './emailServiceEnhanced.js';
import { escapeHtml, formatCurrency } from '../utils/helpers.js';
import { generateOrderEmailIdempotencyKey } from './emailQueueService.js';

/**
 * Order Email Service
 * Handles all order-related email notifications
 */

/**
 * Send order confirmation email to customer
 */
export async function sendOrderConfirmationEmail({
  orderId,
  displayOrderId,
  customerEmail,
  customerName,
  userId = null,
  items = [],
  subtotal,
  discountAmount = 0,
  shippingCharges = 0,
  totalAmount,
  shippingAddress = null,
  paymentMethod = 'razorpay',
  paymentStatus = 'paid',
  trackingUrl = null,
}) {
  const safeName = escapeHtml(customerName);
  const safeOrderId = escapeHtml(displayOrderId || orderId);

  // Build items table
  const itemRows = (items || []).map(item => {
    const itemName = escapeHtml(item.name || item.product_name || 'Product');
    const qty = parseInt(item.quantity) || 1;
    const price = parseFloat(item.price) || 0;
    const itemTotal = qty * price;

    return `
      <tr>
        <td style="padding: 12px 16px; border-bottom: 1px solid #e0e0e0;">
          <div style="font-size: 14px; color: #000; font-weight: 600;">${itemName}</div>
          ${item.sku ? `<div style="font-size: 12px; color: #999; margin-top: 4px;">SKU: ${escapeHtml(item.sku)}</div>` : ''}
        </td>
        <td style="padding: 12px 16px; border-bottom: 1px solid #e0e0e0; text-align: center; color: #666; font-size: 14px;">
          ×${qty}
        </td>
        <td style="padding: 12px 16px; border-bottom: 1px solid #e0e0e0; text-align: right; color: #000; font-size: 14px; font-weight: 600;">
          ${formatCurrency(itemTotal)}
        </td>
      </tr>
    `;
  }).join('');

  // Build address HTML
  let addressHtml = '';
  if (shippingAddress) {
    if (typeof shippingAddress === 'string') {
      addressHtml = escapeHtml(shippingAddress);
    } else {
      const parts = [
        shippingAddress.address,
        shippingAddress.city,
        shippingAddress.state,
        shippingAddress.pincode,
      ].filter(Boolean).map(escapeHtml);
      addressHtml = parts.join(', ');
    }
  }

  const content = `
    <div style="text-align: center; margin-bottom: 32px;">
      <div style="display: inline-block; background: #dcfce7; padding: 12px 24px; border-radius: 50px; margin-bottom: 16px;">
        <span style="font-size: 32px;">✓</span>
      </div>
      <h2 style="margin: 0 0 8px 0; color: #000; font-size: 28px; font-weight: 700;">Order Confirmed!</h2>
      <p style="margin: 0; color: #666; font-size: 16px;">Thank you for your purchase, ${safeName}</p>
    </div>

    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 32px; text-align: center;">
      <p style="margin: 0 0 4px 0; color: #666; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px;">Order Number</p>
      <p style="margin: 0; color: #CA2A31; font-size: 24px; font-weight: 700;">#${safeOrderId}</p>
      <p style="margin: 12px 0 0 0; color: #666; font-size: 13px;">
        Payment: <strong style="color: #000;">${paymentStatus === 'paid' ? 'Completed' : 'Pending'}</strong>
      </p>
    </div>

    <div style="margin-bottom: 32px;">
      <h3 style="margin: 0 0 16px 0; color: #000; font-size: 18px; font-weight: 600;">Order Summary</h3>
      <table role="presentation" style="width: 100%; border-collapse: collapse; background: #ffffff; border: 1px solid #e0e0e0; border-radius: 8px; overflow: hidden;">
        <thead>
          <tr style="background: #f8f9fa;">
            <th style="padding: 12px 16px; text-align: left; font-size: 12px; color: #666; text-transform: uppercase; font-weight: 600;">Product</th>
            <th style="padding: 12px 16px; text-align: center; font-size: 12px; color: #666; text-transform: uppercase; font-weight: 600;">Qty</th>
            <th style="padding: 12px 16px; text-align: right; font-size: 12px; color: #666; text-transform: uppercase; font-weight: 600;">Price</th>
          </tr>
        </thead>
        <tbody>
          ${itemRows}
        </tbody>
        <tfoot>
          <tr>
            <td colspan="2" style="padding: 12px 16px; text-align: right; color: #666; font-size: 14px;">Subtotal:</td>
            <td style="padding: 12px 16px; text-align: right; color: #000; font-size: 14px; font-weight: 600;">${formatCurrency(subtotal)}</td>
          </tr>
          ${discountAmount > 0 ? `
          <tr>
            <td colspan="2" style="padding: 12px 16px; text-align: right; color: #16a34a; font-size: 14px;">Discount:</td>
            <td style="padding: 12px 16px; text-align: right; color: #16a34a; font-size: 14px; font-weight: 600;">-${formatCurrency(discountAmount)}</td>
          </tr>
          ` : ''}
          ${shippingCharges > 0 ? `
          <tr>
            <td colspan="2" style="padding: 12px 16px; text-align: right; color: #666; font-size: 14px;">Shipping:</td>
            <td style="padding: 12px 16px; text-align: right; color: #000; font-size: 14px; font-weight: 600;">${formatCurrency(shippingCharges)}</td>
          </tr>
          ` : ''}
          <tr style="background: #f8f9fa;">
            <td colspan="2" style="padding: 16px; text-align: right; color: #000; font-size: 16px; font-weight: 700;">Total:</td>
            <td style="padding: 16px; text-align: right; color: #CA2A31; font-size: 18px; font-weight: 700;">${formatCurrency(totalAmount)}</td>
          </tr>
        </tfoot>
      </table>
    </div>

    ${addressHtml ? `
    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #CA2A31; margin-bottom: 32px;">
      <h3 style="margin: 0 0 12px 0; color: #000; font-size: 16px; font-weight: 600;">Shipping Address</h3>
      <p style="margin: 0; color: #555; font-size: 14px; line-height: 1.6;">${addressHtml}</p>
    </div>
    ` : ''}

    <div style="background: #fff3cd; padding: 20px; border-radius: 8px; margin-bottom: 32px; border: 1px solid #ffeaa7;">
      <h3 style="margin: 0 0 12px 0; color: #856404; font-size: 16px; font-weight: 600;">What happens next?</h3>
      <ul style="margin: 0; padding: 0 0 0 20px; color: #856404; font-size: 14px; line-height: 1.8;">
        <li>Your order is being processed</li>
        <li>We'll send you a shipping confirmation with tracking details</li>
        <li>Estimated delivery: 3-5 business days</li>
      </ul>
    </div>

    ${trackingUrl ? `
    <div style="text-align: center; margin: 32px 0;">
      <a href="${trackingUrl}" style="display: inline-block; padding: 14px 36px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
        Track Your Order
      </a>
    </div>
    ` : ''}

    <div style="text-align: center; margin-top: 32px; padding-top: 32px; border-top: 1px solid #e0e0e0;">
      <p style="margin: 0 0 16px 0; color: #666; font-size: 14px;">Need help with your order?</p>
      <a href="mailto:${process.env.SMTP_USER || 'orders@kustomkoats.in'}" style="color: #CA2A31; text-decoration: none; font-weight: 600; font-size: 14px;">
        Contact Support
      </a>
    </div>
  `;

  const html = emailTemplate(content, 'Order Confirmation');

  const idempotencyKey = generateOrderEmailIdempotencyKey('order_confirmation', orderId);

  return sendEmailQueued({
    to: customerEmail,
    recipientName: customerName,
    emailType: 'order_confirmation',
    subject: `Order Confirmed #${safeOrderId} — KUSTOM KOATS`,
    html,
    relatedOrderId: orderId,
    relatedUserId: userId,
    priority: 2, // High priority
    idempotencyKey,
    metadata: {
      orderId,
      displayOrderId: safeOrderId,
      totalAmount,
      paymentStatus,
      itemCount: items.length,
    },
  });
}

/**
 * Send order confirmation to admin
 */
export async function sendOrderAdminNotification({
  orderId,
  displayOrderId,
  customerEmail,
  customerName,
  items = [],
  totalAmount,
  paymentMethod,
  paymentStatus,
  shippingAddress,
}) {
  const safeName = escapeHtml(customerName);
  const safeEmail = escapeHtml(customerEmail);
  const safeOrderId = escapeHtml(displayOrderId || orderId);

  const itemsList = items.map(item => {
    const itemName = escapeHtml(item.name || item.product_name || 'Product');
    const qty = parseInt(item.quantity) || 1;
    const price = parseFloat(item.price) || 0;
    return `<li style="margin-bottom: 8px;">${itemName} × ${qty} - ${formatCurrency(price * qty)}</li>`;
  }).join('');

  let addressHtml = 'Not provided';
  if (shippingAddress) {
    if (typeof shippingAddress === 'string') {
      addressHtml = escapeHtml(shippingAddress);
    } else {
      const parts = [
        shippingAddress.address,
        shippingAddress.city,
        shippingAddress.state,
        shippingAddress.pincode,
      ].filter(Boolean).map(escapeHtml);
      addressHtml = parts.join(', ');
    }
  }

  const content = `
    <div style="background: #dcfce7; padding: 20px; border-radius: 6px; border-left: 4px solid #16a34a; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; color: #16a34a; font-size: 20px;">🛒 New Order Received!</h2>
      <p style="margin: 0; color: #166534; font-size: 14px;">Order #${safeOrderId}</p>
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px; width: 150px;">Order ID:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px; font-weight: 700;">#${safeOrderId}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Customer:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px; font-weight: 600;">${safeName}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Email:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; font-size: 14px;">
          <a href="mailto:${safeEmail}" style="color: #CA2A31; text-decoration: none;">${safeEmail}</a>
        </td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Total Amount:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #CA2A31; font-size: 16px; font-weight: 700;">${formatCurrency(totalAmount)}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Payment:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px;">
          ${escapeHtml(paymentMethod)} - <strong>${paymentStatus === 'paid' ? '✓ Paid' : '⏳ Pending'}</strong>
        </td>
      </tr>
    </table>

    <div style="margin-bottom: 24px;">
      <h3 style="margin: 0 0 12px 0; color: #000; font-size: 16px; font-weight: 600;">Order Items:</h3>
      <ul style="margin: 0; padding: 0 0 0 20px; color: #555; font-size: 14px; line-height: 1.8;">
        ${itemsList}
      </ul>
    </div>

    <div style="background: #f8f9fa; padding: 16px; border-radius: 6px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 8px 0; color: #000; font-size: 14px; font-weight: 600;">Shipping Address:</h3>
      <p style="margin: 0; color: #555; font-size: 14px; line-height: 1.6;">${addressHtml}</p>
    </div>

    <div style="text-align: center; margin-top: 32px; padding-top: 24px; border-top: 1px solid #e0e0e0;">
      <a href="https://www.kustomkoats.in/admin/orders/${orderId}" style="display: inline-block; padding: 12px 32px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
        View Order in Dashboard
      </a>
    </div>
  `;

  const html = emailTemplate(content, 'New Order Notification');

  const idempotencyKey = generateOrderEmailIdempotencyKey('order_admin', orderId);

  return sendEmailQueued({
    to: process.env.RECEIVER_EMAIL || process.env.SMTP_USER,
    recipientName: 'Admin',
    emailType: 'order_admin_notification',
    subject: `🛒 New Order #${safeOrderId} — ${formatCurrency(totalAmount)}`,
    html,
    relatedOrderId: orderId,
    priority: 2,
    idempotencyKey,
    metadata: {
      orderId,
      displayOrderId: safeOrderId,
      customerName,
      customerEmail,
      totalAmount,
    },
  });
}

/**
 * Send order status update email
 */
export async function sendOrderStatusEmail({
  orderId,
  displayOrderId,
  customerEmail,
  customerName,
  userId = null,
  orderStatus,
  previousStatus = null,
  trackingNumber = null,
  trackingUrl = null,
  courierName = null,
  totalAmount = null,
  estimatedDelivery = null,
  cancellationReason = null,
}) {
  const safeName = escapeHtml(customerName);
  const safeOrderId = escapeHtml(displayOrderId || orderId);
  const safeStatus = escapeHtml(orderStatus);

  // Status-specific content
  let statusIcon = '📦';
  let statusTitle = 'Order Update';
  let statusColor = '#CA2A31';
  let statusMessage = '';

  switch (orderStatus.toLowerCase()) {
    case 'confirmed':
      statusIcon = '✓';
      statusTitle = 'Order Confirmed';
      statusColor = '#16a34a';
      statusMessage = 'Your order has been confirmed and is being prepared for shipment.';
      break;
    case 'processing':
      statusIcon = '⚙️';
      statusTitle = 'Order Processing';
      statusColor = '#2563eb';
      statusMessage = 'Your order is currently being processed and will ship soon.';
      break;
    case 'shipped':
      statusIcon = '🚚';
      statusTitle = 'Order Shipped';
      statusColor = '#7c3aed';
      statusMessage = 'Great news! Your order is on its way.';
      break;
    case 'delivered':
      statusIcon = '✓';
      statusTitle = 'Order Delivered';
      statusColor = '#16a34a';
      statusMessage = 'Your order has been successfully delivered!';
      break;
    case 'cancelled':
      statusIcon = '✕';
      statusTitle = 'Order Cancelled';
      statusColor = '#dc2626';
      statusMessage = 'Your order has been cancelled.';
      break;
    case 'refunded':
      statusIcon = '↩️';
      statusTitle = 'Order Refunded';
      statusColor = '#ea580c';
      statusMessage = 'Your refund has been processed successfully.';
      break;
  }

  const content = `
    <div style="text-align: center; margin-bottom: 32px;">
      <div style="display: inline-block; background: ${statusColor}15; padding: 12px 24px; border-radius: 50px; margin-bottom: 16px;">
        <span style="font-size: 32px;">${statusIcon}</span>
      </div>
      <h2 style="margin: 0 0 8px 0; color: ${statusColor}; font-size: 28px; font-weight: 700;">${statusTitle}</h2>
      <p style="margin: 0; color: #666; font-size: 16px;">Order #${safeOrderId}</p>
    </div>

    <div style="background: #f8f9fa; padding: 24px; border-radius: 8px; margin-bottom: 32px; text-align: center;">
      <p style="margin: 0 0 4px 0; color: #666; font-size: 14px;">Hi ${safeName},</p>
      <p style="margin: 0; color: #000; font-size: 16px; line-height: 1.6;">${statusMessage}</p>
    </div>

    ${trackingNumber && orderStatus.toLowerCase() === 'shipped' ? `
    <div style="background: #dcfce7; padding: 20px; border-radius: 8px; margin-bottom: 32px; border: 1px solid #86efac;">
      <h3 style="margin: 0 0 12px 0; color: #166534; font-size: 16px; font-weight: 600;">📦 Tracking Information</h3>
      <table style="width: 100%; border-collapse: collapse;">
        ${courierName ? `
        <tr>
          <td style="padding: 8px 0; color: #166534; font-size: 14px; width: 140px;">Courier:</td>
          <td style="padding: 8px 0; color: #000; font-size: 14px; font-weight: 600;">${escapeHtml(courierName)}</td>
        </tr>
        ` : ''}
        <tr>
          <td style="padding: 8px 0; color: #166534; font-size: 14px;">Tracking Number:</td>
          <td style="padding: 8px 0; color: #000; font-size: 14px; font-weight: 700;">${escapeHtml(trackingNumber)}</td>
        </tr>
        ${estimatedDelivery ? `
        <tr>
          <td style="padding: 8px 0; color: #166534; font-size: 14px;">Est. Delivery:</td>
          <td style="padding: 8px 0; color: #000; font-size: 14px; font-weight: 600;">${escapeHtml(estimatedDelivery)}</td>
        </tr>
        ` : ''}
      </table>
      ${trackingUrl ? `
      <div style="text-align: center; margin-top: 20px;">
        <a href="${trackingUrl}" style="display: inline-block; padding: 12px 32px; background: #16a34a; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
          Track Your Shipment
        </a>
      </div>
      ` : ''}
    </div>
    ` : ''}

    ${cancellationReason ? `
    <div style="background: #fee2e2; padding: 20px; border-radius: 8px; margin-bottom: 32px; border: 1px solid #fecaca;">
      <h3 style="margin: 0 0 12px 0; color: #991b1b; font-size: 16px; font-weight: 600;">Cancellation Reason:</h3>
      <p style="margin: 0; color: #991b1b; font-size: 14px; line-height: 1.6;">${escapeHtml(cancellationReason)}</p>
    </div>
    ` : ''}

    ${orderStatus.toLowerCase() === 'delivered' ? `
    <div style="text-align: center; margin: 32px 0;">
      <p style="margin: 0 0 16px 0; color: #666; font-size: 14px;">We hope you love your KUSTOM KOATS products!</p>
      <a href="https://www.kustomkoats.in/products" style="display: inline-block; padding: 12px 32px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
        Shop More Products
      </a>
    </div>
    ` : ''}

    <div style="text-align: center; margin-top: 32px; padding-top: 32px; border-top: 1px solid #e0e0e0;">
      <p style="margin: 0 0 8px 0; color: #666; font-size: 14px;">Questions about your order?</p>
      <a href="mailto:${process.env.SMTP_USER || 'orders@kustomkoats.in'}" style="color: #CA2A31; text-decoration: none; font-weight: 600; font-size: 14px;">
        Contact Support
      </a>
    </div>
  `;

  const html = emailTemplate(content, `Order ${statusTitle}`);

  const idempotencyKey = generateOrderEmailIdempotencyKey('order_status', orderId, orderStatus);

  return sendEmailQueued({
    to: customerEmail,
    recipientName: customerName,
    emailType: 'order_status_update',
    subject: `${statusTitle} #${safeOrderId} — KUSTOM KOATS`,
    html,
    relatedOrderId: orderId,
    relatedUserId: userId,
    priority: orderStatus.toLowerCase() === 'shipped' ? 2 : 4,
    idempotencyKey,
    metadata: {
      orderId,
      displayOrderId: safeOrderId,
      orderStatus,
      previousStatus,
      trackingNumber,
      courierName,
    },
  });
}
