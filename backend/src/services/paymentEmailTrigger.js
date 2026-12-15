import { supabase } from '../../config/supabase.js';
import {
  sendPaymentSuccessEmail,
  sendPaymentFailureEmail,
  sendPaymentFailureAdminEmail,
  sendOrderConfirmationEmail,
  sendNewOrderNotificationToAdmin,
} from './emailServiceEnhanced.js';
import { 
  getActiveAdmins, 
  createAdminNotification, 
  sendNotification 
} from './notificationEngine.js';

/**
 * Handle payment success - Send emails to customer and admin
 * This should be called after payment is confirmed
 */
export async function handlePaymentSuccess({ orderId, userId }) {
  try {
    console.log(`📧 Sending payment success emails for order ${orderId}`);

    // Fetch order details with items
    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          *,
          products (
            name
          )
        )
      `)
      .eq('id', orderId)
      .single();

    if (error || !order) {
      console.error('Error fetching order for payment success email:', error);
      return { success: false, error: 'Order not found' };
    }

    // Get customer details from orders table (guest checkout fields)
    let customerEmail = order.guest_email; 
    let customerName = order.guest_name || 'Customer';
    let customerPhone = order.guest_phone;

    // If user_id exists, try to get details from users table (registered users)
    if (order.user_id) {
      const { data: user } = await supabase
        .from('users')
        .select('email, name, phone')
        .eq('id', order.user_id)
        .single();
      
      if (user) {
        customerEmail = user.email || customerEmail;
        customerName = user.name || customerName;
        customerPhone = user.phone || customerPhone;
      }
    }

    const displayOrderId = order.display_order_id || order.id;

    if (!customerEmail) {
      console.error('No customer email found for order:', orderId);
      console.log('Order type:', order.order_type, '| Guest name:', order.guest_name);
      return { success: false, error: 'Customer email not found' };
    }

    // Prepare items for email
    const items = (order.order_items || []).map(item => ({
      name: item.products?.name || 'Product',
      product_name: item.products?.name || 'Product',
      quantity: item.quantity,
      price: item.price_at_purchase || item.price,
    }));

    // Send payment success email to customer
    await sendPaymentSuccessEmail({
      name: customerName,
      email: customerEmail,
      orderId: order.id,
      displayOrderId: displayOrderId,
      amount: order.total_amount || order.total,
      paymentMethod: order.payment_method || 'Razorpay',
      paymentId: order.razorpay_payment_id,
      transactionDate: order.updated_at || order.created_at,
      relatedOrderId: order.id,
      relatedUserId: userId,
    });

    // Send order confirmation email to customer
    await sendOrderConfirmationEmail({
      name: customerName,
      email: customerEmail,
      orderId: order.id,
      displayOrderId: displayOrderId,
      items: items,
      subtotal: order.subtotal || order.total_amount,
      discountAmount: order.discount_amount || 0,
      shippingCharges: order.shipping_charges || 0,
      total: order.total_amount || order.total,
      address: order.shipping_address || order.address,
      paymentMethod: order.payment_method || 'Razorpay',
      relatedOrderId: order.id,
      relatedUserId: userId,
    });

    // Send new order notification to admin(s) - using centralized notification engine
    await sendNewOrderNotificationToAdmin({
      orderId: order.id,
      displayOrderId: displayOrderId,
      customerName: customerName,
      customerEmail: customerEmail,
      items: items,
      total: order.total_amount || order.total,
      paymentMethod: order.payment_method || 'Razorpay',
      relatedOrderId: order.id,
    });

    // Create admin dashboard notification
    await createAdminNotification({
      eventType: 'payment_success',
      severity: 'SUCCESS',
      title: `New Order #${displayOrderId}`,
      message: `Payment successful for order from ${customerName} (${customerEmail}). Amount: ₹${(order.total_amount || order.total).toLocaleString('en-IN')}`,
      relatedOrderId: order.id,
      relatedUserId: userId,
      metadata: {
        customerName,
        customerEmail,
        amount: order.total_amount || order.total,
        itemCount: items.length,
      },
      actionUrl: `/admin/orders/${order.id}`,
    });

    console.log(`✅ Payment success emails sent for order ${orderId}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending payment success emails:', error);
    return { success: false, error: error.message };
  }
}

/**
 * Handle payment failure - Send emails to customer and admin
 * This should be called when payment fails
 */
export async function handlePaymentFailure({ orderId, paymentFailureId, userId }) {
  try {
    console.log(`📧 Sending payment failure emails for order ${orderId}`);

    // Fetch payment failure details
    const { data: failure, error: failureError } = await supabase
      .from('payment_failures')
      .select(`
        *,
        orders (
          id,
          display_order_id,
          total_amount,
          total,
          guest_email,
          guest_name,
          guest_phone,
          order_items (
            *,
            products (
              name
            )
          )
        )
      `)
      .eq('id', paymentFailureId)
      .single();

    if (failureError || !failure) {
      console.error('Error fetching payment failure:', failureError);
      return { success: false, error: 'Payment failure record not found' };
    }

    const order = failure.orders;
    
    // Get customer details - priority: failure record > order record > user table
    let customerEmail = failure.customer_email || order?.guest_email;
    let customerName = failure.customer_name || order?.guest_name || 'Customer';
    let customerPhone = failure.customer_phone || order?.guest_phone;
    
    // If user_id exists, try to get details from users table
    if (failure.user_id) {
      const { data: user } = await supabase
        .from('users')
        .select('email, name, phone')
        .eq('id', failure.user_id)
        .single();
      
      if (user) {
        customerEmail = customerEmail || user.email;
        customerName = user.name || customerName;
        customerPhone = user.phone || customerPhone;
      }
    }
    
    const displayOrderId = order?.display_order_id || order?.id || 'N/A';

    if (!customerEmail) {
      console.error('No customer email found for payment failure:', paymentFailureId);
      return { success: false, error: 'Customer email not found' };
    }

    // Prepare items for email
    const items = order?.order_items ? order.order_items.map(item => ({
      name: item.products?.name || 'Product',
      product_name: item.products?.name || 'Product',
      quantity: item.quantity,
      price: item.price_at_purchase || item.price,
    })) : [];

    // Send payment failure email to customer
    await sendPaymentFailureEmail({
      name: customerName,
      email: customerEmail,
      orderId: order?.id || orderId,
      displayOrderId: displayOrderId,
      amount: failure.amount,
      errorCode: failure.error_code,
      errorReason: failure.error_description || failure.error_reason,
      paymentMethod: failure.payment_method,
      relatedOrderId: order?.id || orderId,
      relatedUserId: userId || failure.user_id,
    });

    // Send payment failure notification to admin(s) - using centralized notification engine
    await sendPaymentFailureAdminEmail({
      orderId: order?.id || orderId,
      displayOrderId: displayOrderId,
      customerName: customerName,
      customerEmail: customerEmail,
      customerPhone: customerPhone,
      amount: failure.amount,
      errorCode: failure.error_code,
      errorReason: failure.error_description || failure.error_reason,
      paymentMethod: failure.payment_method,
      items: items,
      paymentFailureId: failure.id,
      relatedOrderId: order?.id || orderId,
    });

    // Create admin dashboard notification for payment failure
    await createAdminNotification({
      eventType: 'payment_failed',
      severity: 'WARNING',
      title: `Payment Failed - Order #${displayOrderId}`,
      message: `Payment failed for ${customerName} (${customerEmail}). Error: ${failure.error_code} - ${failure.error_description || failure.error_reason}`,
      relatedOrderId: order?.id || orderId,
      relatedUserId: userId || failure.user_id,
      relatedPaymentFailureId: failure.id,
      metadata: {
        customerName,
        customerEmail,
        amount: failure.amount,
        errorCode: failure.error_code,
        errorReason: failure.error_description || failure.error_reason,
        paymentMethod: failure.payment_method,
      },
      actionUrl: `/admin/payment-failures`,
    });

    console.log(`✅ Payment failure emails sent for order ${orderId}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending payment failure emails:', error);
    return { success: false, error: error.message };
  }
}
