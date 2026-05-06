// backend/routes/marketplace.js
const express   = require('express');
const { query } = require('../config/database');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

// GET /api/marketplace/products
router.get('/products', async (req, res) => {
  try {
    const { category, search, sort = 'newest', min_price, max_price, barangay } = req.query;

    let sql = `
      SELECT
        p.id, p.name, p.description, p.category, p.unit,
        p.price_per_unit, p.stock_qty, p.image_url, p.barangay,
        p.seller_id, p.seller_role, p.created_at,
        u.full_name       AS seller_name,
        COALESCE(fp.barangay, vp.barangay, p.barangay) AS seller_barangay,
        fp.farm_name,
        fp.farm_photo_url,
        vp.business_name,
        vp.business_photo_url
      FROM products p
      JOIN users u ON u.id = p.seller_id
      LEFT JOIN farmer_profiles fp ON fp.user_id = p.seller_id
      LEFT JOIN vendor_profiles  vp ON vp.user_id = p.seller_id
      WHERE p.status = 'live'
        AND u.account_status = 'active'
    `;
    const params = [];
    let i = 1;

    if (category && category !== 'all') {
      sql += ` AND p.category = $${i++}`;
      params.push(category);
    }
    if (search) {
      sql += ` AND p.name ILIKE $${i++}`;
      params.push(`%${search}%`);
    }
    if (min_price) {
      sql += ` AND p.price_per_unit >= $${i++}`;
      params.push(parseFloat(min_price));
    }
    if (max_price) {
      sql += ` AND p.price_per_unit <= $${i++}`;
      params.push(parseFloat(max_price));
    }
    if (barangay) {
      sql += ` AND COALESCE(fp.barangay, vp.barangay, p.barangay) ILIKE $${i++}`;
      params.push(`%${barangay}%`);
    }

    const sortMap = {
      newest:     'p.created_at DESC',
      price_asc:  'p.price_per_unit ASC',
      price_desc: 'p.price_per_unit DESC',
      stock:      'p.stock_qty DESC',
    };
    sql += ` ORDER BY ${sortMap[sort] || sortMap.newest}`;

    const { rows } = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /marketplace/products', err);
    res.status(500).json({ success: false, message: 'Failed to load marketplace.' });
  }
});

// GET /api/marketplace/products/:id
router.get('/products/:id', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT
          p.*,
          u.full_name   AS seller_name,
          u.phone_number AS seller_phone,
          COALESCE(fp.barangay, vp.barangay, p.barangay) AS seller_barangay,
          fp.farm_name, fp.farm_photo_url, fp.about_farm,
          vp.business_name, vp.business_photo_url, vp.about_business
       FROM products p
       JOIN users u ON u.id = p.seller_id
       LEFT JOIN farmer_profiles fp ON fp.user_id = p.seller_id
       LEFT JOIN vendor_profiles  vp ON vp.user_id = p.seller_id
       WHERE p.id = $1 AND p.status = 'live' AND u.account_status = 'active'`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Product not found.' });
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('GET /marketplace/products/:id', err);
    res.status(500).json({ success: false, message: 'Failed to load product.' });
  }
});

module.exports = router;