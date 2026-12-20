// Supabase Edge Function: razorpay-webhook
// This receives Razorpay payment notifications automatically
// Deploy: supabase functions deploy razorpay-webhook

import { serve } from 'https://deno.land/std@0.168.0/http/server.ts'
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2'
import { createHmac } from 'https://deno.land/std@0.168.0/node/crypto.ts'

const RAZORPAY_WEBHOOK_SECRET = Deno.env.get('RAZORPAY_WEBHOOK_SECRET')!
const SUPABASE_URL = Deno.env.get('SUPABASE_URL')!
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!

serve(async (req) => {
  try {
    // Get webhook signature from headers
    const signature = req.headers.get('x-razorpay-signature')
    
    if (!signature) {
      console.error('Missing webhook signature')
      return new Response(JSON.stringify({ error: 'Missing signature' }), { 
        status: 400,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Get raw body
    const rawBody = await req.text()
    
    // Verify webhook signature
    const expectedSignature = createHmac('sha256', RAZORPAY_WEBHOOK_SECRET)
      .update(rawBody)
      .digest('hex')

    if (expectedSignature !== signature) {
      console.error('Invalid webhook signature')
      return new Response(JSON.stringify({ error: 'Invalid signature' }), { 
        status: 401,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Parse the webhook payload
    const payload = JSON.parse(rawBody)
    const event = payload.event
    const paymentEntity = payload.payload?.payment?.entity || {}

    console.log(`Webhook received: ${event}`)

    // Handle payment.captured event (successful payment)
    if (event === 'payment.captured') {
      const razorpayOrderId = paymentEntity.order_id
      const razorpayPaymentId = paymentEntity.id
      const amount = paymentEntity.amount
      const status = paymentEntity.status

      console.log(`Payment captured: ${razorpayPaymentId} for order ${razorpayOrderId}`)

      // Update order in database
      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

      const { data: order, error } = await supabase
        .from('orders')
        .update({
          payment_status: 'paid',
          order_status: 'confirmed',
          razorpay_payment_id: razorpayPaymentId,
          updated_at: new Date().toISOString(),
        })
        .eq('razorpay_order_id', razorpayOrderId)
        .select()
        .single()

      if (error) {
        console.error('Error updating order:', error)
        
        // If order not found by razorpay_order_id, it might be an old format
        // Try to find pending orders and update
        const { data: pendingOrders } = await supabase
          .from('orders')
          .select('*')
          .eq('payment_status', 'pending')
          .eq('razorpay_order_id', razorpayOrderId)
        
        if (pendingOrders && pendingOrders.length > 0) {
          console.log(`Found ${pendingOrders.length} pending orders matching razorpay_order_id`)
        }
        
        return new Response(JSON.stringify({ 
          success: false, 
          error: 'Order not found',
          razorpay_order_id: razorpayOrderId
        }), { 
          status: 404,
          headers: { 'Content-Type': 'application/json' }
        })
      }

      console.log(`Order ${order.id} updated successfully`)

      // Trigger payment success email notifications directly via email_queue
      try {
        // Fetch order details with user and items
        const { data: fullOrder } = await supabase
          .from('orders')
          .select(`
            *,
            user:users(*),
            order_items(*, product:products(*))
          `)
          .eq('id', order.id)
          .single()

        if (fullOrder && fullOrder.user) {
          // Queue customer payment success email
          await supabase.from('email_queue').insert({
            recipient_email: fullOrder.user.email,
            recipient_name: fullOrder.user.full_name || 'Customer',
            subject: `Payment Successful - Order #${fullOrder.order_number}`,
            html_content: `Payment confirmation email for order ${fullOrder.order_number}`,
            email_type: 'payment_success',
            status: 'pending',
            metadata: { order_id: fullOrder.id, user_id: fullOrder.user_id }
          })

          // Queue customer order confirmation email
          await supabase.from('email_queue').insert({
            recipient_email: fullOrder.user.email,
            recipient_name: fullOrder.user.full_name || 'Customer',
            subject: `Order Confirmed - #${fullOrder.order_number}`,
            html_content: `Order confirmation email for order ${fullOrder.order_number}`,
            email_type: 'order_confirmation',
            status: 'pending',
            metadata: { order_id: fullOrder.id, user_id: fullOrder.user_id }
          })

          // Queue admin notification email
          await supabase.from('email_queue').insert({
            recipient_email: Deno.env.get('ADMIN_EMAIL') || 'admin@kustomkoats.in',
            recipient_name: 'Admin',
            subject: `New Order Received - #${fullOrder.order_number}`,
            html_content: `New order notification for ${fullOrder.order_number}`,
            email_type: 'new_order_admin',
            status: 'pending',
            metadata: { order_id: fullOrder.id }
          })

          console.log('✅ Payment success emails queued')
        }
      } catch (emailError) {
        console.error('Error queueing payment success emails:', emailError)
        // Don't fail the webhook if email fails
      }

      return new Response(JSON.stringify({ 
        success: true, 
        order_id: order.id,
        message: 'Payment confirmed'
      }), { 
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // Handle payment.failed event
    if (event === 'payment.failed') {
      const razorpayOrderId = paymentEntity.order_id
      const razorpayPaymentId = paymentEntity.id
      const errorCode = paymentEntity.error_code || 'UNKNOWN'
      const errorDescription = paymentEntity.error_description || 'Payment failed'
      const errorSource = paymentEntity.error_source || 'unknown'
      const errorStep = paymentEntity.error_step || 'unknown'
      const errorReason = paymentEntity.error_reason || 'unknown'
      const amount = paymentEntity.amount || 0
      const paymentMethod = paymentEntity.method || 'unknown'
      const customerEmail = paymentEntity.email || null
      const customerPhone = paymentEntity.contact || null

      console.log(`Payment failed: ${razorpayPaymentId} for order ${razorpayOrderId}`)
      console.log(`Error: ${errorCode} - ${errorDescription}`)

      const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY)

      // Update order status
      await supabase
        .from('orders')
        .update({
          payment_status: 'failed',
          razorpay_payment_id: razorpayPaymentId,
          updated_at: new Date().toISOString(),
        })
        .eq('razorpay_order_id', razorpayOrderId)

      // Get order details for user_id
      const { data: order } = await supabase
        .from('orders')
        .select('id, user_id')
        .eq('razorpay_order_id', razorpayOrderId)
        .single()

      // Record payment failure in payment_failures table
      const { data: failureRecord, error: failureError } = await supabase
        .from('payment_failures')
        .insert({
          order_id: order?.id || null,
          razorpay_order_id: razorpayOrderId,
          razorpay_payment_id: razorpayPaymentId,
          user_id: order?.user_id || null,
          customer_email: customerEmail,
          customer_phone: customerPhone,
          customer_name: paymentEntity.card?.name || null,
          error_code: errorCode,
          error_description: errorDescription,
          error_source: errorSource,
          error_step: errorStep,
          error_reason: errorReason,
          payment_method: paymentMethod,
          amount: amount / 100, // Convert paise to rupees
          currency: paymentEntity.currency || 'INR',
          metadata: paymentEntity, // Store full error object
          failed_at: new Date().toISOString(),
        })
        .select()
        .single()

      if (failureError) {
        console.error('Error recording payment failure:', failureError)
      } else {
        console.log('Payment failure recorded successfully')
        
        // Trigger payment failure email notifications directly via email_queue
        try {
          if (order?.user_id) {
            // Get user details
            const { data: user } = await supabase
              .from('users')
              .select('email, full_name')
              .eq('id', order.user_id)
              .single()

            if (user) {
              // Queue customer payment failure email
              await supabase.from('email_queue').insert({
                recipient_email: user.email,
                recipient_name: user.full_name || 'Customer',
                subject: `Payment Failed - Order #${razorpayOrderId}`,
                html_content: `Payment failure notification for order ${razorpayOrderId}. Error: ${errorDescription}`,
                email_type: 'payment_failed_customer',
                status: 'pending',
                metadata: { 
                  order_id: order.id, 
                  payment_failure_id: failureRecord.id,
                  user_id: order.user_id 
                }
              })

              // Queue admin payment failure email
              await supabase.from('email_queue').insert({
                recipient_email: Deno.env.get('ADMIN_EMAIL') || 'admin@kustomkoats.in',
                recipient_name: 'Admin',
                subject: `Payment Failure Alert - Order #${razorpayOrderId}`,
                html_content: `Payment failure for customer ${user.email}. Error: ${errorDescription}`,
                email_type: 'payment_failed_admin',
                status: 'pending',
                metadata: { 
                  order_id: order.id, 
                  payment_failure_id: failureRecord.id 
                }
              })

              console.log('✅ Payment failure emails queued')
            }
          }
        } catch (emailError) {
          console.error('Error queueing payment failure emails:', emailError)
          // Don't fail the webhook if email fails
        }
      }

      return new Response(JSON.stringify({ 
        success: true, 
        message: 'Payment failure recorded'
      }), { 
        status: 200,
        headers: { 'Content-Type': 'application/json' }
      })
    }

    // For other events, just acknowledge
    console.log(`Unhandled event: ${event}`)
    return new Response(JSON.stringify({ 
      success: true, 
      message: 'Event received'
    }), { 
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })

  } catch (error) {
    console.error('Webhook error:', error)
    return new Response(JSON.stringify({ 
      success: false, 
      error: error.message 
    }), { 
      status: 500,
      headers: { 'Content-Type': 'application/json' }
    })
  }
})
