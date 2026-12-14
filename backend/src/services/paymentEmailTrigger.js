import { supabase } from '../../config/supabase.js';
import {
  sendPaymentSuccessEmail,
  sendPaymentFailureEmail,
  sendPaymentFailureAdminEmail,
  sendOrderConfirmationEmail,
  sendNewOrderNotificationToAdmin,
} from './emailServiceEnhanced.js';

/**
 * Handle payment success - Send emails to customer and admin
 * This should be called after payment is confirmed
 */
export async function handlePaymentSuccess({ orderId, userId }) {
  try {
    console.log(`📧 Sending payment success emails for order ${orderId}`);

    // Fetch order details with user and items
    const { data: order, error } = await supabase
      .from('orders')
      .select(`
        *,
        order_items (
          *,
          products (
            name,
            product_name
          )
        ),
        profiles!orders_user_id_fkey (
          email,
          full_name,
          phone
        )
      `)
      .eq('id', orderId)
      .single();

    if (error || !order) {
      console.error('Error fetching order for payment success email:', error);
      return { success: false, error: 'Order not found' };
    }

    const customerEmail = order.profiles?.email;
    const customerName = order.profiles?.full_name || 'Customer';
    const displayOrderId = order.display_order_id || order.id;

    if (!customerEmail) {
      console.error('No customer email found for order:', orderId);
      return { success: false, error: 'Customer email not found' };
    }

    // Prepare items for email
    const items = (order.order_items || []).map(item => ({
      name: item.products?.name || item.products?.product_name || 'Product',
      product_name: item.products?.name || item.products?.product_name || 'Product',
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

    // Send new order notification to admin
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
          order_items (
            *,
            products (
              name,
              product_name
            )
          )
        ),
        profiles!payment_failures_user_id_fkey (
          email,
          full_name,
          phone
        )
      `)
      .eq('id', paymentFailureId)
      .single();

    if (failureError || !failure) {
      console.error('Error fetching payment failure:', failureError);
      return { success: false, error: 'Payment failure record not found' };
    }

    const customerEmail = failure.customer_email || failure.profiles?.email;
    const customerName = failure.customer_name || failure.profiles?.full_name || 'Customer';
    const customerPhone = failure.customer_phone || failure.profiles?.phone;
    const order = failure.orders;
    const displayOrderId = order?.display_order_id || order?.id || 'N/A';

    if (!customerEmail) {
      console.error('No customer email found for payment failure:', paymentFailureId);
      return { success: false, error: 'Customer email not found' };
    }

    // Prepare items for email
    const items = order?.order_items ? order.order_items.map(item => ({
      name: item.products?.name || item.products?.product_name || 'Product',
      product_name: item.products?.name || item.products?.product_name || 'Product',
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

    // Send payment failure notification to admin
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

    console.log(`✅ Payment failure emails sent for order ${orderId}`);
    return { success: true };
  } catch (error) {
    console.error('Error sending payment failure emails:', error);
    return { success: false, error: error.message };
  }
}
