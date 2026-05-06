// backend/routes/profile.js
const express   = require('express');
const { query } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const multer    = require('multer');
const path      = require('path');

const router = express.Router();
router.use(authenticate);

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const ok = /jpeg|jpg|png|webp/.test(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Images only'), ok);
  },
});

async function getRoleProfile(userId, role) {
  const tables = {
    buyer:  'buyer_profiles',
    farmer: 'farmer_profiles',
    vendor: 'vendor_profiles',
  };
  const table = tables[role];
  if (!table) return null;
  const { rows } = await query(`SELECT * FROM ${table} WHERE user_id = $1`, [userId]);
  return rows[0] ?? null;
}

// GET /api/profiles/me
router.get('/me', async (req, res) => {
  try {
    const { id, role } = req.user;
    const { rows } = await query(
      `SELECT id, full_name, email, phone_number, barangay,
              avatar_url, role, account_status, created_at
       FROM users WHERE id = $1`, [id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'User not found.' });
    const profile = await getRoleProfile(id, role);
    res.json({ success: true, data: { user: rows[0], profile } });
  } catch (err) {
    console.error('GET /profiles/me', err);
    res.status(500).json({ success: false, message: 'Failed to load profile.' });
  }
});

// PATCH /api/profiles/me
router.patch('/me', async (req, res) => {
  try {
    const { id, role } = req.user;
    const {
      full_name, phone_number, barangay,
      about_me,
      farm_name, farm_address, about_farm,
      business_name, business_address, about_business,
    } = req.body;

    await query(
      `UPDATE users
       SET full_name    = COALESCE($1, full_name),
           phone_number = COALESCE($2, phone_number),
           barangay     = COALESCE($3, barangay)
       WHERE id = $4`,
      [full_name || null, phone_number || null, barangay || null, id]
    );

    if (role === 'buyer') {
      await query(
        `UPDATE buyer_profiles SET about_me = $1 WHERE user_id = $2`,
        [about_me ?? null, id]
      );
    }
    if (role === 'farmer') {
      await query(
        `UPDATE farmer_profiles
         SET farm_name    = COALESCE($1, farm_name),
             farm_address = COALESCE($2, farm_address),
             about_farm   = COALESCE($3, about_farm),
             barangay     = COALESCE($4, barangay)
         WHERE user_id = $5`,
        [farm_name || null, farm_address || null, about_farm || null, barangay || null, id]
      );
    }
    if (role === 'vendor') {
      await query(
        `UPDATE vendor_profiles
         SET business_name    = COALESCE($1, business_name),
             business_address = COALESCE($2, business_address),
             about_business   = COALESCE($3, about_business),
             barangay         = COALESCE($4, barangay)
         WHERE user_id = $5`,
        [business_name || null, business_address || null,
         about_business || null, barangay || null, id]
      );
    }

    res.json({ success: true, message: 'Profile updated successfully.' });
  } catch (err) {
    console.error('PATCH /profiles/me', err);
    res.status(500).json({ success: false, message: 'Failed to update profile.' });
  }
});

// POST /api/profiles/me/photo
router.post('/me/photo', upload.single('photo'), async (req, res) => {
  try {
    const { id, role } = req.user;
    if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded.' });

    const { createClient } = require('@supabase/supabase-js');
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );

    const ext      = path.extname(req.file.originalname).toLowerCase();
    const fileName = `${role}-${id}-${Date.now()}${ext}`;
    const bucket   = 'nagaguno-uploads';

    const { error: uploadError } = await supabase.storage
      .from(bucket)
      .upload(`photos/${fileName}`, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: true,
      });
    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from(bucket)
      .getPublicUrl(`photos/${fileName}`);

    if (role === 'buyer') {
      await query(`UPDATE users SET avatar_url = $1 WHERE id = $2`, [publicUrl, id]);
    } else if (role === 'farmer') {
      await query(`UPDATE farmer_profiles SET farm_photo_url = $1 WHERE user_id = $2`, [publicUrl, id]);
    } else if (role === 'vendor') {
      await query(`UPDATE vendor_profiles SET business_photo_url = $1 WHERE user_id = $2`, [publicUrl, id]);
    }

    res.json({ success: true, data: { url: publicUrl }, message: 'Photo updated.' });
  } catch (err) {
    console.error('POST /profiles/me/photo', err);
    res.status(500).json({ success: false, message: 'Failed to upload photo.' });
  }
});

// GET /api/profiles/farmers — public farmer list
router.get('/farmers', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.full_name, u.barangay,
              fp.farm_name, fp.farm_photo_url, fp.about_farm,
              COUNT(DISTINCT p.id) AS product_count
       FROM users u
       JOIN farmer_profiles fp ON fp.user_id = u.id
       LEFT JOIN products p ON p.seller_id = u.id AND p.status = 'live'
       WHERE u.role = 'farmer' AND u.account_status = 'active'
       GROUP BY u.id, u.full_name, u.barangay,
                fp.farm_name, fp.farm_photo_url, fp.about_farm
       ORDER BY u.full_name ASC`
    );
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /profiles/farmers', err);
    res.status(500).json({ success: false, message: 'Failed to load farmers.' });
  }
});

// GET /api/profiles/farmers/:id — public farmer detail
router.get('/farmers/:id', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.full_name, u.barangay, u.phone_number,
              fp.farm_name, fp.farm_photo_url, fp.farm_address, fp.about_farm
       FROM users u
       JOIN farmer_profiles fp ON fp.user_id = u.id
       WHERE u.id = $1 AND u.role = 'farmer' AND u.account_status = 'active'`,
      [req.params.id]
    );
    if (!rows.length) return res.status(404).json({ success: false, message: 'Farmer not found.' });

    const { rows: products } = await query(
      `SELECT id, name, category, unit, price_per_unit, stock_qty, image_url
       FROM products WHERE seller_id = $1 AND status = 'live'
       ORDER BY created_at DESC`,
      [req.params.id]
    );
    res.json({ success: true, data: { ...rows[0], products } });
  } catch (err) {
    console.error('GET /profiles/farmers/:id', err);
    res.status(500).json({ success: false, message: 'Failed to load farmer.' });
  }
});

module.exports = router;