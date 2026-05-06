// backend/routes/orders.js
const express   = require('express');
const { query, withTransaction } = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// ── Notification helper ───────────────────────────────────────
async function notify(client, { userId, type, title, message, orderId }) {
  await client.query(
    `INSERT INTO notifications (user_id, type, title, message, order_id)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, type, title, message, orderId]
  );
}

// GET /api/orders — role-aware list
router.get('/', async (req, res) => {
  try {
    const { id, role }   = req.user;
    const { status }     = req.query;

    const whereClause = role === 'buyer'
      ? `o.buyer_id = $1`
      : `o.seller_id = $1`;

    let sql = `
      SELECT
        o.id, o.status, o.total_amount, o.notes,
        o.payment_proof_url, o.proof_status, o.proof_uploaded_at,
        o.confirmed_at, o.preparing_at, o.dispatched_at,
        o.delivered_at, o.cancelled_at, o.created_at,
        buyer.full_name  AS buyer_name,
        buyer.barangay   AS buyer_barangay,
        buyer.role       AS buyer_role,
        seller.full_name AS seller_name,
        seller.role      AS seller_role,
        COALESCE(fp.barangay, vp.barangay) AS seller_barangay,
        fp.farm_name,
        vp.business_name,
        COALESCE(buyer.avatar_url, NULL) AS buyer_avatar,
        json_agg(json_build_object(
          'id',       oi.id,
          'quantity', oi.quantity,
          'unit',     oi.unit,
          'unit_price',oi.unit_price,
          'subtotal', oi.subtotal,
          'name',     p.name,
          'image_url',p.image_url
        )) AS items
      FROM orders o
      JOIN users buyer  ON buyer.id  = o.buyer_id
      JOIN users seller ON seller.id = o.seller_id
      LEFT JOIN farmer_profiles fp ON fp.user_id = o.seller_id
      LEFT JOIN vendor_profiles  vp ON vp.user_id = o.seller_id
      LEFT JOIN order_items oi ON oi.order_id = o.id
      LEFT JOIN products    p  ON p.id = oi.product_id
      WHERE ${whereClause}
    `;
    const params = [id];

    if (status && status !== 'all') {
      sql += ` AND o.status = $2`;
      params.push(status);
    }

    sql += ` GROUP BY o.id, buyer.full_name, buyer.barangay, buyer.role,
                      buyer.avatar_url, seller.full_name, seller.role,
                      fp.barangay, vp.barangay, fp.farm_name, vp.business_name
             ORDER BY o.created_at DESC`;

    const { rows } = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /orders', err);
    res.status(500).json({ success: false, message: 'Failed to load orders.' });
  }
});

// POST /api/orders — place order
router.post('/', async (req, res) => {
  try {
    const { id: buyer_id, full_name } = req.user;
    const { seller_id, items, notes } = req.body;

    if (!seller_id || !items?.length) {
      return res.status(400).json({ success: false, message: 'seller_id and items are required.' });
    }

    const result = await withTransaction(async (client) => {
      // Get seller role
      const { rows: sellerRows } = await client.query(
        `SELECT role FROM users WHERE id = $1`, [seller_id]
      );
      if (!sellerRows.length) throw new Error('Seller not found.');
      const seller_role = sellerRows[0].role;

      // Validate products + compute total
      let total_amount = 0;
      const resolvedItems = [];

      for (const item of items) {
        const { rows: pRows } = await client.query(
          `SELECT id, name, price_per_unit, stock_qty, unit
           FROM products
           WHERE id = $1 AND seller_id = $2 AND status = 'live'`,
          [item.product_id, seller_id]
        );
        if (!pRows.length) throw new Error(`Product ${item.product_id} not available.`);
        const product = pRows[0];
        if (product.stock_qty < item.quantity) {
          throw new Error(`Insufficient stock for ${product.name}.`);
        }
        const subtotal = parseFloat(product.price_per_unit) * parseFloat(item.quantity);
        total_amount += subtotal;
        resolvedItems.push({ ...item, unit_price: product.price_per_unit, unit: product.unit });
      }

      // Create order
      const { rows: orderRows } = await client.query(
        `INSERT INTO orders (buyer_id, seller_id, seller_role, total_amount, notes)
         VALUES ($1,$2,$3,$4,$5) RETURNING *`,
        [buyer_id, seller_id, seller_role, total_amount, notes || null]
      );
      const order = orderRows[0];

      // Insert order items + deduct stock
      for (const item of resolvedItems) {
        await client.query(
          `INSERT INTO order_items (order_id, product_id, quantity, unit, unit_price)
           VALUES ($1,$2,$3,$4,$5)`,
          [order.id, item.product_id, item.quantity, item.unit, item.unit_price]
        );
        await client.query(
          `UPDATE products SET stock_qty = stock_qty - $1 WHERE id = $2`,
          [item.quantity, item.product_id]
        );
      }

      // Notify seller
      await notify(client, {
        userId:  seller_id,
        type:    'order_placed',
        title:   'New Order Received',
        message: `New order from ${full_name}.`,
        orderId: order.id,
      });

      return order;
    });

    res.status(201).json({ success: true, data: result, message: 'Order placed successfully.' });
  } catch (err) {
    console.error('POST /orders', err);
    res.status(400).json({ success: false, message: err.message || 'Failed to place order.' });
  }
});

// GET /api/orders/:id — order detail
router.get('/:id', async (req, res) => {
  try {
    const { id: userId, role } = req.user;
    const { rows } = await query(
      `SELECT o.*,
              buyer.full_name  AS buyer_name,
              buyer.barangay   AS buyer_barangay,
              seller.full_name AS seller_name,
              json_agg(json_build_object(
                'name',      p.name,
                'quantity',  oi.quantity,
                'unit',      oi.unit,
                'unit_price',oi.unit_price,
                'subtotal',  oi.subtotal,
                'image_url', p.image_url
              )) AS items
       FROM orders o
       JOIN users buyer  ON buyer.id  = o.buyer_id
       JOIN users seller ON seller.id = o.seller_id
       LEFT JOIN order_items oi ON oi.order_id = o.id
       LEFT JOIN products    p  ON p.id = oi.product_id
       WHERE o.id = $1
         AND (o.buyer_id = $2 OR o.seller_id = $2)
       GROUP BY o.id, buyer.full_name, buyer.barangay, seller.full_name`,
      [req.params.id, userId]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Order not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('GET /orders/:id', err);
    res.status(500).json({ success: false, message: 'Failed to load order.' });
  }
});

// PATCH /api/orders/:id/status — update order status
router.patch('/:id/status', async (req, res) => {
  try {
    const { id: userId, role, full_name } = req.user;
    const { status } = req.body;

    const VALID = ['confirmed','preparing','dispatched','delivered','cancelled'];
    if (!VALID.includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status.' });
    }

    // Load order
    const { rows: orderRows } = await query(
      `SELECT * FROM orders WHERE id = $1`, [req.params.id]
    );
    if (!orderRows.length) return res.status(404).json({ success: false, message: 'Order not found.' });
    const order = orderRows[0];

    // Permission check
    const isBuyer  = order.buyer_id  === userId;
    const isSeller = order.seller_id === userId;

    if (status === 'delivered'  && !isBuyer)  return res.status(403).json({ success: false, message: 'Only buyer can mark delivered.' });
    if (status === 'cancelled'  && !isBuyer)  return res.status(403).json({ success: false, message: 'Only buyer can cancel.' });
    if (['confirmed','preparing','dispatched'].includes(status) && !isSeller) {
      return res.status(403).json({ success: false, message: 'Only seller can update this status.' });
    }
    if (status === 'cancelled' && !['pending'].includes(order.status)) {
      return res.status(400).json({ success: false, message: 'Can only cancel pending orders.' });
    }

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE orders SET status = $1 WHERE id = $2`, [status, req.params.id]
      );

      // Notification map
      const notifMap = {
        confirmed:  { to: order.buyer_id,  type: 'order_confirmed',  title: 'Order Confirmed',         message: 'Your order has been confirmed.' },
        preparing:  { to: order.buyer_id,  type: 'order_preparing',  title: 'Order Being Prepared',    message: 'Your order is being prepared.' },
        dispatched: { to: order.buyer_id,  type: 'order_dispatched', title: 'Order On The Way',        message: 'Your order is on the way.' },
        delivered:  { to: order.seller_id, type: 'order_delivered',  title: 'Order Delivered',         message: `Order marked as delivered by ${full_name}.` },
        cancelled:  { to: order.seller_id, type: 'order_cancelled',  title: 'Order Cancelled',         message: `Order was cancelled by ${full_name}.` },
      };
      const n = notifMap[status];
      if (n) await notify(client, { userId: n.to, type: n.type, title: n.title, message: n.message, orderId: req.params.id });
    });

    res.json({ success: true, message: `Order marked as ${status}.` });
  } catch (err) {
    console.error('PATCH /orders/:id/status', err);
    res.status(500).json({ success: false, message: 'Failed to update order status.' });
  }
});

module.exports = router;