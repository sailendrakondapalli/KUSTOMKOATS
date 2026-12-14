import express from 'express';
import { body } from 'express-validator';
import { handleValidationErrors } from '../middleware/validation.js';
import { handlePaymentSuccess, handlePaymentFailure } from '../src/services/paymentEmailTrigger.js';

const router = express.Router();

// Middleware to verify requests from Supabase Edge Functions
// In production, you should use a secret key to verify requests
function verifyEdgeFunctionRequest(req, res, next) {
  const authHeader = req.headers.authorization;
  const expectedSecret = process.env.EDGE_FUNCTION_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ error: 'Unauthorized' });
  }
  
  const token = authHeader.substring(7);
  if (token !== expectedSecret) {
    return res.status(401).json({ error: 'Invalid credentials' });
  }
  
  next();
}

/**
 * Trigger payment success emails
 * Called by Supabase Edge Function after payment confirmation
 */
router.post('/payment-success',
  verifyEdgeFunctionRequest,
  body('orderId').isString().notEmpty(),
  body('userId').optional().isString(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { orderId, userId } = req.body;
      
      console.log(`📧 Payment success notification trigger for order: ${orderId}`);
      
      const result = await handlePaymentSuccess({ orderId, userId });
      
      if (result.success) {
        res.json({ 
          success: true, 
          message: 'Payment success emails sent'
        });
      } else {
        res.status(500).json({ 
          success: false, 
          error: result.error 
        });
      }
    } catch (error) {
      console.error('Error in payment success notification:', error);
      res.status(500).json({ 
        error: 'Failed to send payment success notifications',
        message: error.message 
      });
    }
  }
);

/**
 * Trigger payment failure emails
 * Called by Supabase Edge Function after payment failure
 */
router.post('/payment-failure',
  verifyEdgeFunctionRequest,
  body('orderId').optional().isString(),
  body('paymentFailureId').isString().notEmpty(),
  body('userId').optional().isString(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { orderId, paymentFailureId, userId } = req.body;
      
      console.log(`📧 Payment failure notification trigger for failure ID: ${paymentFailureId}`);
      
      const result = await handlePaymentFailure({ 
        orderId, 
        paymentFailureId, 
        userId 
      });
      
      if (result.success) {
        res.json({ 
          success: true, 
          message: 'Payment failure emails sent'
        });
      } else {
        res.status(500).json({ 
          success: false, 
          error: result.error 
        });
      }
    } catch (error) {
      console.error('Error in payment failure notification:', error);
      res.status(500).json({ 
        error: 'Failed to send payment failure notifications',
        message: error.message 
      });
    }
  }
);

export default router;
