import { 
  getPendingEmails, 
  markEmailProcessing, 
  markEmailSent, 
  markEmailFailed 
} from './emailQueueService.js';
import { sendEmailDirect } from './emailServiceEnhanced.js';

let isProcessing = false;
let processorInterval = null;

/**
 * Process email queue
 * Fetches pending emails and sends them
 */
export async function processEmailQueue() {
  if (isProcessing) {
    console.log('⏭️  Email queue processor already running, skipping...');
    return;
  }

  isProcessing = true;

  try {
    // Get pending emails
    const pendingEmails = await getPendingEmails(5); // Process 5 at a time

    if (pendingEmails.length === 0) {
      // No pending emails
      return;
    }

    console.log(`📧 Processing ${pendingEmails.length} pending email(s)...`);

    // Process each email
    for (const queueEntry of pendingEmails) {
      try {
        // Mark as processing
        const marked = await markEmailProcessing(queueEntry.id);
        if (!marked) {
          console.warn(`⚠️  Failed to mark email as processing: ${queueEntry.id}`);
          continue;
        }

        // Send email
        const result = await sendEmailDirect({
          to: queueEntry.recipient_email,
          subject: queueEntry.subject,
          html: queueEntry.html_content,
          plainText: queueEntry.plain_text_content,
          replyTo: queueEntry.reply_to,
        });

        // Mark as sent
        await markEmailSent(queueEntry.id, result.response);
        console.log(`✅ Sent: ${queueEntry.email_type} → ${queueEntry.recipient_email}`);

      } catch (error) {
        // Mark as failed
        await markEmailFailed(queueEntry.id, error.message);
        console.error(`❌ Failed: ${queueEntry.email_type} → ${queueEntry.recipient_email}:`, error.message);
      }
    }

  } catch (error) {
    console.error('Error processing email queue:', error);
  } finally {
    isProcessing = false;
  }
}

/**
 * Start email queue processor
 * Processes queue every minute
 */
export function startEmailQueueProcessor(intervalMs = 60000) {
  if (processorInterval) {
    console.log('⚠️  Email queue processor already running');
    return;
  }

  console.log('🚀 Starting email queue processor...');
  
  // Process immediately on start
  processEmailQueue().catch(console.error);

  // Then process every interval
  processorInterval = setInterval(() => {
    processEmailQueue().catch(console.error);
  }, intervalMs);

  console.log(`✅ Email queue processor started (interval: ${intervalMs}ms)`);
}

/**
 * Stop email queue processor
 */
export function stopEmailQueueProcessor() {
  if (processorInterval) {
    clearInterval(processorInterval);
    processorInterval = null;
    console.log('🛑 Email queue processor stopped');
  }
}

/**
 * Get processor status
 */
export function getProcessorStatus() {
  return {
    running: processorInterval !== null,
    processing: isProcessing,
  };
}
