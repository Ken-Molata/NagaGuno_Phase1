// backend/routes/admin.js
const express   = require('express');
const { query } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);
router.use(authorize('admin'));

// GET /api/admin/analytics
router.get('/analytics', async (req, res) => {
  try {
    const [usersRes, productsRes, ordersRes, agreementsRes, revenueRes] = await Promise.all([
      query(`SELECT role, COUNT(*) FROM users WHERE role != 'admin' GROUP BY role`),
      query(`SELECT status, COUNT(*) FROM products GROUP BY status`),
      query(`SELECT status, COUNT(*) FROM orders GROUP BY status`),
      query(`SELECT status, COUNT(*) FROM agreements GROUP BY status`),
      query(`SELECT COALESCE(SUM(total_amount),0) AS total FROM orders WHERE status = 'delivered'`),
    ]);

    res.json({
      success: true,
      data: {
        users:      usersRes.rows,
        products:   productsRes.rows,
        orders:     ordersRes.rows,
        agreements: agreementsRes.rows,
        revenue:    revenueRes.rows[0],
      },
    });
  } catch (err) {
    console.error('GET /admin/analytics', err);
    res.status(500).json({ success: false, message: 'Failed to load analytics.' });
  }
});

// GET /api/admin/users
router.get('/users', async (req, res) => {
  try {
    const { role, status, search, limit = 50, offset = 0 } = req.query;
    let sql = `
      SELECT id, full_name, email, phone_number, barangay,
             role, account_status, created_at, last_login_at
      FROM users WHERE role != 'admin'
    `;
    const params = [];
    let i = 1;

    if (role)   { sql += ` AND role = $${i++}`;           params.push(role); }
    if (status) { sql += ` AND account_status = $${i++}`; params.push(status); }
    if (search) {
      sql += ` AND (full_name ILIKE $${i} OR email ILIKE $${i++})`;
      params.push(`%${search}%`);
    }

    sql += ` ORDER BY created_at DESC LIMIT $${i++} OFFSET $${i++}`;
    params.push(parseInt(limit), parseInt(offset));

    const { rows } = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /admin/users', err);
    res.status(500).json({ success: false, message: 'Failed to load users.' });
  }
});

// GET /api/admin/users/:id
router.get('/users/:id', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.full_name, u.email, u.phone_number,
              u.barangay, u.role, u.account_status,
              u.created_at, u.last_login_at,
              COUNT(DISTINCT o.id)  AS order_count,
              COUNT(DISTINCT a.id)  AS agreement_count
       FROM users u
       LEFT JOIN orders     o ON o.buyer_id  = u.id OR o.seller_id = u.id
       LEFT JOIN agreements a ON a.buyer_id  = u.id OR a.seller_id = u.id
       WHERE u.id = $1
       GROUP BY u.id`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('GET /admin/users/:id', err);
    res.status(500).json({ success: false, message: 'Failed to load user.' });
  }
});

// PATCH /api/admin/users/:id — block / unblock
router.patch('/users/:id', async (req, res) => {
  try {
    const { account_status } = req.body;
    if (!['active','blocked'].includes(account_status)) {
      return res.status(400).json({ success: false, message: 'account_status must be active or blocked.' });
    }

    const { rows } = await query(
      `UPDATE users SET account_status = $1
       WHERE id = $2 AND role != 'admin'
       RETURNING id, full_name, account_status`,
      [account_status, req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });

    // Notify the user
    await query(
      `INSERT INTO notifications (user_id, type, title, message)
       VALUES ($1, 'account_blocked', $2, $3)`,
      [
        req.params.id,
        account_status === 'blocked' ? 'Account Restricted' : 'Account Restored',
        account_status === 'blocked'
          ? 'Your account has been restricted by an administrator.'
          : 'Your account has been restored. You can now log in.',
      ]
    );

    res.json({ success: true, data: rows[0], message: `User ${account_status === 'blocked' ? 'blocked' : 'unblocked'}.` });
  } catch (err) {
    console.error('PATCH /admin/users/:id', err);
    res.status(500).json({ success: false, message: 'Failed to update user.' });
  }
});

// GET /api/admin/orders — all orders
router.get('/orders', async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    let sql = `
      SELECT o.id, o.status, o.total_amount, o.created_at,
             buyer.full_name  AS buyer_name,  buyer.role AS buyer_role,
             seller.full_name AS seller_name, seller.role AS seller_role
      FROM orders o
      JOIN users buyer  ON buyer.id  = o.buyer_id
      JOIN users seller ON seller.id = o.seller_id
    `;
    const params = [];
    if (status) { sql += ` WHERE o.status = $1`; params.push(status); }
    sql += ` ORDER BY o.created_at DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`;
    params.push(parseInt(limit), parseInt(offset));

    const { rows } = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /admin/orders', err);
    res.status(500).json({ success: false, message: 'Failed to load orders.' });
  }
});

// GET /api/admin/agreements — all agreements
router.get('/agreements', async (req, res) => {
  try {
    const { status, limit = 50, offset = 0 } = req.query;
    let sql = `
      SELECT a.id, a.status, a.total_price, a.product_name,
             a.payment_proof_url, a.proof_status, a.created_at,
             buyer.full_name  AS buyer_name,
             seller.full_name AS seller_name, seller.role AS seller_role
      FROM agreements a
      JOIN users buyer  ON buyer.id  = a.buyer_id
      JOIN users seller ON seller.id = a.seller_id
    `;
    const params = [];
    if (status) { sql += ` WHERE a.status = $1`; params.push(status); }
    sql += ` ORDER BY a.created_at DESC LIMIT $${params.length+1} OFFSET $${params.length+2}`;
    params.push(parseInt(limit), parseInt(offset));

    const { rows } = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /admin/agreements', err);
    res.status(500).json({ success: false, message: 'Failed to load agreements.' });
  }
});

module.exports = router;