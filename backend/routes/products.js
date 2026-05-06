// backend/routes/products.js
const express   = require('express');
const { query } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const multer    = require('multer');
const path      = require('path');
const { createClient } = require('@supabase/supabase-js');

const router = express.Router();
router.use(authenticate);
router.use(authorize('farmer', 'vendor'));

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const ok = /jpeg|jpg|png|webp/.test(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Images only'), ok);
  },
});

// ── Helper: upload photo to Supabase ─────────────────────────────────────────
async function uploadPhoto(buffer, mimetype, filePath) {
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const { error } = await supabase.storage
    .from('nagaguno-uploads')
    .upload(filePath, buffer, { contentType: mimetype, upsert: true });

  if (error) throw new Error(`Photo upload failed: ${error.message}`);

  const { data: { publicUrl } } = supabase.storage
    .from('nagaguno-uploads')
    .getPublicUrl(filePath);
  return publicUrl;
}

// GET /api/products — my own listings
router.get('/', async (req, res) => {
  try {
    const { id } = req.user;
    const { status } = req.query;

    let sql = `
      SELECT id, name, description, category, unit,
             price_per_unit, stock_qty, image_url, status, barangay, created_at
      FROM products
      WHERE seller_id = $1 AND status != 'deleted'
    `;
    const params = [id];

    if (status) {
      sql += ` AND status = $2`;
      params.push(status);
    }
    sql += ` ORDER BY created_at DESC`;

    const { rows } = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /products', err);
    res.status(500).json({ success: false, message: 'Failed to load products.' });
  }
});

// POST /api/products — add product
router.post('/', upload.single('photo'), async (req, res) => {
  try {
    const { id: seller_id, role: seller_role } = req.user;
    const { name, description, category, unit, price_per_unit, stock_qty } = req.body;

    if (!name || !category || !price_per_unit) {
      return res.status(400).json({
        success: false,
        message: 'Name, category, and price are required.',
      });
    }

    // Auto-pull barangay from the seller's users row
    const { rows: userRows } = await query(
      'SELECT barangay FROM users WHERE id = $1',
      [seller_id]
    );
    const barangay = userRows[0]?.barangay ?? null;

    if (!barangay) {
      return res.status(400).json({
        success: false,
        message: 'Please set your barangay in your profile before listing products.',
      });
    }

    // Upload photo if provided
    let image_url = null;
    if (req.file) {
      const ext      = path.extname(req.file.originalname).toLowerCase();
      const filePath = `products/product-${seller_id}-${Date.now()}${ext}`;
      image_url = await uploadPhoto(req.file.buffer, req.file.mimetype, filePath);
    }

    const { rows } = await query(
      `INSERT INTO products
         (seller_id, seller_role, name, description, category,
          unit, price_per_unit, stock_qty, image_url, barangay)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [
        seller_id,
        seller_role,
        name,
        description  || null,
        category,
        unit         || 'kg',
        parseFloat(price_per_unit),
        parseFloat(stock_qty || 0),
        image_url,
        barangay,
      ]
    );

    res.status(201).json({ success: true, data: rows[0], message: 'Product added successfully.' });
  } catch (err) {
    console.error('POST /products', err);
    res.status(500).json({ success: false, message: 'Failed to add product.' });
  }
});

// PATCH /api/products/:id — edit product
router.patch('/:id', upload.single('photo'), async (req, res) => {
  try {
    const { id: sellerId } = req.user;
    const { id }           = req.params;
    const { name, description, category, unit, price_per_unit, stock_qty } = req.body;

    const existing = await query(
      'SELECT * FROM products WHERE id = $1 AND seller_id = $2',
      [id, sellerId]
    );
    if (!existing.rows.length) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    let image_url = existing.rows[0].image_url;
    if (req.file) {
      const ext      = path.extname(req.file.originalname).toLowerCase();
      const filePath = `products/product-${sellerId}-${Date.now()}${ext}`;
      image_url = await uploadPhoto(req.file.buffer, req.file.mimetype, filePath);
    }

    const { rows } = await query(
      `UPDATE products
       SET name           = COALESCE($1, name),
           description    = COALESCE($2, description),
           category       = COALESCE($3, category),
           unit           = COALESCE($4, unit),
           price_per_unit = COALESCE($5, price_per_unit),
           stock_qty      = COALESCE($6, stock_qty),
           image_url      = COALESCE($7, image_url)
       WHERE id = $8 AND seller_id = $9
       RETURNING *`,
      [
        name           || null,
        description    || null,
        category       || null,
        unit           || null,
        price_per_unit ? parseFloat(price_per_unit) : null,
        stock_qty      ? parseFloat(stock_qty)      : null,
        image_url,
        id,
        sellerId,
      ]
    );

    res.json({ success: true, data: rows[0], message: 'Product updated.' });
  } catch (err) {
    console.error('PATCH /products/:id', err);
    res.status(500).json({ success: false, message: 'Failed to update product.' });
  }
});

// PATCH /api/products/:id/toggle — live/hidden toggle
router.patch('/:id/toggle', async (req, res) => {
  try {
    const { id: sellerId } = req.user;
    const { id }           = req.params;

    const { rows } = await query(
      `UPDATE products
       SET status = (CASE WHEN status::text = 'live' THEN 'hidden' ELSE 'live' END)::product_status
       WHERE id = $1 AND seller_id = $2
       RETURNING id, status`,
      [id, sellerId]
    );

    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.json({
      success: true,
      data:    rows[0],
      message: rows[0].status === 'live'
        ? 'Product is now live on marketplace.'
        : 'Product hidden from marketplace.',
    });
  } catch (err) {
    console.error('PATCH /products/:id/toggle', err);
    res.status(500).json({ success: false, message: 'Failed to toggle product.' });
  }
});

// DELETE /api/products/:id — soft delete
router.delete('/:id', async (req, res) => {
  try {
    const { id: sellerId } = req.user;
    const { id }           = req.params;

    const { rows } = await query(
      `UPDATE products SET status = 'deleted'
       WHERE id = $1 AND seller_id = $2
       RETURNING id`,
      [id, sellerId]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Product not found.' });
    }

    res.json({ success: true, message: 'Product deleted.' });
  } catch (err) {
    console.error('DELETE /products/:id', err);
    res.status(500).json({ success: false, message: 'Failed to delete product.' });
  }
});

module.exports = router;