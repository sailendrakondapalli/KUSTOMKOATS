/**
 * Centralized Notification Engine
 * Handles all notification types across the e-commerce lifecycle
 * 
 * Features:
 * - Dynamic admin detection
 * - Deduplication of recipients
 * - Multiple notification channels (email, admin dashboard)
 * - Event-driven architecture
 * - Idempotency and retry logic
 */

import { supabase } from '../../config/supabase.js';
import { sendEmailQueued } from './emailServiceEnhanced.js';
import { generateOrderEmailIdempotencyKey } from './emailQueueService.js';
import crypto from 'crypto';

/**
 * Get all active admin users
 * Dynamically fetches admins from database
 * @returns {Promise<Array>} Array of admin user objects
 */
export async function getActiveAdmins() {
  try {
    const { data: admins, error } = await supabase
      .from('users')
      .select('id, email, name')
      .eq('role', 'admin')
      .eq('is_active', true);

    if (error) {
      console.error('Error fetching active admins:', error);
      return [];
    }

    return admins || [];
  } catch (error) {
    console.error('Exception fetching active admins:', error);
    return [];
  }
}

/**
 * Deduplicate recipients
 * Removes duplicate emails from recipient list
 * @param {Array} recipients - Array of recipient objects
 * @returns {Array} Deduplicated recipients
 */
function deduplicateRecipients(recipients) {
  const seen = new Set();
  return recipients.filter(recipient => {
    const key = recipient.email.toLowerCase();
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

/**
 * Create admin notification in database
 * @param {Object} notificationData - Notification data
 * @returns {Promise<Object>} Created notification
 */
export async function createAdminNotification({
  eventType,
  severity = 'INFO', // INFO, SUCCESS, WARNING, CRITICAL
  title,
  message,
  relatedOrderId = null,
  relatedUserId = null,
  relatedPaymentFailureId = null,
  metadata = {},
  actionUrl = null,
}) {
  try {
    // Generate unique notification key to prevent duplicates
    const notificationKey = `${eventType}-${relatedOrderId || relatedUserId || Date.now()}-${crypto.randomBytes(4).toString('hex')}`;

    const { data, error } = await supabase
      .from('admin_notifications')
      .insert({
        event_type: eventType,
        severity,
        title,
        message,
        related_order_id: relatedOrderId,
        related_user_id: relatedUserId,
        related_payment_failure_id: relatedPaymentFailureId,
        metadata,
        action_url: actionUrl,
        notification_key: notificationKey,
      })
      .select()
      .single();

    if (error) {
      console.error('Error creating admin notification:', error);
      return null;
    }

    console.log(`✅ Admin notification created: ${eventType} (${severity})`);
    return data;
  } catch (error) {
    console.error('Exception creating admin notification:', error);
    return null;
  }
}

/**
 * Send notification to all recipients
 * @param {Object} params - Notification parameters
 * @returns {Promise<Object>} Result
 */
export async function sendNotification({
  // Notification metadata
  eventType,
  severity = 'INFO',
  
  // Recipients
  customerEmail = null,
  customerName = null,
  
  // Email templates
  customerEmailTemplate = null, // { subject, html, plainText }
  adminEmailTemplate = null,    // { subject, html, plainText }
  
  // Related entities
  relatedOrderId = null,
  relatedUserId = null,
  relatedPaymentFailureId = null,
  
  // Additional data
  metadata = {},
  priority = 5,
  
  // Admin dashboard notification
  createAdminDashboardNotification = true,
  adminNotificationTitle = '',
  adminNotificationMessage = '',
  adminNotificationActionUrl = null,
}) {
  try {
    console.log(`📧 Processing notification: ${eventType}`);

    const results = {
      customerEmailQueued: false,
      businessEmailQueued: false,
      adminEmailsQueued: 0,
      adminNotificationCreated: false,
      errors: [],
    };

    // 1. Get all active admins
    const admins = await getActiveAdmins();
    console.log(`Found ${admins.length} active admin(s)`);

    // 2. Prepare recipients list
    const recipients = [];

    // Add customer
    if (customerEmail && customerEmailTemplate) {
      recipients.push({
        email: customerEmail,
        name: customerName || 'Customer',
        type: 'customer',
        template: customerEmailTemplate,
      });
    }

    // Add business email
    const businessEmail = process.env.RECEIVER_EMAIL || process.env.SMTP_USER || 'orders@kustomkoats.in';
    if (adminEmailTemplate) {
      recipients.push({
        email: businessEmail,
        name: 'Kustom Koats',
        type: 'business',
        template: adminEmailTemplate,
      });
    }

    // Add all active admins (deduplicate with business email)
    if (adminEmailTemplate && admins.length > 0) {
      admins.forEach(admin => {
        recipients.push({
          email: admin.email,
          name: admin.name || 'Admin',
          type: 'admin',
          template: adminEmailTemplate,
          adminId: admin.id,
        });
      });
    }

    // 3. Deduplicate recipients
    const uniqueRecipients = deduplicateRecipients(recipients);
    console.log(`Sending to ${uniqueRecipients.length} unique recipient(s)`);

    // 4. Queue emails for each recipient
    for (const recipient of uniqueRecipients) {
      try {
        // Generate idempotency key
        const idempotencyKey = generateOrderEmailIdempotencyKey(
          `${eventType}_${recipient.type}`,
          relatedOrderId || crypto.randomBytes(8).toString('hex')
        );

        const emailResult = await sendEmailQueued({
          to: recipient.email,
          recipientName: recipient.name,
          emailType: eventType,
          subject: recipient.template.subject,
          html: recipient.template.html,
          plainText: recipient.template.plainText || null,
          relatedOrderId,
          relatedUserId,
          priority,
          idempotencyKey,
          metadata: {
            ...metadata,
            recipientType: recipient.type,
          },
        });

        if (emailResult.success) {
          if (recipient.type === 'customer') {
            results.customerEmailQueued = true;
          } else if (recipient.type === 'business') {
            results.businessEmailQueued = true;
          } else if (recipient.type === 'admin') {
            results.adminEmailsQueued++;
          }
        }
      } catch (emailError) {
        console.error(`Error queueing email to ${recipient.email}:`, emailError);
        results.errors.push({
          recipient: recipient.email,
          error: emailError.message,
        });
      }
    }

    // 5. Create admin dashboard notification
    if (createAdminDashboardNotification && adminNotificationTitle && adminNotificationMessage) {
      const adminNotification = await createAdminNotification({
        eventType,
        severity,
        title: adminNotificationTitle,
        message: adminNotificationMessage,
        relatedOrderId,
        relatedUserId,
        relatedPaymentFailureId,
        metadata,
        actionUrl: adminNotificationActionUrl,
      });

      if (adminNotification) {
        results.adminNotificationCreated = true;
      }
    }

    console.log(`✅ Notification processed: ${eventType}`, results);
    return { success: true, ...results };
  } catch (error) {
    console.error(`Error sending notification ${eventType}:`, error);
    return { 
      success: false, 
      error: error.message,
      customerEmailQueued: false,
      businessEmailQueued: false,
      adminEmailsQueued: 0,
      adminNotificationCreated: false,
    };
  }
}

/**
 * Quick notification helpers for common scenarios
 */

export async function notifyOrderPlaced({ order, customerEmail, customerName }) {
  // This is handled by existing payment success flow
  // But available for direct order placement scenarios
}

export async function notifyOrderStatusChange({ 
  order, 
  oldStatus, 
  newStatus, 
  customerEmail, 
  customerName,
  trackingNumber = null,
  courierName = null,
}) {
  // Status change notifications handled by orders route
  // Extended in emailServiceEnhanced.js
}

export async function notifyPaymentFailed({ 
  order, 
  paymentFailure, 
  customerEmail, 
  customerName 
}) {
  // Handled by paymentEmailTrigger.js
  // But can be extended here for additional admin notifications
}

export async function notifyShipmentCreated({
  order,
  shipment,
  customerEmail,
  customerName,
}) {
  // Will be implemented in Shiprocket integration
}

export async function notifyShipmentStatusChange({
  order,
  shipment,
  statusUpdate,
  customerEmail,
  customerName,
}) {
  // Will be implemented in Shiprocket webhook handler
}

export async function notifyCriticalError({
  errorType,
  errorMessage,
  relatedOrderId = null,
  relatedUserId = null,
  metadata = {},
}) {
  return sendNotification({
    eventType: `critical_error_${errorType}`,
    severity: 'CRITICAL',
    createAdminDashboardNotification: true,
    adminNotificationTitle: `Critical Error: ${errorType}`,
    adminNotificationMessage: errorMessage,
    adminNotificationActionUrl: relatedOrderId ? `/admin/orders/${relatedOrderId}` : '/admin/system-errors',
    relatedOrderId,
    relatedUserId,
    metadata,
  });
}

export default {
  getActiveAdmins,
  createAdminNotification,
  sendNotification,
  notifyCriticalError,
};
