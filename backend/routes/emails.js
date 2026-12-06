import express from 'express';
import { body, query, param } from 'express-validator';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';
import { 
  getEmailLogs, 
  getEmailQueueStats, 
  retryEmail 
} from '../src/services/emailQueueService.js';
import { verifySMTPConnection } from '../src/services/emailServiceEnhanced.js';
import { processEmailQueue, getProcessorStatus } from '../src/services/emailQueueProcessor.js';
import { supabase } from '../config/supabase.js';

const router = express.Router();

// ============================================
// ADMIN: EMAIL QUEUE STATS
// ============================================

router.get('/stats',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const stats = await getEmailQueueStats();
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Error fetching email stats:', error);
      res.status(500).json({
        error: 'Failed to fetch email stats',
        message: error.message,
      });
    }
  }
);

// ============================================
// ADMIN: EMAIL LOGS
// ============================================

router.get('/logs',
  authenticateToken,
  requireAdmin,
  query('status').optional().isString(),
  query('email_type').optional().isString(),
  query('recipient_email').optional().isString(),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 }),
  handleValidationErrors,
  async (req, res) => {
    try {
      const {
        status,
        email_type: emailType,
        recipient_email: recipientEmail,
        limit = 50,
        offset = 0,
      } = req.query;

      const result = await getEmailLogs({
        status,
        emailType,
        recipientEmail,
        limit: parseInt(limit),
        offset: parseInt(offset),
      });

      res.json({
        success: true,
        data: result.data,
        count: result.count,
        limit: parseInt(limit),
        offset: parseInt(offset),
      });
    } catch (error) {
      console.error('Error fetching email logs:', error);
      res.status(500).json({
        error: 'Failed to fetch email logs',
        message: error.message,
      });
    }
  }
);

// ============================================
// ADMIN: EMAIL QUEUE
// ============================================

router.get('/queue',
  authenticateToken,
  requireAdmin,
  query('status').optional().isIn(['pending', 'processing', 'sent', 'failed']),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 }),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { status, limit = 50, offset = 0 } = req.query;

      let query = supabase
        .from('email_queue')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(offset, offset + parseInt(limit) - 1);

      if (status) {
        query = query.eq('status', status);
      }

      const { data, error, count } = await query;

      if (error) throw error;

      res.json({
        success: true,
        data: data || [],
        count: count || 0,
        limit: parseInt(limit),
        offset: parseInt(offset),
      });
    } catch (error) {
      console.error('Error fetching email queue:', error);
      res.status(500).json({
        error: 'Failed to fetch email queue',
        message: error.message,
      });
    }
  }
);

// ============================================
// ADMIN: RETRY FAILED EMAIL
// ============================================

router.post('/retry/:id',
  authenticateToken,
  requireAdmin,
  param('id').isUUID(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { id } = req.params;

      const success = await retryEmail(id);

      if (!success) {
        return res.status(400).json({
          error: 'Failed to retry email',
          message: 'Email may not exist or is not in a retryable state',
        });
      }

      res.json({
        success: true,
        message: 'Email queued for retry',
      });
    } catch (error) {
      console.error('Error retrying email:', error);
      res.status(500).json({
        error: 'Failed to retry email',
        message: error.message,
      });
    }
  }
);

// ============================================
// ADMIN: VERIFY SMTP CONNECTION
// ============================================

router.get('/test-connection',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const result = await verifySMTPConnection();
      
      if (result.success) {
        res.json({
          success: true,
          message: 'SMTP connection verified successfully',
          details: {
            host: process.env.SMTP_HOST,
            port: process.env.SMTP_PORT,
            user: process.env.SMTP_USER,
          },
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'SMTP connection failed',
          message: result.message,
        });
      }
    } catch (error) {
      console.error('Error testing SMTP connection:', error);
      res.status(500).json({
        error: 'Failed to test SMTP connection',
        message: error.message,
      });
    }
  }
);

// ============================================
// ADMIN: SEND TEST EMAIL
// ============================================

router.post('/send-test',
  authenticateToken,
  requireAdmin,
  body('recipient_email').isEmail().normalizeEmail(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { recipient_email } = req.body;

      // Import sendEmailQueued here to avoid circular dependency
      const { sendEmailQueued } = await import('../src/services/emailServiceEnhanced.js');

      const content = `
        <h2 style="margin: 0 0 16px 0; color: #000; font-size: 24px;">SMTP Test Email</h2>
        
        <p style="margin: 0 0 16px 0; color: #555; font-size: 16px; line-height: 1.6;">
          This is a test email from KUSTOM KOATS email system.
        </p>

        <div style="background: #d4edda; padding: 20px; border-radius: 8px; border-left: 4px solid #28a745; margin: 24px 0;">
          <p style="margin: 0; color: #155724; font-size: 14px; line-height: 1.6;">
            <strong>✓ SMTP Configuration Working</strong><br>
            If you're reading this, your Hostinger SMTP configuration is working correctly!
          </p>
        </div>

        <table style="width: 100%; border-collapse: collapse; margin: 24px 0;">
          <tr>
            <td style="padding: 8px 0; color: #666; font-size: 13px;">SMTP Host:</td>
            <td style="padding: 8px 0; color: #000; font-size: 13px; font-weight: 600;">${process.env.SMTP_HOST}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666; font-size: 13px;">SMTP Port:</td>
            <td style="padding: 8px 0; color: #000; font-size: 13px; font-weight: 600;">${process.env.SMTP_PORT}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666; font-size: 13px;">From:</td>
            <td style="padding: 8px 0; color: #000; font-size: 13px; font-weight: 600;">${process.env.SMTP_USER}</td>
          </tr>
          <tr>
            <td style="padding: 8px 0; color: #666; font-size: 13px;">Sent At:</td>
            <td style="padding: 8px 0; color: #000; font-size: 13px; font-weight: 600;">${new Date().toLocaleString('en-IN')}</td>
          </tr>
        </table>
      `;

      // Use email template
      const { escapeHtml } = await import('../src/utils/helpers.js');
      
      const fullHtml = `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>KUSTOM KOATS - Test Email</title>
</head>
<body style="margin: 0; padding: 0; background-color: #f5f5f5; font-family: Arial, sans-serif;">
  <table role="presentation" style="width: 100%; border-collapse: collapse;">
    <tr>
      <td align="center" style="padding: 40px 20px;">
        <table role="presentation" style="width: 100%; max-width: 600px; border-collapse: collapse; background: #ffffff; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.1);">
          <tr>
            <td style="background: #000000; padding: 32px; text-align: center;">
              <h1 style="margin: 0; color: #ffffff; font-size: 28px; letter-spacing: 2px; font-weight: 700;">KUSTOM KOATS</h1>
            </td>
          </tr>
          <tr>
            <td style="padding: 40px 32px;">
              ${content}
            </td>
          </tr>
          <tr>
            <td style="background: #CA2A31; padding: 24px 32px; text-align: center;">
              <p style="margin: 0 0 8px 0; color: #ffffff; font-size: 14px; font-weight: 600;">KUSTOM KOATS</p>
              <p style="margin: 0; color: rgba(255,255,255,0.7); font-size: 12px;">Test Email from Email Management System</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
      `.trim();

      const result = await sendEmailQueued({
        to: recipient_email,
        recipientName: 'Admin',
        emailType: 'test_email',
        subject: 'SMTP Test Email — KUSTOM KOATS',
        html: fullHtml,
        priority: 1, // Highest priority
        metadata: { test: true, sentBy: req.user.email },
      });

      if (result.success) {
        res.json({
          success: true,
          message: `Test email queued successfully to ${recipient_email}`,
          queueId: result.queueId,
        });
      } else {
        res.status(500).json({
          success: false,
          error: 'Failed to queue test email',
          message: result.error,
        });
      }
    } catch (error) {
      console.error('Error sending test email:', error);
      res.status(500).json({
        error: 'Failed to send test email',
        message: error.message,
      });
    }
  }
);

// ============================================
// ADMIN: PROCESS QUEUE MANUALLY
// ============================================

router.post('/process-queue',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      // Trigger queue processing manually
      processEmailQueue().catch(console.error);

      res.json({
        success: true,
        message: 'Email queue processing triggered',
      });
    } catch (error) {
      console.error('Error triggering queue processing:', error);
      res.status(500).json({
        error: 'Failed to trigger queue processing',
        message: error.message,
      });
    }
  }
);

// ============================================
// ADMIN: GET PROCESSOR STATUS
// ============================================

router.get('/processor-status',
  authenticateToken,
  requireAdmin,
  async (req, res) => {
    try {
      const status = getProcessorStatus();
      res.json({
        success: true,
        data: status,
      });
    } catch (error) {
      console.error('Error getting processor status:', error);
      res.status(500).json({
        error: 'Failed to get processor status',
        message: error.message,
      });
    }
  }
);

export default router;
