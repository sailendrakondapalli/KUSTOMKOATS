import { supabase } from '../config/supabase.js';
import crypto from 'crypto';

/**
 * Email Queue Service
 * Manages persistent email queue with retry logic and idempotency
 */

/**
 * Add email to queue
 * @param {Object} emailData - Email data
 * @returns {Promise<Object>} Queue entry
 */
export async function queueEmail({
  recipientEmail,
  recipientName,
  emailType,
  subject,
  htmlContent,
  plainTextContent = null,
  replyTo = null,
  relatedOrderId = null,
  relatedUserId = null,
  relatedApplicationId = null,
  priority = 5,
  metadata = {},
  idempotencyKey = null,
}) {
  try {
    // Generate idempotency key if not provided
    const finalIdempotencyKey = idempotencyKey || crypto
      .createHash('sha256')
      .update(`${emailType}-${recipientEmail}-${Date.now()}-${Math.random()}`)
      .digest('hex');

    // Check if email already queued (idempotency)
    const { data: existing } = await supabase
      .from('email_queue')
      .select('id, status')
      .eq('idempotency_key', finalIdempotencyKey)
      .single();

    if (existing) {
      console.log(`📧 Email already queued: ${finalIdempotencyKey} (status: ${existing.status})`);
      return existing;
    }

    // Insert into queue
    const { data, error } = await supabase
      .from('email_queue')
      .insert([{
        recipient_email: recipientEmail,
        recipient_name: recipientName,
        email_type: emailType,
        subject,
        html_content: htmlContent,
        plain_text_content: plainTextContent,
        reply_to: replyTo,
        related_order_id: relatedOrderId,
        related_user_id: relatedUserId,
        related_application_id: relatedApplicationId,
        priority,
        metadata,
        idempotency_key: finalIdempotencyKey,
        status: 'pending',
      }])
      .select()
      .single();

    if (error) throw error;

    console.log(`✅ Email queued: ${emailType} → ${recipientEmail} (ID: ${data.id})`);
    return data;
  } catch (error) {
    console.error('Error queuing email:', error);
    throw error;
  }
}

/**
 * Get pending emails from queue
 * @param {number} limit - Max emails to fetch
 * @returns {Promise<Array>} Pending emails
 */
export async function getPendingEmails(limit = 10) {
  try {
    const { data, error } = await supabase
      .from('email_queue')
      .select('*')
      .eq('status', 'pending')
      .lte('scheduled_at', new Date().toISOString())
      .lt('retry_count', 3) // Max retries = 3 (matches default in markEmailFailed)
      .order('priority', { ascending: true })
      .order('created_at', { ascending: true })
      .limit(limit);

    if (error) throw error;
    return data || [];
  } catch (error) {
    console.error('Error fetching pending emails:', error);
    return [];
  }
}

/**
 * Mark email as processing
 * @param {string} queueId - Queue entry ID
 * @returns {Promise<boolean>} Success status
 */
export async function markEmailProcessing(queueId) {
  try {
    const { error } = await supabase
      .from('email_queue')
      .update({
        status: 'processing',
        processing_started_at: new Date().toISOString(),
      })
      .eq('id', queueId)
      .eq('status', 'pending'); // Only update if still pending

    if (error) throw error;
    return true;
  } catch (error) {
    console.error('Error marking email as processing:', error);
    return false;
  }
}

/**
 * Mark email as sent
 * @param {string} queueId - Queue entry ID
 * @param {string} smtpResponse - SMTP response
 * @returns {Promise<boolean>} Success status
 */
export async function markEmailSent(queueId, smtpResponse = '') {
  try {
    // Update queue entry
    const { data: queueData, error: queueError } = await supabase
      .from('email_queue')
      .update({
        status: 'sent',
        sent_at: new Date().toISOString(),
      })
      .eq('id', queueId)
      .select()
      .single();

    if (queueError) throw queueError;

    // Log successful send
    const { error: logError } = await supabase
      .from('email_logs')
      .insert([{
        queue_id: queueId,
        recipient_email: queueData.recipient_email,
        email_type: queueData.email_type,
        subject: queueData.subject,
        status: 'sent',
        smtp_response: smtpResponse,
        related_order_id: queueData.related_order_id,
        related_user_id: queueData.related_user_id,
        metadata: queueData.metadata,
      }]);

    if (logError) console.error('Error logging email send:', logError);

    return true;
  } catch (error) {
    console.error('Error marking email as sent:', error);
    return false;
  }
}

/**
 * Mark email as failed
 * @param {string} queueId - Queue entry ID
 * @param {string} errorMessage - Error message
 * @returns {Promise<boolean>} Success status
 */
export async function markEmailFailed(queueId, errorMessage) {
  try {
    // Get current queue entry
    const { data: queueData, error: fetchError } = await supabase
      .from('email_queue')
      .select('*')
      .eq('id', queueId)
      .single();

    if (fetchError) throw fetchError;

    const retryCount = queueData.retry_count + 1;
    const maxRetries = queueData.max_retries || 3;
    const shouldRetry = retryCount < maxRetries;

    // Update queue entry
    const { error: updateError } = await supabase
      .from('email_queue')
      .update({
        status: shouldRetry ? 'pending' : 'failed',
        retry_count: retryCount,
        last_error: errorMessage,
        failed_at: shouldRetry ? null : new Date().toISOString(),
        // Exponential backoff: 5min, 15min, 30min
        scheduled_at: shouldRetry 
          ? new Date(Date.now() + Math.pow(2, retryCount) * 5 * 60 * 1000).toISOString()
          : queueData.scheduled_at,
      })
      .eq('id', queueId);

    if (updateError) throw updateError;

    // Log the failure
    const { error: logError } = await supabase
      .from('email_logs')
      .insert([{
        queue_id: queueId,
        recipient_email: queueData.recipient_email,
        email_type: queueData.email_type,
        subject: queueData.subject,
        status: 'failed',
        error_message: errorMessage,
        related_order_id: queueData.related_order_id,
        related_user_id: queueData.related_user_id,
        metadata: { ...queueData.metadata, retry_count: retryCount },
      }]);

    if (logError) console.error('Error logging email failure:', logError);

    console.log(`❌ Email failed (attempt ${retryCount}/${maxRetries}): ${queueId}`);
    if (shouldRetry) {
      console.log(`⏰ Will retry in ${Math.pow(2, retryCount) * 5} minutes`);
    }

    return true;
  } catch (error) {
    console.error('Error marking email as failed:', error);
    return false;
  }
}

/**
 * Retry failed email manually (admin action)
 * @param {string} queueId - Queue entry ID
 * @returns {Promise<boolean>} Success status
 */
export async function retryEmail(queueId) {
  try {
    const { error } = await supabase
      .from('email_queue')
      .update({
        status: 'pending',
        scheduled_at: new Date().toISOString(),
        last_error: null,
      })
      .eq('id', queueId)
      .in('status', ['failed']);

    if (error) throw error;

    console.log(`🔄 Email retry queued: ${queueId}`);
    return true;
  } catch (error) {
    console.error('Error retrying email:', error);
    return false;
  }
}

/**
 * Get email logs with filters
 * @param {Object} filters - Filter options
 * @returns {Promise<Object>} Email logs and count
 */
export async function getEmailLogs({
  status = null,
  emailType = null,
  recipientEmail = null,
  limit = 50,
  offset = 0,
}) {
  try {
    let query = supabase
      .from('email_logs')
      .select('*', { count: 'exact' })
      .order('sent_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (status) query = query.eq('status', status);
    if (emailType) query = query.eq('email_type', emailType);
    if (recipientEmail) query = query.ilike('recipient_email', `%${recipientEmail}%`);

    const { data, error, count } = await query;

    if (error) throw error;

    return { data: data || [], count: count || 0 };
  } catch (error) {
    console.error('Error fetching email logs:', error);
    return { data: [], count: 0 };
  }
}

/**
 * Get email queue stats
 * @returns {Promise<Object>} Queue statistics
 */
export async function getEmailQueueStats() {
  try {
    const [pending, processing, sent, failed] = await Promise.all([
      supabase.from('email_queue').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
      supabase.from('email_queue').select('id', { count: 'exact', head: true }).eq('status', 'processing'),
      supabase.from('email_queue').select('id', { count: 'exact', head: true }).eq('status', 'sent'),
      supabase.from('email_queue').select('id', { count: 'exact', head: true }).eq('status', 'failed'),
    ]);

    return {
      pending: pending.count || 0,
      processing: processing.count || 0,
      sent: sent.count || 0,
      failed: failed.count || 0,
      total: (pending.count || 0) + (processing.count || 0) + (sent.count || 0) + (failed.count || 0),
    };
  } catch (error) {
    console.error('Error fetching email queue stats:', error);
    return { pending: 0, processing: 0, sent: 0, failed: 0, total: 0 };
  }
}

/**
 * Generate idempotency key for order emails
 * @param {string} emailType - Email type
 * @param {string} orderId - Order ID
 * @param {string} status - Order status (optional)
 * @returns {string} Idempotency key
 */
export function generateOrderEmailIdempotencyKey(emailType, orderId, status = '') {
  return crypto
    .createHash('sha256')
    .update(`${emailType}-${orderId}-${status}`)
    .digest('hex');
}
