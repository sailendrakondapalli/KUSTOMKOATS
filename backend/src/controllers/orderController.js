import { OrderService } from '../services/orderService.js';
import { 
  sendOrderConfirmationEmail, 
  sendNewOrderNotificationToAdmin,
  sendOrderStatusUpdateEmail 
} from '../services/emailServiceEnhanced.js';

/**
 * Get user's orders
 */
export async function getMyOrders(req, res) {
  try {
    const { limit = 20, offset = 0 } = req.query;
    const { orders, count } = await OrderService.listForUser(
      req.user.id, 
      { 
        limit: parseInt(limit), 
        offset: parseInt(offset) 
      },
      req.token // Pass the user's access token for RLS
    );

    res.json({
      success: true,
      data: orders,
      count,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(error.status || 500).json({
      error: 'Failed to fetch orders',
      message: error.message
    });
  }
}

/**
 * Get all orders (admin only)
 */
export async function getAllOrders(req, res) {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    const filters = status ? { status } : {};
    const { orders, count } = await OrderService.listAll(filters, { 
      limit: parseInt(limit), 
      offset: parseInt(offset) 
    }, req.user);

    res.json({
      success: true,
      data: orders,
      count,
      limit: parseInt(limit),
      offset: parseInt(offset)
    });
  } catch (error) {
    console.error('Error fetching orders:', error);
    res.status(error.status || 500).json({
      error: 'Failed to fetch orders',
      message: error.message
    });
  }
}

/**
 * Get single order
 */
export async function getOrder(req, res) {
  try {
    const { id } = req.params;
    const order = await OrderService.get(id, req.user);

    res.json({ success: true, data: order });
  } catch (error) {
    console.error('Error fetching order:', error);

    res.status(error.status || 500).json({
      error: error.status === 404 ? 'Order not found' : 'Failed to fetch order',
      message: error.message
    });
  }
}

/**
 * Create order
 */
export async function createOrder(req, res) {
  try {
    const { items, shipping_address, payment_method, promo_code } = req.body;
    const order = await OrderService.create({
      userId: req.user.id,
      items,
      shippingAddress: shipping_address,
      paymentMethod: payment_method,
      promoCode: promo_code
    });

    // Send order confirmation emails (non-blocking)
    try {
      const userEmail = req.user.email;
      const userName = req.user.user_metadata?.full_name || req.user.email?.split('@')[0] || 'Customer';
      const orderId = order.id;
      const displayOrderId = order.display_order_id || order.id?.slice(0, 8).toUpperCase();
      
      const address = typeof shipping_address === 'string'
        ? shipping_address
        : typeof shipping_address === 'object'
        ? shipping_address
        : null;

      // Customer confirmation email
      sendOrderConfirmationEmail({
        name: userName,
        email: userEmail,
        orderId,
        displayOrderId,
        items: items.map(i => ({ 
          name: i.name || i.product_name || 'Product', 
          quantity: i.quantity, 
          price: i.price 
        })),
        subtotal: order.total_amount - (order.discount_amount || 0),
        discountAmount: order.discount_amount || 0,
        shippingCharges: 0, // Add if you have shipping charges
        total: order.total_amount,
        address,
        paymentMethod: payment_method || 'razorpay',
        relatedOrderId: orderId,
        relatedUserId: req.user.id,
      }).catch(err => console.error('Order confirmation email error:', err.message));

      // Admin notification email
      sendNewOrderNotificationToAdmin({
        orderId,
        displayOrderId,
        customerName: userName,
        customerEmail: userEmail,
        items: items.map(i => ({ 
          name: i.name || i.product_name || 'Product', 
          quantity: i.quantity, 
          price: i.price 
        })),
        total: order.total_amount,
        paymentMethod: payment_method || 'razorpay',
        relatedOrderId: orderId,
      }).catch(err => console.error('Admin order notification error:', err.message));

    } catch (emailErr) {
      console.error('Order email setup error:', emailErr.message);
    }

    res.status(201).json({
      success: true,
      data: order,
      message: 'Order created successfully'
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(error.status || 500).json({
      error: 'Failed to create order',
      message: error.message
    });
  }
}

/**
 * Update order status (admin only)
 */
export async function updateOrderStatus(req, res) {
  try {
    const { id } = req.params;
    const { status, tracking_number, courier_name, tracking_url, estimated_delivery } = req.body;
    
    // Get order before update to check previous status
    const { supabase } = await import('../config/supabase.js');
    const { data: oldOrder } = await supabase
      .from('orders')
      .select('*, order_items(*)')
      .eq('id', id)
      .single();

    // Update order status
    const order = await OrderService.updateStatus(id, status, req.user);

    // Send status update email (non-blocking) - only if status actually changed
    if (order && oldOrder && oldOrder.order_status !== status) {
      try {
        // Fetch user email
        const { data: userData } = await supabase
          .from('users')
          .select('email, name')
          .eq('id', order.user_id)
          .single();

        const userEmail = userData?.email || order.guest_email;
        const userName = userData?.name || userData?.email?.split('@')[0] || 'Customer';

        if (userEmail) {
          sendOrderStatusUpdateEmail({
            name: userName,
            email: userEmail,
            orderId: order.id,
            displayOrderId: order.display_order_id || order.id?.slice(0, 8).toUpperCase(),
            status,
            total: order.total_amount,
            trackingNumber: tracking_number || null,
            courierName: courier_name || null,
            trackingUrl: tracking_url || null,
            estimatedDelivery: estimated_delivery || null,
            relatedOrderId: order.id,
            relatedUserId: order.user_id,
          }).catch(err => console.error(`Order status email error:`, err.message));
        }
      } catch (emailErr) {
        console.error('Order status email setup error:', emailErr.message);
      }
    }

    res.json({
      success: true,
      data: order,
      message: 'Order status updated successfully'
    });
  } catch (error) {
    console.error('Error updating order:', error);

    res.status(error.status || 500).json({
      error: error.status === 404 ? 'Order not found' : 'Failed to update order',
      message: error.message
    });
  }
}
