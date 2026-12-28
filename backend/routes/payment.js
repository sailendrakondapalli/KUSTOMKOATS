/**
 * Payment routes - Handle Razorpay payment verification
 */

import express from 'express';
import crypto from 'crypto';
import { supabase } from '../config/supabase.js';

const router = express.Router();

/**
 * POST /api/payment/verify-razorpay
 * Verify Razorpay payment signature and update order
 */
router.post(['/verify', '/verify-razorpay'], async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature,
      order_id,
    } = req.body;

    // Validate required fields
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature || !order_id) {
      return res.status(400).json({
        success: false,
        error: 'Missing required payment parameters',
      });
    }

    // Check if RAZORPAY_KEY_SECRET is loaded
    if (!process.env.RAZORPAY_KEY_SECRET) {
      console.error('❌ CRITICAL: RAZORPAY_KEY_SECRET is not set in environment');
      return res.status(500).json({
        success: false,
        error: 'Server configuration error: Payment verification key not configured',
      });
    }

    console.log('✅ RAZORPAY_KEY_SECRET is loaded');

    // Verify signature
    const text = `${razorpay_order_id}|${razorpay_payment_id}`;
    const generatedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(text)
      .digest('hex');

    if (generatedSignature !== razorpay_signature) {
      console.error('❌ Payment signature verification failed');
      return res.status(400).json({
        success: false,
        error: 'Invalid payment signature',
      });
    }

    console.log('✅ Payment signature verified for order:', order_id);

    // Use RPC function to bypass COALESCE type mismatch in views/RLS
    const { data: order, error: rpcError } = await supabase
      .rpc('update_order_payment_status', {
        p_order_id: order_id,
        p_payment_status: 'paid',
        p_order_status: 'confirmed',
        p_razorpay_payment_id: razorpay_payment_id,
        p_razorpay_order_id: razorpay_order_id,
        p_razorpay_signature: razorpay_signature,
      });

    if (rpcError) {
      console.error('❌ Payment update error:', rpcError);
      return res.status(500).json({
        success: false,
        error: 'Failed to update order',
        details: rpcError.message,
      });
    }

    if (!order) {
      console.error('❌ Order not found:', order_id);
      return res.status(404).json({
        success: false,
        error: 'Order not found',
      });
    }

    console.log('✅ Order updated successfully:', order_id);
    console.log('📧 Emails queued automatically via RPC function');

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    console.error('❌ Payment verification error:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Payment verification failed',
    });
  }
});

/**
 * POST /api/payment/create-razorpay-order
 * Create a Razorpay order
 */
router.post('/create-razorpay-order', async (req, res) => {
  try {
    const { amount, currency = 'INR', receipt } = req.body;

    if (!amount) {
      return res.status(400).json({
        success: false,
        error: 'Amount is required',
      });
    }

    // Import Razorpay dynamically
    const Razorpay = (await import('razorpay')).default;

    const razorpay = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });

    const order = await razorpay.orders.create({
      amount: parseInt(amount) * 100, // Convert to paise
      currency,
      receipt: receipt || `receipt_${Date.now()}`,
    });

    console.log('✅ Razorpay order created:', order.id);

    res.json({
      success: true,
      order,
    });
  } catch (error) {
    console.error('❌ Error creating Razorpay order:', error);
    res.status(500).json({
      success: false,
      error: error.message || 'Failed to create payment order',
    });
  }
});

export default router;
