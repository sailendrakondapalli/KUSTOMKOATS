import nodemailer from 'nodemailer';
import { queueEmail, generateOrderEmailIdempotencyKey } from './emailQueueService.js';
import { escapeHtml } from '../utils/helpers.js';

// ============================================
// SMTP CONFIGURATION
// ============================================

let transporter = null;
let smtpVerified = false;

/**
 * Create and verify SMTP transporter
 * @returns {Promise<Object>} Nodemailer transporter
 */
async function createTransporter() {
  if (transporter && smtpVerified) {
    return transporter;
  }

  if (!process.env.SMTP_HOST || !process.env.SMTP_USER || !process.env.SMTP_PASS) {
    throw new Error('SMTP configuration is incomplete');
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: parseInt(process.env.SMTP_PORT) || 465,
    secure: true, // SSL on port 465
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
    connectionTimeout: 10000, // 10 seconds
    greetingTimeout: 10000,
    socketTimeout: 15000,
  });

  // Verify SMTP connection
  try {
    await transporter.verify();
    smtpVerified = true;
    console.log('✅ SMTP connection verified');
  } catch (error) {
    console.error('❌ SMTP verification failed:', error.message);
    transporter = null;
    smtpVerified = false;
    throw new Error(`SMTP verification failed: ${error.message}`);
  }

  return transporter;
}

/**
 * Verify SMTP connection (for admin testing)
 * @returns {Promise<Object>} Verification result
 */
export async function verifySMTPConnection() {
  try {
    const trans = await createTransporter();
    await trans.verify();
    return { success: true, message: 'SMTP connection successful' };
  } catch (error) {
    return { success: false, message: error.message };
  }
}

// ============================================
// CORE EMAIL SENDING
// ============================================

/**
 * Send email directly (bypasses queue - use for immediate sends)
 * @param {Object} emailData - Email data
 * @returns {Promise<Object>} Send result
 */
async function sendEmailDirect({ to, subject, html, replyTo, plainText }) {
  try {
    const trans = await createTransporter();

    const info = await trans.sendMail({
      from: `"KUSTOM KOATS" <${process.env.SMTP_USER}>`,
      to: to || process.env.RECEIVER_EMAIL,
      replyTo: replyTo || undefined,
      subject,
      html,
      text: plainText || undefined,
    });

    console.log(`✅ Email sent: "${subject}" → ${to}`);
    return { success: true, messageId: info.messageId, response: info.response };
  } catch (error) {
    console.error(`❌ Email send failed: "${subject}" → ${to}:`, error.message);
    throw error;
  }
}

/**
 * Send email via queue (recommended for all emails)
 * @param {Object} emailData - Email data
 * @returns {Promise<Object>} Queue result
 */
export async function sendEmailQueued(emailData) {
  try {
    const queueResult = await queueEmail({
      recipientEmail: emailData.to,
      recipientName: emailData.recipientName,
      emailType: emailData.emailType,
      subject: emailData.subject,
      htmlContent: emailData.html,
      plainTextContent: emailData.plainText,
      replyTo: emailData.replyTo,
      relatedOrderId: emailData.relatedOrderId,
      relatedUserId: emailData.relatedUserId,
      relatedApplicationId: emailData.relatedApplicationId,
      priority: emailData.priority || 5,
      metadata: emailData.metadata || {},
      idempotencyKey: emailData.idempotencyKey,
    });

    return { success: true, queueId: queueResult.id };
  } catch (error) {
    console.error('Error queuing email:', error);
    // Don't throw - email failures shouldn't break the main flow
    return { success: false, error: error.message };
  }
}

// ============================================
// EMAIL TEMPLATES
// ============================================

/**
 * Base email template wrapper
 */
function emailTemplate(content, footerText = '') {
  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>KUSTOM KOATS</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: Arial, sans-serif;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" style="width: 100%; max-width: 600px; border-collapse: collapse; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <!-- Header -->
          <tr>
            <td style="background: #000000; padding: 32px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; letter-spacing: 2px; font-weight: 700;">KUSTOM KOATS</h1>
            </td>
          </tr>
          <!-- Content -->
          <tr>
            <td style="padding: 40px 32px;">
              ${content}
            </td>
          </tr>
          <!-- Footer -->
          <tr>
            <td style="background: #CA2A31; padding: 24px 32px; text-align: center;">
              <p style="margin: 0 0 8px 0; color: #ffffff; font-size: 14px; font-weight: 600;">KUSTOM KOATS</p>
              <p style="margin: 0 0 8px 0; color: rgba(255,255,255,0.9); font-size: 13px;">
                <a href="https://www.kustomkoats.in" style="color: #ffffff; text-decoration: none;">www.kustomkoats.in</a>
              </p>
              <p style="margin: 0; color: rgba(255,255,255,0.7); font-size: 12px;">
                ${footerText || 'Premium automotive coating solutions'}
              </p>
            </td>
          </tr>
        </table>
        <!-- Legal footer -->
        <table role="presentation" style="width: 100%; max-width: 600px; margin-top: 20px;">
          <tr>
            <td style="text-align: center; padding: 0 20px;">
              <p style="margin: 0; color: #999; font-size: 11px; line-height: 1.6;">
                This email was sent by KUSTOM KOATS. If you have questions, reply to this email or contact us at ${process.env.SMTP_USER || 'orders@kustomkoats.in'}
              </p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
  `.trim();
}

// ============================================
// CONTACT FORM EMAILS
// ============================================

/**
 * Send contact form notification to admin
 */
export async function sendContactEmail({ name, email, phone, subject, message }) {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safePhone = phone ? escapeHtml(phone) : '';
  const safeSubject = escapeHtml(subject);
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');

  const content = `
    <div style="background: #f8f9fa; padding: 20px; border-radius: 6px; border-left: 4px solid #CA2A31; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; color: #CA2A31; font-size: 20px;">New Contact Form Submission</h2>
      <p style="margin: 0; color: #666; font-size: 14px;">From kustomkoats.in</p>
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px; width: 120px;">Name:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px; font-weight: 600;">${safeName}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Email:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; font-size: 14px;">
          <a href="mailto:${safeEmail}" style="color: #CA2A31; text-decoration: none;">${safeEmail}</a>
        </td>
      </tr>
      ${safePhone ? `
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Phone:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px;">
          <a href="tel:${safePhone}" style="color: #CA2A31; text-decoration: none;">${safePhone}</a>
        </td>
      </tr>
      ` : ''}
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Subject:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px; font-weight: 600;">${safeSubject}</td>
      </tr>
    </table>

    <div style="background: #ffffff; padding: 20px; border: 1px solid #e0e0e0; border-radius: 6px;">
      <h3 style="margin: 0 0 12px 0; color: #333; font-size: 16px;">Message:</h3>
      <p style="margin: 0; color: #555; font-size: 14px; line-height: 1.8;">${safeMessage}</p>
    </div>

    <div style="margin-top: 24px; padding: 16px; background: #f0f9ff; border-radius: 6px; text-align: center;">
      <a href="mailto:${safeEmail}" style="display: inline-block; padding: 12px 32px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
        Reply to ${safeName}
      </a>
    </div>
  `;

  const html = emailTemplate(content, 'Contact Form Notification');

  return sendEmailQueued({
    to: process.env.RECEIVER_EMAIL || process.env.SMTP_USER,
    recipientName: 'Admin',
    emailType: 'contact_admin',
    subject: `Contact: ${safeSubject} — from ${safeName}`,
    html,
    replyTo: `${name} <${email}>`,
    priority: 3, // Higher priority
    metadata: { name, email, phone, subject },
  });
}

/**
 * Send contact confirmation to customer
 */
export async function sendContactConfirmation({ name, email, subject }) {
  const safeName = escapeHtml(name);
  const safeSubject = escapeHtml(subject);

  const content = `
    <h2 style="margin: 0 0 16px 0; color: #000; font-size: 24px;">Thanks for reaching out, ${safeName}!</h2>
    
    <p style="margin: 0 0 16px 0; color: #555; font-size: 16px; line-height: 1.6;">
      We've received your message regarding "<strong>${safeSubject}</strong>" and will get back to you within 24 hours.
    </p>

    <div style="background: #f8f9fa; padding: 20px; border-radius: 6px; border-left: 4px solid #CA2A31; margin: 24px 0;">
      <p style="margin: 0; color: #666; font-size: 14px; line-height: 1.6;">
        <strong>What happens next?</strong><br>
        Our team will review your inquiry and respond via email. In the meantime, feel free to explore our products and services.
      </p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
      <a href="https://www.kustomkoats.in/products" style="display: inline-block; padding: 14px 36px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
        Browse Products
      </a>
    </div>
  `;

  const html = emailTemplate(content);

  return sendEmailQueued({
    to: email,
    recipientName: name,
    emailType: 'contact_confirmation',
    subject: 'We received your message — KUSTOM KOATS',
    html,
    priority: 5,
    metadata: { subject },
  });
}

// ============================================
// PRODUCT ENQUIRY EMAILS
// ============================================

/**
 * Send product enquiry to admin
 */
export async function sendEnquiryEmail({ name, email, phone, message, productName, productId, productUrl }) {
  const safeName = escapeHtml(name);
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phone);
  const safeMessage = escapeHtml(message).replace(/\n/g, '<br>');
  const safeProductName = productName ? escapeHtml(productName) : 'General Enquiry';

  const content = `
    <div style="background: #f8f9fa; padding: 20px; border-radius: 6px; border-left: 4px solid #CA2A31; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; color: #CA2A31; font-size: 20px;">New Product Enquiry</h2>
      <p style="margin: 0; color: #666; font-size: 14px;">From kustomkoats.in</p>
    </div>

    ${productName ? `
    <div style="background: #fff3cd; padding: 16px; border-radius: 6px; margin-bottom: 24px; border: 1px solid #ffeaa7;">
      <p style="margin: 0 0 4px 0; color: #856404; font-size: 12px; font-weight: 600; text-transform: uppercase;">Product</p>
      <p style="margin: 0; color: #000; font-size: 16px; font-weight: 700;">${safeProductName}</p>
      ${productUrl ? `
      <a href="${productUrl}" style="display: inline-block; margin-top: 8px; color: #CA2A31; font-size: 13px; text-decoration: none;">
        View Product →
      </a>
      ` : ''}
    </div>
    ` : ''}

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px; width: 120px;">Name:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px; font-weight: 600;">${safeName}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Email:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; font-size: 14px;">
          <a href="mailto:${safeEmail}" style="color: #CA2A31; text-decoration: none;">${safeEmail}</a>
        </td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Phone:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px;">
          <a href="tel:${safePhone}" style="color: #CA2A31; text-decoration: none;">${safePhone}</a>
        </td>
      </tr>
    </table>

    <div style="background: #ffffff; padding: 20px; border: 1px solid #e0e0e0; border-radius: 6px;">
      <h3 style="margin: 0 0 12px 0; color: #333; font-size: 16px;">Enquiry Message:</h3>
      <p style="margin: 0; color: #555; font-size: 14px; line-height: 1.8;">${safeMessage}</p>
    </div>

    <div style="margin-top: 24px; padding: 16px; background: #f0f9ff; border-radius: 6px; text-align: center;">
      <a href="mailto:${safeEmail}" style="display: inline-block; padding: 12px 32px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
        Reply to ${safeName}
      </a>
    </div>
  `;

  const html = emailTemplate(content, 'Product Enquiry Notification');

  return sendEmailQueued({
    to: process.env.RECEIVER_EMAIL || process.env.SMTP_USER,
    recipientName: 'Admin',
    emailType: 'enquiry_admin',
    subject: `Enquiry${productName ? ` about ${safeProductName}` : ''} — from ${safeName}`,
    html,
    replyTo: `${name} <${email}>`,
    priority: 3,
    metadata: { name, email, phone, productName, productId },
  });
}

/**
 * Send enquiry confirmation to customer
 */
export async function sendEnquiryConfirmation({ name, email, productName }) {
  const safeName = escapeHtml(name);
  const safeProductName = productName ? escapeHtml(productName) : null;

  const content = `
    <h2 style="margin: 0 0 16px 0; color: #000; font-size: 24px;">Enquiry Received, ${safeName}!</h2>
    
    <p style="margin: 0 0 16px 0; color: #555; font-size: 16px; line-height: 1.6;">
      ${safeProductName
        ? `Thank you for your interest in <strong>${safeProductName}</strong>. Our team will contact you shortly with pricing and availability.`
        : `Thank you for your enquiry. Our team will contact you shortly.`
      }
    </p>

    <div style="background: #f8f9fa; padding: 20px; border-radius: 6px; border-left: 4px solid #CA2A31; margin: 24px 0;">
      <p style="margin: 0; color: #666; font-size: 14px; line-height: 1.6;">
        <strong>Response Time:</strong><br>
        Our product specialists typically respond within 2-4 business hours during working days (10 AM - 6 PM IST).
      </p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
      <a href="https://www.kustomkoats.in/products" style="display: inline-block; padding: 14px 36px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
        Explore More Products
      </a>
    </div>
  `;

  const html = emailTemplate(content);

  return sendEmailQueued({
    to: email,
    recipientName: name,
    emailType: 'enquiry_confirmation',
    subject: 'Your enquiry received — KUSTOM KOATS',
    html,
    priority: 5,
    metadata: { productName },
  });
}

// Export direct send for queue processor
export { sendEmailDirect };


// ============================================
// ORDER CONFIRMATION EMAILS
// ============================================

/**
 * Send order confirmation email to customer
 */
export async function sendOrderConfirmationEmail({ 
  name, 
  email, 
  orderId, 
  displayOrderId,
  items, 
  subtotal,
  discountAmount = 0,
  shippingCharges = 0,
  total, 
  address,
  paymentMethod,
  relatedOrderId,
  relatedUserId,
}) {
  const safeName = escapeHtml(name);
  const safeDisplayOrderId = escapeHtml(displayOrderId || orderId);
  
  // Safe item processing
  const safeItems = (items || []).map(item => ({
    name: escapeHtml(item.name || item.product_name || 'Product'),
    quantity: parseInt(item.quantity) || 1,
    price: parseFloat(item.price) || 0,
  }));

  const itemRows = safeItems.map(item => `
    <tr>
      <td style="padding: 12px; border-bottom: 1px solid #e0e0e0; font-size: 14px; color: #333;">${item.name}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e0e0e0; font-size: 14px; color: #666; text-align: center;">×${item.quantity}</td>
      <td style="padding: 12px; border-bottom: 1px solid #e0e0e0; font-size: 14px; color: #000; text-align: right; font-weight: 600;">₹${(item.price * item.quantity).toLocaleString('en-IN')}</td>
    </tr>
  `).join('');

  // Address formatting
  let formattedAddress = '';
  if (address) {
    if (typeof address === 'string') {
      formattedAddress = escapeHtml(address);
    } else if (typeof address === 'object') {
      const parts = [
        address.address || address.line1,
        address.line2,
        address.city,
        address.state,
        address.pincode || address.postal_code,
      ].filter(Boolean);
      formattedAddress = escapeHtml(parts.join(', '));
    }
  }

  const content = `
    <div style="text-align: center; margin-bottom: 32px;">
      <div style="display: inline-block; background: #d4edda; padding: 12px 24px; border-radius: 50px; margin-bottom: 16px;">
        <span style="color: #155724; font-size: 16px; font-weight: 600;">✓ Order Confirmed</span>
      </div>
      <h2 style="margin: 0 0 8px 0; color: #000; font-size: 26px;">Thank You, ${safeName}!</h2>
      <p style="margin: 0; color: #666; font-size: 15px;">Your order has been received and is being processed</p>
    </div>

    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 24px; border-radius: 8px; margin-bottom: 32px; text-align: center;">
      <p style="margin: 0 0 8px 0; color: rgba(255,255,255,0.9); font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Order ID</p>
      <p style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 700; letter-spacing: 1px;">#${safeDisplayOrderId}</p>
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px; background: #f8f9fa; border-radius: 8px; overflow: hidden;">
      <thead>
        <tr style="background: #e9ecef;">
          <th style="padding: 14px; text-align: left; font-size: 12px; color: #495057; text-transform: uppercase; font-weight: 600;">Product</th>
          <th style="padding: 14px; text-align: center; font-size: 12px; color: #495057; text-transform: uppercase; font-weight: 600;">Qty</th>
          <th style="padding: 14px; text-align: right; font-size: 12px; color: #495057; text-transform: uppercase; font-weight: 600;">Price</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
    </table>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 32px;">
      <tr>
        <td style="padding: 8px 0; color: #666; font-size: 14px;">Subtotal</td>
        <td style="padding: 8px 0; color: #000; font-size: 14px; text-align: right;">₹${Number(subtotal || total).toLocaleString('en-IN')}</td>
      </tr>
      ${discountAmount > 0 ? `
      <tr>
        <td style="padding: 8px 0; color: #28a745; font-size: 14px;">Discount</td>
        <td style="padding: 8px 0; color: #28a745; font-size: 14px; text-align: right;">-₹${Number(discountAmount).toLocaleString('en-IN')}</td>
      </tr>
      ` : ''}
      ${shippingCharges > 0 ? `
      <tr>
        <td style="padding: 8px 0; color: #666; font-size: 14px;">Shipping</td>
        <td style="padding: 8px 0; color: #000; font-size: 14px; text-align: right;">₹${Number(shippingCharges).toLocaleString('en-IN')}</td>
      </tr>
      ` : ''}
      <tr style="border-top: 2px solid #CA2A31;">
        <td style="padding: 16px 0 0 0; color: #000; font-size: 18px; font-weight: 700;">Total</td>
        <td style="padding: 16px 0 0 0; color: #CA2A31; font-size: 20px; font-weight: 700; text-align: right;">₹${Number(total).toLocaleString('en-IN')}</td>
      </tr>
    </table>

    ${formattedAddress ? `
    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; border-left: 4px solid #CA2A31; margin-bottom: 32px;">
      <h3 style="margin: 0 0 12px 0; color: #000; font-size: 15px; font-weight: 600;">📦 Shipping Address</h3>
      <p style="margin: 0; color: #555; font-size: 14px; line-height: 1.6;">${formattedAddress}</p>
    </div>
    ` : ''}

    <div style="background: #fff3cd; padding: 20px; border-radius: 8px; border: 1px solid #ffeaa7; margin-bottom: 24px;">
      <h3 style="margin: 0 0 8px 0; color: #856404; font-size: 15px; font-weight: 600;">📝 What's Next?</h3>
      <p style="margin: 0; color: #856404; font-size: 13px; line-height: 1.6;">
        1. We'll process your order within 24 hours<br>
        2. You'll receive a shipping confirmation with tracking details<br>
        3. Estimated delivery: 3-7 business days
      </p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
      <a href="https://www.kustomkoats.in/orders/${orderId}" style="display: inline-block; padding: 14px 36px; background: #000; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px; margin-right: 12px;">
        Track Order
      </a>
      <a href="https://www.kustomkoats.in/products" style="display: inline-block; padding: 14px 36px; background: transparent; color: #CA2A31; text-decoration: none; border: 2px solid #CA2A31; border-radius: 6px; font-weight: 600; font-size: 15px;">
        Continue Shopping
      </a>
    </div>
  `;

  const html = emailTemplate(content, 'Need help? Contact us at ' + (process.env.SMTP_USER || 'orders@kustomkoats.in'));

  // Generate idempotency key for order confirmation
  const idempotencyKey = generateOrderEmailIdempotencyKey('order_confirmation', orderId);

  return sendEmailQueued({
    to: email,
    recipientName: name,
    emailType: 'order_confirmation',
    subject: `Order Confirmed #${safeDisplayOrderId} — KUSTOM KOATS`,
    html,
    relatedOrderId,
    relatedUserId,
    priority: 2, // High priority
    idempotencyKey,
    metadata: { orderId, displayOrderId, total, itemCount: safeItems.length },
  });
}

/**
 * Send new order notification to admin(s)
 * Uses notification engine to send to ALL active admins dynamically
 */
export async function sendNewOrderNotificationToAdmin({
  orderId,
  displayOrderId,
  customerName,
  customerEmail,
  items,
  total,
  paymentMethod,
  relatedOrderId,
}) {
  const safeCustomerName = escapeHtml(customerName);
  const safeCustomerEmail = escapeHtml(customerEmail);
  const safeDisplayOrderId = escapeHtml(displayOrderId || orderId);

  const safeItems = (items || []).map(item => ({
    name: escapeHtml(item.name || item.product_name || 'Product'),
    quantity: parseInt(item.quantity) || 1,
    price: parseFloat(item.price) || 0,
  }));

  const itemRows = safeItems.map(item => `
    <tr>
      <td style="padding: 8px; border-bottom: 1px solid #eee; font-size: 13px;">${item.name}</td>
      <td style="padding: 8px; border-bottom: 1px solid #eee; font-size: 13px; text-align: center;">×${item.quantity}</td>
      <td style="padding: 8px; border-bottom: 1px solid #eee; font-size: 13px; text-align: right;">₹${(item.price * item.quantity).toLocaleString('en-IN')}</td>
    </tr>
  `).join('');

  const content = `
    <div style="background: #d4edda; padding: 20px; border-radius: 6px; border-left: 4px solid #28a745; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; color: #155724; font-size: 20px;">🎉 New Order Received!</h2>
      <p style="margin: 0; color: #155724; font-size: 14px;">Order #${safeDisplayOrderId}</p>
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px; width: 140px;">Customer:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px; font-weight: 600;">${safeCustomerName}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Email:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; font-size: 14px;">
          <a href="mailto:${safeCustomerEmail}" style="color: #CA2A31; text-decoration: none;">${safeCustomerEmail}</a>
        </td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Payment:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px;">${escapeHtml(paymentMethod || 'Razorpay')}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Total:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #CA2A31; font-size: 16px; font-weight: 700;">₹${Number(total).toLocaleString('en-IN')}</td>
      </tr>
    </table>

    <h3 style="margin: 24px 0 12px 0; color: #000; font-size: 16px;">Order Items:</h3>
    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <thead>
        <tr style="background: #f8f9fa;">
          <th style="padding: 10px 8px; text-align: left; font-size: 12px; color: #666;">Product</th>
          <th style="padding: 10px 8px; text-align: center; font-size: 12px; color: #666;">Qty</th>
          <th style="padding: 10px 8px; text-align: right; font-size: 12px; color: #666;">Price</th>
        </tr>
      </thead>
      <tbody>
        ${itemRows}
      </tbody>
    </table>

    <div style="text-align: center; margin-top: 32px; padding: 20px; background: #f0f9ff; border-radius: 6px;">
      <a href="https://www.kustomkoats.in/admin/orders/${orderId}" style="display: inline-block; padding: 12px 32px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
        View Order Details →
      </a>
    </div>
  `;

  const html = emailTemplate(content, 'Admin Order Notification');
  const subject = `🛍️ New Order #${safeDisplayOrderId} — ₹${Number(total).toLocaleString('en-IN')}`;

  // Import notification engine dynamically to avoid circular dependency
  const { sendNotification } = await import('./notificationEngine.js');

  // Use notification engine to send to business email + all active admins
  const result = await sendNotification({
    eventType: 'new_order_admin',
    severity: 'SUCCESS',
    adminEmailTemplate: {
      subject,
      html,
    },
    relatedOrderId,
    priority: 2,
    metadata: { orderId, displayOrderId, customerEmail, total },
    createAdminDashboardNotification: true,
    adminNotificationTitle: `New Order #${safeDisplayOrderId}`,
    adminNotificationMessage: `Payment successful for order from ${safeCustomerName} (${safeCustomerEmail}). Amount: ₹${Number(total).toLocaleString('en-IN')}`,
    adminNotificationActionUrl: `/admin/orders/${orderId}`,
  });

  return result;
}

// ============================================
// ORDER STATUS UPDATE EMAILS
// ============================================

/**
 * Send order status update email
 */
export async function sendOrderStatusUpdateEmail({
  name,
  email,
  orderId,
  displayOrderId,
  status, // 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'refunded'
  total,
  trackingNumber = null,
  courierName = null,
  trackingUrl = null,
  estimatedDelivery = null,
  cancellationReason = null,
  refundAmount = null,
  relatedOrderId,
  relatedUserId,
}) {
  const safeName = escapeHtml(name);
  const safeDisplayOrderId = escapeHtml(displayOrderId || orderId);
  
  // Status-specific content
  let statusConfig = {};
  
  switch (status.toLowerCase()) {
    case 'confirmed':
      statusConfig = {
        icon: '✓',
        color: '#28a745',
        bgColor: '#d4edda',
        title: 'Order Confirmed',
        message: 'Your order has been confirmed and will be processed soon.',
        nextSteps: 'We\'re preparing your items for shipment. You\'ll receive another email once your order ships.',
      };
      break;
    case 'processing':
      statusConfig = {
        icon: '⚙️',
        color: '#007bff',
        bgColor: '#cfe2ff',
        title: 'Order Processing',
        message: 'Your order is being prepared for shipment.',
        nextSteps: 'Our team is carefully packaging your items. You\'ll receive tracking information once shipped.',
      };
      break;
    case 'shipped':
      statusConfig = {
        icon: '📦',
        color: '#17a2b8',
        bgColor: '#d1ecf1',
        title: 'Order Shipped',
        message: 'Great news! Your order is on its way.',
        nextSteps: `Your order will arrive ${estimatedDelivery ? 'by ' + estimatedDelivery : 'in 3-5 business days'}.`,
      };
      break;
    case 'delivered':
      statusConfig = {
        icon: '✅',
        color: '#28a745',
        bgColor: '#d4edda',
        title: 'Order Delivered',
        message: 'Your order has been successfully delivered!',
        nextSteps: 'We hope you love your KUSTOM KOATS products! If you have any questions, please contact us.',
      };
      break;
    case 'cancelled':
      statusConfig = {
        icon: '❌',
        color: '#dc3545',
        bgColor: '#f8d7da',
        title: 'Order Cancelled',
        message: 'Your order has been cancelled.',
        nextSteps: cancellationReason ? `Reason: ${escapeHtml(cancellationReason)}` : 'If you have questions, please contact our support team.',
      };
      break;
    case 'refunded':
      statusConfig = {
        icon: '💰',
        color: '#6c757d',
        bgColor: '#e2e3e5',
        title: 'Refund Processed',
        message: 'Your refund has been processed.',
        nextSteps: `₹${Number(refundAmount || total).toLocaleString('en-IN')} will be credited to your original payment method within 5-7 business days.`,
      };
      break;
    default:
      statusConfig = {
        icon: 'ℹ️',
        color: '#6c757d',
        bgColor: '#e2e3e5',
        title: 'Order Update',
        message: 'Your order status has been updated.',
        nextSteps: 'Check your order details for more information.',
      };
  }

  const content = `
    <div style="text-align: center; margin-bottom: 32px;">
      <div style="display: inline-block; background: ${statusConfig.bgColor}; padding: 12px 24px; border-radius: 50px; margin-bottom: 16px;">
        <span style="color: ${statusConfig.color}; font-size: 16px; font-weight: 600;">${statusConfig.icon} ${statusConfig.title}</span>
      </div>
      <h2 style="margin: 0 0 8px 0; color: #000; font-size: 24px;">Hi ${safeName},</h2>
      <p style="margin: 0; color: #666; font-size: 15px;">${statusConfig.message}</p>
    </div>

    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 24px; text-align: center;">
      <p style="margin: 0 0 8px 0; color: #666; font-size: 13px;">Order ID</p>
      <p style="margin: 0; color: #000; font-size: 20px; font-weight: 700;">#${safeDisplayOrderId}</p>
    </div>

    ${trackingNumber ? `
    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 24px; border-radius: 8px; margin-bottom: 24px;">
      <p style="margin: 0 0 8px 0; color: rgba(255,255,255,0.9); font-size: 13px; text-transform: uppercase;">Tracking Information</p>
      <p style="margin: 0 0 4px 0; color: #ffffff; font-size: 18px; font-weight: 700;">${escapeHtml(trackingNumber)}</p>
      ${courierName ? `<p style="margin: 0; color: rgba(255,255,255,0.8); font-size: 14px;">${escapeHtml(courierName)}</p>` : ''}
      ${trackingUrl ? `
      <div style="margin-top: 16px;">
        <a href="${trackingUrl}" style="display: inline-block; padding: 10px 24px; background: rgba(255,255,255,0.2); color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px;">
          Track Package →
        </a>
      </div>
      ` : ''}
    </div>
    ` : ''}

    <div style="background: #fff3cd; padding: 20px; border-radius: 8px; border-left: 4px solid #ffc107; margin-bottom: 24px;">
      <p style="margin: 0; color: #856404; font-size: 14px; line-height: 1.6;">
        <strong>What's next?</strong><br>
        ${statusConfig.nextSteps}
      </p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
      <a href="https://www.kustomkoats.in/orders/${orderId}" style="display: inline-block; padding: 14px 36px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
        View Order Details
      </a>
    </div>
  `;

  const html = emailTemplate(content);

  const idempotencyKey = generateOrderEmailIdempotencyKey('order_status', orderId, status);

  return sendEmailQueued({
    to: email,
    recipientName: name,
    emailType: 'order_status',
    subject: `${statusConfig.title} — Order #${safeDisplayOrderId}`,
    html,
    relatedOrderId,
    relatedUserId,
    priority: 3,
    idempotencyKey,
    metadata: { orderId, displayOrderId, status, trackingNumber, courierName },
  });
}

// ============================================
// WHOLESALE/DEALER APPLICATION EMAILS
// ============================================

/**
 * Send wholesale application notification to admin
 */
export async function sendWholesaleApplicationAdminEmail({
  applicationId,
  businessName,
  contactPerson,
  email,
  phone,
  businessType,
  gstNumber,
  estimatedOrderVolume,
}) {
  const safeBusinessName = escapeHtml(businessName);
  const safeContactPerson = escapeHtml(contactPerson);
  const safeEmail = escapeHtml(email);
  const safePhone = escapeHtml(phone);
  const safeBusinessType = escapeHtml(businessType);
  const safeGST = gstNumber ? escapeHtml(gstNumber) : 'Not provided';
  const safeVolume = estimatedOrderVolume ? escapeHtml(estimatedOrderVolume) : 'Not specified';

  const content = `
    <div style="background: #d1ecf1; padding: 20px; border-radius: 6px; border-left: 4px solid #17a2b8; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; color: #0c5460; font-size: 20px;">🏢 New Wholesale Application</h2>
      <p style="margin: 0; color: #0c5460; font-size: 14px;">From kustomkoats.in</p>
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px; width: 180px;">Business Name:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px; font-weight: 600;">${safeBusinessName}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Contact Person:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px;">${safeContactPerson}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Email:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; font-size: 14px;">
          <a href="mailto:${safeEmail}" style="color: #CA2A31; text-decoration: none;">${safeEmail}</a>
        </td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Phone:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; font-size: 14px;">
          <a href="tel:${safePhone}" style="color: #CA2A31; text-decoration: none;">${safePhone}</a>
        </td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Business Type:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px;">${safeBusinessType}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">GST Number:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px;">${safeGST}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Est. Order Volume:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px;">${safeVolume}</td>
      </tr>
    </table>

    <div style="text-align: center; margin-top: 32px; padding: 20px; background: #f0f9ff; border-radius: 6px;">
      <a href="https://www.kustomkoats.in/admin/wholesale?id=${applicationId}" style="display: inline-block; padding: 12px 32px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px; margin: 0 8px;">
        Review Application
      </a>
      <a href="mailto:${safeEmail}" style="display: inline-block; padding: 12px 32px; background: #28a745; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px; margin: 0 8px;">
        Contact Applicant
      </a>
    </div>
  `;

  const html = emailTemplate(content, 'Wholesale Application');

  return sendEmailQueued({
    to: process.env.ADMIN_EMAIL || process.env.RECEIVER_EMAIL || process.env.SMTP_USER,
    recipientName: 'Admin',
    emailType: 'wholesale_application_admin',
    subject: `🏢 New Wholesale Application — ${safeBusinessName}`,
    html,
    replyTo: `${contactPerson} <${email}>`,
    relatedApplicationId: applicationId,
    priority: 4,
    metadata: { applicationId, businessName, contactPerson, email, businessType },
  });
}

/**
 * Send wholesale application confirmation to applicant
 */
export async function sendWholesaleApplicationConfirmation({
  businessName,
  contactPerson,
  email,
  applicationId,
}) {
  const safeBusinessName = escapeHtml(businessName);
  const safeContactPerson = escapeHtml(contactPerson);

  const content = `
    <h2 style="margin: 0 0 16px 0; color: #000; font-size: 24px;">Application Received, ${safeContactPerson}!</h2>
    
    <p style="margin: 0 0 16px 0; color: #555; font-size: 16px; line-height: 1.6;">
      Thank you for applying for a wholesale account with KUSTOM KOATS for <strong>${safeBusinessName}</strong>.
    </p>

    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 24px 0; text-align: center;">
      <p style="margin: 0 0 8px 0; color: #666; font-size: 13px;">Application ID</p>
      <p style="margin: 0; color: #000; font-size: 18px; font-weight: 700;">${escapeHtml(applicationId)}</p>
    </div>

    <div style="background: #d1ecf1; padding: 20px; border-radius: 8px; border-left: 4px solid #17a2b8; margin: 24px 0;">
      <p style="margin: 0; color: #0c5460; font-size: 14px; line-height: 1.6;">
        <strong>What happens next?</strong><br>
        • Our team will review your application within 2-3 business days<br>
        • We'll contact you at the provided email or phone number<br>
        • Upon approval, you'll receive wholesale pricing and terms
      </p>
    </div>

    <div style="background: #fff3cd; padding: 20px; border-radius: 8px; border-left: 4px solid #ffc107;">
      <p style="margin: 0; color: #856404; font-size: 14px; line-height: 1.6;">
        <strong>Wholesale Benefits:</strong><br>
        ✓ Special dealer pricing<br>
        ✓ Bulk order discounts<br>
        ✓ Priority support<br>
        ✓ Fast processing times
      </p>
    </div>
  `;

  const html = emailTemplate(content);

  return sendEmailQueued({
    to: email,
    recipientName: contactPerson,
    emailType: 'wholesale_application_confirmation',
    subject: 'Wholesale Application Received — KUSTOM KOATS',
    html,
    relatedApplicationId: applicationId,
    priority: 5,
    metadata: { applicationId, businessName, contactPerson },
  });
}

/**
 * Send wholesale application approval email
 */
export async function sendWholesaleApprovalEmail({
  businessName,
  contactPerson,
  email,
  applicationId,
  applicationType = 'wholesaler',
  wholesaleDiscount,
  loginUrl,
}) {
  const safeBusinessName = escapeHtml(businessName);
  const safeContactPerson = escapeHtml(contactPerson);
  const normalizedType = String(applicationType || '').toLowerCase();
  const applicationTypeLabel = normalizedType === 'dealer' ? 'Dealer'
    : normalizedType === 'distributor' ? 'Distributor' : 'Wholesaler';
  const tierName = applicationTypeLabel.toLowerCase();

  const content = `
    <div style="text-align: center; margin-bottom: 32px;">
      <div style="display: inline-block; background: #d4edda; padding: 12px 24px; border-radius: 50px; margin-bottom: 16px;">
        <span style="color: #155724; font-size: 16px; font-weight: 600;">✓ Application Approved</span>
      </div>
      <h2 style="margin: 0 0 8px 0; color: #000; font-size: 26px;">Congratulations, ${safeContactPerson}!</h2>
      <p style="margin: 0; color: #666; font-size: 15px;">Your ${tierName} application has been approved</p>
    </div>

    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 24px; border-radius: 8px; margin-bottom: 24px; text-align: center;">
      <p style="margin: 0 0 8px 0; color: rgba(255,255,255,0.9); font-size: 13px;">Welcome to</p>
      <p style="margin: 0; color: #ffffff; font-size: 24px; font-weight: 700; letter-spacing: 1px;">KUSTOM KOATS ${applicationTypeLabel.toUpperCase()}</p>
    </div>

    <div style="background: #f8f9fa; padding: 24px; border-radius: 8px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 16px 0; color: #000; font-size: 18px;">Your ${applicationTypeLabel} Benefits:</h3>
      <div style="margin-bottom: 12px;">
        <span style="display: inline-block; width: 32px; height: 32px; background: #28a745; color: white; border-radius: 50%; text-align: center; line-height: 32px; margin-right: 12px;">✓</span>
        <span style="color: #333; font-size: 14px;"><strong>Special Pricing:</strong> ${wholesaleDiscount ? wholesaleDiscount + '% discount' : `Exclusive ${tierName} rates`}</span>
      </div>
      <div style="margin-bottom: 12px;">
        <span style="display: inline-block; width: 32px; height: 32px; background: #28a745; color: white; border-radius: 50%; text-align: center; line-height: 32px; margin-right: 12px;">✓</span>
        <span style="color: #333; font-size: 14px;"><strong>Bulk Discounts:</strong> Save more on larger orders</span>
      </div>
      <div style="margin-bottom: 12px;">
        <span style="display: inline-block; width: 32px; height: 32px; background: #28a745; color: white; border-radius: 50%; text-align: center; line-height: 32px; margin-right: 12px;">✓</span>
        <span style="color: #333; font-size: 14px;"><strong>Priority Support:</strong> Dedicated account manager</span>
      </div>
      <div>
        <span style="display: inline-block; width: 32px; height: 32px; background: #28a745; color: white; border-radius: 50%; text-align: center; line-height: 32px; margin-right: 12px;">✓</span>
        <span style="color: #333; font-size: 14px;"><strong>Fast Processing:</strong> Expedited order fulfillment</span>
      </div>
    </div>

    <div style="background: #fff3cd; padding: 20px; border-radius: 8px; border-left: 4px solid #ffc107; margin-bottom: 24px;">
      <p style="margin: 0; color: #856404; font-size: 14px; line-height: 1.6;">
        <strong>Getting Started:</strong><br>
        1. Log in to your account to see your ${tierName} pricing<br>
        2. Browse our catalog with your special rates<br>
        3. Place your first order and enjoy exclusive benefits
      </p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
      <a href="${loginUrl || 'https://www.kustomkoats.in/login'}" style="display: inline-block; padding: 16px 40px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 16px;">
        Start Shopping
      </a>
    </div>
  `;

  const html = emailTemplate(content);

  return sendEmailQueued({
    to: email,
    recipientName: contactPerson,
    emailType: 'wholesale_approved',
    subject: `🎉 ${applicationTypeLabel} Application Approved — KUSTOM KOATS`,
    html,
    relatedApplicationId: applicationId,
    priority: 3,
    metadata: { applicationId, businessName, contactPerson, applicationType: normalizedType, wholesaleDiscount },
  });
}

/**
 * Send wholesale application rejection email
 */
export async function sendWholesaleRejectionEmail({
  businessName,
  contactPerson,
  email,
  applicationId,
  applicationType = 'wholesaler',
  reason,
}) {
  const safeContactPerson = escapeHtml(contactPerson);
  const safeReason = reason ? escapeHtml(reason) : 'Unfortunately, we are unable to approve your application at this time.';
  const normalizedType = String(applicationType || '').toLowerCase();
  const applicationTypeLabel = normalizedType === 'dealer' ? 'Dealer'
    : normalizedType === 'distributor' ? 'Distributor' : 'Wholesaler';

  const content = `
    <h2 style="margin: 0 0 16px 0; color: #000; font-size: 24px;">Hello ${safeContactPerson},</h2>
    
    <p style="margin: 0 0 16px 0; color: #555; font-size: 16px; line-height: 1.6;">
      Thank you for your interest in becoming a ${applicationTypeLabel.toLowerCase()} partner with KUSTOM KOATS.
    </p>

    <div style="background: #f8d7da; padding: 20px; border-radius: 8px; border-left: 4px solid #dc3545; margin: 24px 0;">
      <p style="margin: 0; color: #721c24; font-size: 14px; line-height: 1.6;">
        ${safeReason}
      </p>
    </div>

    <p style="margin: 0 0 16px 0; color: #555; font-size: 14px; line-height: 1.6;">
      We appreciate your interest and encourage you to continue shopping with us at our regular retail prices.
    </p>

    <div style="background: #d1ecf1; padding: 20px; border-radius: 8px; border-left: 4px solid #17a2b8; margin: 24px 0;">
      <p style="margin: 0; color: #0c5460; font-size: 14px; line-height: 1.6;">
        <strong>Have Questions?</strong><br>
        Feel free to reach out to our team if you have any questions or would like to discuss alternative partnership opportunities.
      </p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
      <a href="mailto:${process.env.SMTP_USER || 'orders@kustomkoats.in'}" style="display: inline-block; padding: 14px 36px; background: #6c757d; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px; margin-right: 12px;">
        Contact Us
      </a>
      <a href="https://www.kustomkoats.in/products" style="display: inline-block; padding: 14px 36px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
        Shop Products
      </a>
    </div>
  `;

  const html = emailTemplate(content);

  return sendEmailQueued({
    to: email,
    recipientName: contactPerson,
    emailType: 'wholesale_rejected',
    subject: `${applicationTypeLabel} Application Update — KUSTOM KOATS`,
    html,
    relatedApplicationId: applicationId,
    priority: 4,
    metadata: { applicationId, businessName, contactPerson, applicationType: normalizedType },
  });
}

// ============================================
// PAYMENT FAILURE EMAILS
// ============================================

/**
 * Send payment failure notification to customer
 */
export async function sendPaymentFailureEmail({
  name,
  email,
  orderId,
  displayOrderId,
  amount,
  errorCode,
  errorReason,
  paymentMethod,
  relatedOrderId,
  relatedUserId,
}) {
  const safeName = escapeHtml(name);
  const safeDisplayOrderId = escapeHtml(displayOrderId || orderId);
  const safeErrorReason = errorReason ? escapeHtml(errorReason) : 'Payment could not be processed';
  const safePaymentMethod = paymentMethod ? escapeHtml(paymentMethod) : 'Online Payment';

  const content = `
    <div style="text-align: center; margin-bottom: 32px;">
      <div style="display: inline-block; background: #f8d7da; padding: 12px 24px; border-radius: 50px; margin-bottom: 16px;">
        <span style="color: #721c24; font-size: 16px; font-weight: 600;">❌ Payment Failed</span>
      </div>
      <h2 style="margin: 0 0 8px 0; color: #000; font-size: 24px;">Hi ${safeName},</h2>
      <p style="margin: 0; color: #666; font-size: 15px;">Unfortunately, your payment could not be completed</p>
    </div>

    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 24px; text-align: center;">
      <p style="margin: 0 0 8px 0; color: #666; font-size: 13px;">Order ID</p>
      <p style="margin: 0; color: #000; font-size: 20px; font-weight: 700;">#${safeDisplayOrderId}</p>
    </div>

    <div style="background: #f8d7da; padding: 20px; border-radius: 8px; border-left: 4px solid #dc3545; margin-bottom: 24px;">
      <h3 style="margin: 0 0 12px 0; color: #721c24; font-size: 16px;">Payment Issue:</h3>
      <p style="margin: 0 0 8px 0; color: #721c24; font-size: 14px; line-height: 1.6;">
        <strong>Reason:</strong> ${safeErrorReason}
      </p>
      <p style="margin: 0 0 8px 0; color: #721c24; font-size: 14px;">
        <strong>Payment Method:</strong> ${safePaymentMethod}
      </p>
      <p style="margin: 0; color: #721c24; font-size: 14px;">
        <strong>Amount:</strong> ₹${Number(amount).toLocaleString('en-IN')}
      </p>
    </div>

    <div style="background: #fff3cd; padding: 20px; border-radius: 8px; border-left: 4px solid #ffc107; margin-bottom: 24px;">
      <h3 style="margin: 0 0 8px 0; color: #856404; font-size: 15px; font-weight: 600;">💡 What can you do?</h3>
      <p style="margin: 0; color: #856404; font-size: 13px; line-height: 1.8;">
        1. <strong>Check your payment details</strong> — Ensure card details, balance, and limits are correct<br>
        2. <strong>Try a different payment method</strong> — Use another card or payment option<br>
        3. <strong>Contact your bank</strong> — They may have blocked the transaction<br>
        4. <strong>Retry your order</strong> — Your cart items are still saved
      </p>
    </div>

    <div style="background: #d1ecf1; padding: 20px; border-radius: 8px; border-left: 4px solid #17a2b8; margin-bottom: 24px;">
      <p style="margin: 0; color: #0c5460; font-size: 14px; line-height: 1.6;">
        <strong>Need Help?</strong><br>
        If you continue to face issues, please contact our support team. We're here to help!
      </p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
      <a href="https://www.kustomkoats.in/cart" style="display: inline-block; padding: 14px 36px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px; margin-right: 12px;">
        Retry Payment
      </a>
      <a href="mailto:${process.env.SMTP_USER || 'orders@kustomkoats.in'}" style="display: inline-block; padding: 14px 36px; background: #6c757d; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
        Contact Support
      </a>
    </div>
  `;

  const html = emailTemplate(content, 'Need assistance? Contact us at ' + (process.env.SMTP_USER || 'orders@kustomkoats.in'));

  const idempotencyKey = generateOrderEmailIdempotencyKey('payment_failure_user', orderId);

  return sendEmailQueued({
    to: email,
    recipientName: name,
    emailType: 'payment_failure_user',
    subject: `Payment Failed for Order #${safeDisplayOrderId} — KUSTOM KOATS`,
    html,
    relatedOrderId,
    relatedUserId,
    priority: 2, // High priority
    idempotencyKey,
    metadata: { orderId, displayOrderId, amount, errorCode, errorReason, paymentMethod },
  });
}

/**
 * Send payment failure notification to admin
 */
export async function sendPaymentFailureAdminEmail({
  orderId,
  displayOrderId,
  customerName,
  customerEmail,
  customerPhone,
  amount,
  errorCode,
  errorReason,
  paymentMethod,
  items,
  paymentFailureId,
  relatedOrderId,
}) {
  const safeCustomerName = escapeHtml(customerName);
  const safeCustomerEmail = escapeHtml(customerEmail);
  const safeDisplayOrderId = escapeHtml(displayOrderId || orderId);
  const safeErrorReason = errorReason ? escapeHtml(errorReason) : 'Unknown error';
  const safeErrorCode = errorCode ? escapeHtml(errorCode) : 'N/A';
  const safePaymentMethod = paymentMethod ? escapeHtml(paymentMethod) : 'Online Payment';
  const safePhone = customerPhone ? escapeHtml(customerPhone) : 'Not provided';

  const itemCount = items ? items.length : 0;
  const itemSummary = items ? items.map(item => `• ${escapeHtml(item.name || item.product_name)} (Qty: ${item.quantity})`).join('<br>') : 'No items';

  const content = `
    <div style="background: #f8d7da; padding: 20px; border-radius: 6px; border-left: 4px solid #dc3545; margin-bottom: 24px;">
      <h2 style="margin: 0 0 8px 0; color: #721c24; font-size: 20px;">❌ Payment Failure Alert</h2>
      <p style="margin: 0; color: #721c24; font-size: 14px;">Order #${safeDisplayOrderId} — Action Required</p>
    </div>

    <div style="background: #fff3cd; padding: 20px; border-radius: 8px; margin-bottom: 24px;">
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; color: #856404; font-size: 14px; width: 140px; font-weight: 600;">Failed Amount:</td>
          <td style="padding: 8px 0; color: #dc3545; font-size: 18px; font-weight: 700;">₹${Number(amount).toLocaleString('en-IN')}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #856404; font-size: 13px;">Error Code:</td>
          <td style="padding: 8px 0; color: #000; font-size: 13px;">${safeErrorCode}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #856404; font-size: 13px;">Error Reason:</td>
          <td style="padding: 8px 0; color: #000; font-size: 13px;">${safeErrorReason}</td>
        </tr>
      </table>
    </div>

    <table style="width: 100%; border-collapse: collapse; margin-bottom: 24px;">
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px; width: 140px;">Customer:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px; font-weight: 600;">${safeCustomerName}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Email:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; font-size: 14px;">
          <a href="mailto:${safeCustomerEmail}" style="color: #CA2A31; text-decoration: none;">${safeCustomerEmail}</a>
        </td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Phone:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px;">
          <a href="tel:${safePhone}" style="color: #CA2A31; text-decoration: none;">${safePhone}</a>
        </td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Payment Method:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 14px;">${safePaymentMethod}</td>
      </tr>
      <tr>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #666; font-size: 14px;">Order Items:</td>
        <td style="padding: 12px 0; border-bottom: 1px solid #eee; color: #000; font-size: 13px; line-height: 1.6;">${itemSummary}</td>
      </tr>
    </table>

    <div style="background: #d1ecf1; padding: 20px; border-radius: 8px; border-left: 4px solid #17a2b8; margin-bottom: 24px;">
      <p style="margin: 0; color: #0c5460; font-size: 14px; line-height: 1.6;">
        <strong>Recommended Actions:</strong><br>
        • Verify if customer needs assistance<br>
        • Check if this is a recurring issue<br>
        • Consider reaching out to offer alternative payment methods<br>
        • Monitor for successful retry attempts
      </p>
    </div>

    <div style="text-align: center; margin-top: 32px; padding: 20px; background: #f0f9ff; border-radius: 6px;">
      <a href="https://www.kustomkoats.in/admin/payment-failures${paymentFailureId ? '/' + paymentFailureId : ''}" style="display: inline-block; padding: 12px 32px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px; margin: 0 8px;">
        View Details
      </a>
      <a href="mailto:${safeCustomerEmail}" style="display: inline-block; padding: 12px 32px; background: #28a745; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 14px; margin: 0 8px;">
        Contact Customer
      </a>
    </div>
  `;

  const html = emailTemplate(content, 'Admin Payment Failure Notification');

  const idempotencyKey = paymentFailureId 
    ? `payment_failure_admin_${paymentFailureId}` 
    : generateOrderEmailIdempotencyKey('payment_failure_admin', orderId);

  return sendEmailQueued({
    to: process.env.ADMIN_EMAIL || process.env.RECEIVER_EMAIL || process.env.SMTP_USER,
    recipientName: 'Admin',
    emailType: 'payment_failure_admin',
    subject: `🚨 Payment Failed — Order #${safeDisplayOrderId} — ₹${Number(amount).toLocaleString('en-IN')}`,
    html,
    replyTo: `${customerName} <${customerEmail}>`,
    relatedOrderId,
    priority: 2, // High priority
    idempotencyKey,
    metadata: { 
      orderId, 
      displayOrderId, 
      customerEmail, 
      amount, 
      errorCode, 
      errorReason, 
      paymentMethod,
      paymentFailureId 
    },
  });
}

/**
 * Send payment success notification to customer
 */
export async function sendPaymentSuccessEmail({
  name,
  email,
  orderId,
  displayOrderId,
  amount,
  paymentMethod,
  paymentId,
  transactionDate,
  relatedOrderId,
  relatedUserId,
}) {
  const safeName = escapeHtml(name);
  const safeDisplayOrderId = escapeHtml(displayOrderId || orderId);
  const safePaymentMethod = paymentMethod ? escapeHtml(paymentMethod) : 'Online Payment';
  const safePaymentId = paymentId ? escapeHtml(paymentId) : 'N/A';
  const safeDate = transactionDate ? new Date(transactionDate).toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  }) : new Date().toLocaleString('en-IN', {
    dateStyle: 'medium',
    timeStyle: 'short'
  });

  const content = `
    <div style="text-align: center; margin-bottom: 32px;">
      <div style="display: inline-block; background: #d4edda; padding: 12px 24px; border-radius: 50px; margin-bottom: 16px;">
        <span style="color: #155724; font-size: 16px; font-weight: 600;">✓ Payment Successful</span>
      </div>
      <h2 style="margin: 0 0 8px 0; color: #000; font-size: 26px;">Payment Received, ${safeName}!</h2>
      <p style="margin: 0; color: #666; font-size: 15px;">Your payment has been successfully processed</p>
    </div>

    <div style="background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); padding: 24px; border-radius: 8px; margin-bottom: 24px; text-align: center;">
      <p style="margin: 0 0 8px 0; color: rgba(255,255,255,0.9); font-size: 13px; text-transform: uppercase; letter-spacing: 1px;">Amount Paid</p>
      <p style="margin: 0; color: #ffffff; font-size: 32px; font-weight: 700;">₹${Number(amount).toLocaleString('en-IN')}</p>
    </div>

    <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin-bottom: 24px;">
      <h3 style="margin: 0 0 16px 0; color: #000; font-size: 16px;">Payment Details:</h3>
      <table style="width: 100%; border-collapse: collapse;">
        <tr>
          <td style="padding: 8px 0; color: #666; font-size: 14px; width: 140px;">Order ID:</td>
          <td style="padding: 8px 0; color: #000; font-size: 14px; font-weight: 600;">#${safeDisplayOrderId}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #666; font-size: 14px;">Payment ID:</td>
          <td style="padding: 8px 0; color: #000; font-size: 13px;">${safePaymentId}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #666; font-size: 14px;">Payment Method:</td>
          <td style="padding: 8px 0; color: #000; font-size: 14px;">${safePaymentMethod}</td>
        </tr>
        <tr>
          <td style="padding: 8px 0; color: #666; font-size: 14px;">Date & Time:</td>
          <td style="padding: 8px 0; color: #000; font-size: 14px;">${safeDate}</td>
        </tr>
      </table>
    </div>

    <div style="background: #d4edda; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745; margin-bottom: 24px;">
      <p style="margin: 0; color: #155724; font-size: 14px; line-height: 1.6;">
        <strong>✓ Payment Confirmed</strong><br>
        Your order is now being processed and will be shipped soon. You'll receive a tracking number once it's dispatched.
      </p>
    </div>

    <div style="text-align: center; margin-top: 32px;">
      <a href="https://www.kustomkoats.in/orders/${orderId}" style="display: inline-block; padding: 14px 36px; background: #000; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px; margin-right: 12px;">
        View Order
      </a>
      <a href="https://www.kustomkoats.in/products" style="display: inline-block; padding: 14px 36px; background: #CA2A31; color: #ffffff; text-decoration: none; border-radius: 6px; font-weight: 600; font-size: 15px;">
        Continue Shopping
      </a>
    </div>
  `;

  const html = emailTemplate(content, 'Thank you for shopping with us!');

  const idempotencyKey = generateOrderEmailIdempotencyKey('payment_success', orderId);

  return sendEmailQueued({
    to: email,
    recipientName: name,
    emailType: 'payment_success',
    subject: `Payment Successful — Order #${safeDisplayOrderId} — KUSTOM KOATS`,
    html,
    relatedOrderId,
    relatedUserId,
    priority: 2, // High priority
    idempotencyKey,
    metadata: { orderId, displayOrderId, amount, paymentMethod, paymentId },
  });
}
