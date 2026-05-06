// backend/routes/cropPlans.js
const express   = require('express');
const { query } = require('../config/database');
const { authenticate, authorize } = require('../middleware/auth');
const multer    = require('multer');
const path      = require('path');
const { createClient } = require('@supabase/supabase-js');

const router = express.Router();
router.use(authenticate);
router.use(authorize('farmer'));

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const ok = /jpeg|jpg|png|webp/.test(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Images only'), ok);
  },
});

// ── Helper: upload photo to Supabase ────────────────────────────────────────
async function uploadPhoto(buffer, mimetype, filename) {
  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );
  const filePath = `crop-photos/${filename}`;
  await supabase.storage
    .from('nagaguno-uploads')
    .upload(filePath, buffer, { contentType: mimetype, upsert: true });
  const { data: { publicUrl } } = supabase.storage
    .from('nagaguno-uploads')
    .getPublicUrl(filePath);
  return publicUrl;
}

// ── Helper: get farmer's barangay from users table ───────────────────────────
async function getFarmerBarangay(farmerId) {
  const { rows } = await query(
    'SELECT barangay FROM users WHERE id = $1',
    [farmerId]
  );
  return rows[0]?.barangay ?? null;
}

// GET /api/production
router.get('/', async (req, res) => {
  try {
    const { stage } = req.query;
    let sql = `
      SELECT *,
        (expected_harvest - CURRENT_DATE) AS days_remaining
      FROM crop_plans
      WHERE farmer_id = $1
    `;
    const params = [req.user.id];
    if (stage) { sql += ` AND stage = $2`; params.push(stage); }
    sql += ` ORDER BY expected_harvest ASC`;
    const { rows } = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /production', err);
    res.status(500).json({ success: false, message: 'Failed to load crop plans.' });
  }
});

// POST /api/production
// Accepts: name, category, quantity, unit, field_location,
//          planting_date, expected_harvest_date, notes, photo (file)
// barangay is pulled automatically from the farmer's users row
router.post('/', upload.single('photo'), async (req, res) => {
  try {
    const {
      name,                  // from fprod.jsx form
      category,
      quantity,
      unit,
      field_location,
      planting_date,
      expected_harvest_date, // from fprod.jsx form
      notes,
    } = req.body;

    // Validate required fields
    if (!name || !quantity || !field_location || !planting_date || !expected_harvest_date) {
      return res.status(400).json({
        success: false,
        message: 'name, quantity, field_location, planting_date, and expected_harvest_date are required.',
      });
    }
    if (expected_harvest_date <= planting_date) {
      return res.status(400).json({
        success: false,
        message: 'Harvest date must be after planting date.',
      });
    }

    // Auto-fill barangay from farmer's profile — never from request body
    const barangay = await getFarmerBarangay(req.user.id);

    // Upload photo if provided
    let image_url = null;
    if (req.file) {
      const ext      = path.extname(req.file.originalname).toLowerCase();
      const filename = `crop-${req.user.id}-${Date.now()}${ext}`;
      image_url = await uploadPhoto(req.file.buffer, req.file.mimetype, filename);
    }

    const { rows } = await query(
      `INSERT INTO crop_plans
         (farmer_id, crop_name, category, quantity_kg, unit,
          field_location, barangay, planting_date, expected_harvest,
          notes, image_url, stage)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,'planted')
       RETURNING *`,
      [
        req.user.id,
        name,
        category   || 'others',
        parseFloat(quantity),
        unit       || 'kg',
        field_location,
        barangay,
        planting_date,
        expected_harvest_date,  // maps to expected_harvest column
        notes      || null,
        image_url,
      ]
    );

    res.status(201).json({ success: true, data: rows[0], message: 'Crop plan added.' });
  } catch (err) {
    console.error('POST /production', err);
    res.status(500).json({ success: false, message: 'Failed to add crop plan.' });
  }
});

// PATCH /api/production/:id
router.patch('/:id', upload.single('photo'), async (req, res) => {
  try {
    const {
      name, category, quantity, unit,
      field_location, planting_date,
      expected_harvest_date, stage, notes,
    } = req.body;

    // Ownership check
    const check = await query(
      'SELECT id, image_url FROM crop_plans WHERE id = $1 AND farmer_id = $2',
      [req.params.id, req.user.id]
    );
    if (!check.rows.length) {
      return res.status(404).json({ success: false, message: 'Crop plan not found.' });
    }

    // Upload new photo if provided
    let image_url = check.rows[0].image_url;
    if (req.file) {
      const ext      = path.extname(req.file.originalname).toLowerCase();
      const filename = `crop-${req.user.id}-${req.params.id}${ext}`;
      image_url = await uploadPhoto(req.file.buffer, req.file.mimetype, filename);
    }

    const { rows } = await query(
      `UPDATE crop_plans
       SET crop_name        = COALESCE($1,  crop_name),
           category         = COALESCE($2,  category),
           quantity_kg      = COALESCE($3,  quantity_kg),
           unit             = COALESCE($4,  unit),
           field_location   = COALESCE($5,  field_location),
           planting_date    = COALESCE($6,  planting_date),
           expected_harvest = COALESCE($7,  expected_harvest),
           stage            = COALESCE($8,  stage),
           notes            = COALESCE($9,  notes),
           image_url        = COALESCE($10, image_url)
       WHERE id = $11 AND farmer_id = $12
       RETURNING *`,
      [
        name                 || null,
        category             || null,
        quantity ? parseFloat(quantity) : null,
        unit                 || null,
        field_location       || null,
        planting_date        || null,
        expected_harvest_date|| null,
        stage                || null,
        notes                || null,
        image_url,
        req.params.id,
        req.user.id,
      ]
    );

    res.json({ success: true, data: rows[0], message: 'Crop plan updated.' });
  } catch (err) {
    console.error('PATCH /production/:id', err);
    res.status(500).json({ success: false, message: 'Failed to update crop plan.' });
  }
});

// DELETE /api/production/:id
router.delete('/:id', async (req, res) => {
  try {
    const { rows } = await query(
      'DELETE FROM crop_plans WHERE id = $1 AND farmer_id = $2 RETURNING id',
      [req.params.id, req.user.id]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Crop plan not found.' });
    }
    res.json({ success: true, message: 'Crop plan deleted.' });
  } catch (err) {
    console.error('DELETE /production/:id', err);
    res.status(500).json({ success: false, message: 'Failed to delete crop plan.' });
  }
});

module.exports = router;