import express from 'express';
import { body, param, query } from 'express-validator';
import { supabase } from '../config/supabase.js';
import { authenticateToken, requireAdmin } from '../middleware/auth.js';
import { handleValidationErrors } from '../middleware/validation.js';
import { sendOrderStatusUpdateEmail } from '../src/services/emailServiceEnhanced.js';

const router = express.Router();

// Get user's orders
router.get('/my-orders',
  authenticateToken,
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 }),
  handleValidationErrors,
  async (req, res) => {
    console.log('[MY-ORDERS] ===== ROUTE HIT =====');
    console.log('[MY-ORDERS] User ID:', req.user?.id);
    
    try {
      const { limit = 20, offset = 0 } = req.query;
      console.log('[MY-ORDERS] Query params - limit:', limit, 'offset:', offset);

      // First, get orders with order_items
      console.log('[MY-ORDERS] Fetching orders from database...');
      const { data: orders, error: ordersError, count } = await supabase
        .from('orders')
        .select('*, order_items(*)', { count: 'exact' })
        .eq('user_id', req.user.id)
        .range(offset, offset + limit - 1)
        .order('created_at', { ascending: false });

      console.log('[MY-ORDERS] Database query complete. Orders:', orders?.length, 'Error:', ordersError);
      
      if (ordersError) throw ordersError;

      // Manually fetch products for each order item
      if (orders && orders.length > 0) {
        console.log(`[MY-ORDERS] Processing ${orders.length} orders to attach products`);
        for (const order of orders) {
          if (order.order_items && order.order_items.length > 0) {
            // Get all product IDs from this order's items
            const productIds = order.order_items.map(item => item.product_id).filter(Boolean);
            console.log(`[MY-ORDERS] Order ${order.display_order_id}: Found ${productIds.length} product IDs:`, productIds);
            
            if (productIds.length > 0) {
              // Fetch products
              const { data: products, error: productsError } = await supabase
                .from('products')
                .select('*')
                .in('id', productIds);
              
              console.log(`[MY-ORDERS] Fetched ${products?.length || 0} products`);
              if (productsError) {
                console.error(`[MY-ORDERS] Error fetching products:`, productsError);
              }
              
              if (!productsError && products) {
                // Map products to order items
                order.order_items = order.order_items.map(item => {
                  const product = products.find(p => p.id === item.product_id);
                  console.log(`[MY-ORDERS] Mapping product for item ${item.id}: ${product ? product.name : 'NOT FOUND'}`);
                  return {
                    ...item,
                    products: product || null
                  };
                });
              }
            }
          }
        }
        console.log(`[MY-ORDERS] Finished processing. First order has products:`, orders[0]?.order_items?.[0]?.products ? 'YES' : 'NO');
      }

      res.json({ 
        success: true, 
        data: orders,
        count,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
    } catch (error) {
      console.error('Error fetching orders:', error);
      res.status(500).json({ 
        error: 'Failed to fetch orders', 
        message: error.message 
      });
    }
  }
);

// Get all orders (admin only)
router.get('/',
  authenticateToken,
  requireAdmin,
  query('status').optional().isString(),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('offset').optional().isInt({ min: 0 }),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { status, limit = 50, offset = 0 } = req.query;

      let query = supabase
        .from('orders')
        .select('*, order_items(*), users(email, name)', { count: 'exact' })
        .range(offset, offset + limit - 1)
        .order('created_at', { ascending: false });

      if (status) {
        query = query.eq('status', status);
      }

      const { data, error, count } = await query;

      if (error) throw error;

      res.json({ 
        success: true, 
        data,
        count,
        limit: parseInt(limit),
        offset: parseInt(offset)
      });
    } catch (error) {
      console.error('Error fetching orders:', error);
      res.status(500).json({ 
        error: 'Failed to fetch orders', 
        message: error.message 
      });
    }
  }
);

// Get single order
router.get('/:id',
  authenticateToken,
  param('id').isUUID(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { id } = req.params;

      const { data, error } = await supabase
        .from('orders')
        .select('*, order_items(*, products(*))')
        .eq('id', id)
        .single();

      if (error) {
        if (error.code === 'PGRST116') {
          return res.status(404).json({ 
            error: 'Order not found' 
          });
        }
        throw error;
      }

      // Check if user owns this order or is admin
      const { data: userProfile } = await supabase
        .from('users')
        .select('role')
        .eq('id', req.user.id)
        .single();

      if (data.user_id !== req.user.id && userProfile?.role !== 'admin') {
        return res.status(403).json({ 
          error: 'Forbidden', 
          message: 'You do not have access to this order' 
        });
      }

      res.json({ success: true, data });
    } catch (error) {
      console.error('Error fetching order:', error);
      res.status(500).json({ 
        error: 'Failed to fetch order', 
        message: error.message 
      });
    }
  }
);

// Create order
router.post('/',
  authenticateToken,
  body('items').isArray().notEmpty(),
  body('items.*.product_id').isUUID(),
  body('items.*.quantity').isInt({ min: 1 }),
  body('items.*.price').isNumeric(),
  body('shipping_address').isObject(),
  body('payment_method').isString(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { items, shipping_address, payment_method, promo_code } = req.body;

      // Generate custom order ID
      const { data: lastOrder } = await supabase
        .from('orders')
        .select('display_order_id')
        .order('created_at', { ascending: false })
        .limit(1)
        .single();

      let orderNumber = 1;
      if (lastOrder && lastOrder.display_order_id) {
        const match = lastOrder.display_order_id.match(/KK-OI-(\d+)/);
        if (match) {
          orderNumber = parseInt(match[1]) + 1;
        }
      }
      const display_order_id = `KK-OI-${String(orderNumber).padStart(3, '0')}`;

      // Calculate total
      let total = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

      // Apply promo code if provided
      let discount = 0;
      if (promo_code) {
        const { data: promo, error: promoError } = await supabase
          .from('promo_codes')
          .select('*')
          .eq('code', promo_code)
          .eq('is_active', true)
          .single();

        if (!promoError && promo) {
          // Check if promo is valid
          const now = new Date();
          const validFrom = new Date(promo.valid_from);
          const validUntil = new Date(promo.valid_until);

          if (now >= validFrom && now <= validUntil) {
            if (promo.discount_type === 'percentage') {
              discount = (total * promo.discount_value) / 100;
            } else {
              discount = promo.discount_value;
            }
          }
        }
      }

      const finalTotal = total - discount;

      // Create order
      const { data: order, error: orderError } = await supabase
        .from('orders')
        .insert([{
          user_id: req.user.id,
          total: finalTotal,
          discount,
          shipping_address,
          payment_method,
          status: 'pending',
          promo_code: promo_code || null,
          display_order_id
        }])
        .select()
        .single();

      if (orderError) throw orderError;

      // Create order items
      const orderItems = items.map(item => ({
        order_id: order.id,
        product_id: item.product_id,
        quantity: item.quantity,
        price: item.price
      }));

      const { error: itemsError } = await supabase
        .from('order_items')
        .insert(orderItems);

      if (itemsError) throw itemsError;

      res.status(201).json({ 
        success: true, 
        data: order,
        message: 'Order created successfully' 
      });
    } catch (error) {
      console.error('Error creating order:', error);
      res.status(500).json({ 
        error: 'Failed to create order', 
        message: error.message 
      });
    }
  }
);

// Update order status (admin only)
router.patch('/:id/status',
  authenticateToken,
  requireAdmin,
  param('id').isUUID(),
  body('status').isIn(['pending', 'processing', 'shipped', 'delivered', 'cancelled']),
  body('tracking_number').optional().isString(),
  body('courier_name').optional().isString(),
  body('tracking_url').optional().isString(),
  body('cancellation_reason').optional().isString(),
  handleValidationErrors,
  async (req, res) => {
    try {
      const { id } = req.params;
      const { 
        status, 
        tracking_number, 
        courier_name, 
        tracking_url,
        cancellation_reason 
      } = req.body;

      // Get order with user details before update
      const { data: orderBefore, error: fetchError } = await supabase
        .from('orders')
        .select(`
          *,
          users!orders_user_id_fkey (
            email,
            name
          )
        `)
        .eq('id', id)
        .single();

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          return res.status(404).json({ 
            error: 'Order not found' 
          });
        }
        throw fetchError;
      }

      // Prepare update data
      const updateData = { 
        order_status: status,
        updated_at: new Date().toISOString()
      };

      if (tracking_number) updateData.tracking_number = tracking_number;
      if (courier_name) updateData.courier_name = courier_name;
      if (tracking_url) updateData.tracking_url = tracking_url;
      if (cancellation_reason) updateData.cancellation_reason = cancellation_reason;

      // Update order
      const { data, error } = await supabase
        .from('orders')
        .update(updateData)
        .eq('id', id)
        .select()
        .single();

      if (error) {
        throw error;
      }

      // Send status update email to customer
      if (orderBefore.users?.email) {
        try {
          await sendOrderStatusUpdateEmail({
            name: orderBefore.users.name || 'Customer',
            email: orderBefore.users.email,
            orderId: data.id,
            displayOrderId: data.display_order_id || data.id,
            status: status,
            total: data.total_amount || data.total,
            trackingNumber: tracking_number || data.tracking_number || null,
            courierName: courier_name || data.courier_name || null,
            trackingUrl: tracking_url || data.tracking_url || null,
            estimatedDelivery: data.estimated_delivery || null,
            cancellationReason: cancellation_reason || data.cancellation_reason || null,
            relatedOrderId: data.id,
            relatedUserId: data.user_id,
          });
          console.log(`✅ Status update email sent for order ${data.id}`);
        } catch (emailError) {
          console.error('Error sending status update email:', emailError);
          // Don't fail the request if email fails
        }
      }

      res.json({ 
        success: true, 
        data,
        message: 'Order status updated successfully' 
      });
    } catch (error) {
      console.error('Error updating order:', error);
      res.status(500).json({ 
        error: 'Failed to update order', 
        message: error.message 
      });
    }
  }
);

export default router;
