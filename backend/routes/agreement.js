// backend/routes/agreement.js
const express   = require('express');
const { query, withTransaction } = require('../config/database');
const { authenticate } = require('../middleware/auth');
const multer    = require('multer');
const path      = require('path');

const router = express.Router();
router.use(authenticate);

const upload = multer({
  storage: multer.memoryStorage(),
  limits:  { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_, file, cb) => {
    const ok = /jpeg|jpg|png|webp|pdf/.test(path.extname(file.originalname).toLowerCase());
    cb(ok ? null : new Error('Images or PDF only'), ok);
  },
});

async function notify(client, { userId, type, title, message, agreementId }) {
  await client.query(
    `INSERT INTO notifications (user_id, type, title, message, agreement_id)
     VALUES ($1, $2, $3, $4, $5)`,
    [userId, type, title, message, agreementId]
  );
}

// ── GET /api/agreements — role-aware list ─────────────────────────────────────
router.get('/', async (req, res) => {
  try {
    const { id, role: userRole } = req.user;
    const { status, role: queryRole } = req.query;

    // queryRole from frontend overrides JWT role for vendor direction switching
    const effectiveRole = queryRole || userRole;

    let whereClause;
    if (effectiveRole === 'buyer')          whereClause = `a.buyer_id = $1`;
    else if (effectiveRole === 'vendor_seller') whereClause = `a.seller_id = $1`;
    else if (effectiveRole === 'vendor_buyer')  whereClause = `a.buyer_id = $1`;
    else if (effectiveRole === 'farmer')        whereClause = `a.seller_id = $1`;
    else if (userRole === 'vendor')             whereClause = `a.seller_id = $1`;
    else                                        whereClause = `a.seller_id = $1`;

    let sql = `
      SELECT
        a.*,
        buyer.full_name  AS buyer_name,
        buyer.barangay   AS buyer_barangay,
        buyer.avatar_url AS buyer_avatar,
        seller.full_name AS seller_name,
        seller.role      AS seller_role,
        COALESCE(fp.barangay, vp.barangay) AS seller_barangay,
        fp.farm_name,
        vp.business_name
      FROM agreements a
      JOIN users buyer  ON buyer.id  = a.buyer_id
      JOIN users seller ON seller.id = a.seller_id
      LEFT JOIN farmer_profiles fp ON fp.user_id = a.seller_id
      LEFT JOIN vendor_profiles  vp ON vp.user_id = a.seller_id
      WHERE ${whereClause}
    `;
    const params = [id];

    if (status && status !== 'all') {
      sql += ` AND a.status = $2`;
      params.push(status);
    }
    sql += ` ORDER BY a.created_at DESC`;

    const { rows } = await query(sql, params);
    res.json({ success: true, data: rows });
  } catch (err) {
    console.error('GET /agreements', err);
    res.status(500).json({ success: false, message: 'Failed to load agreements.' });
  }
});

// ── POST /api/agreements — create ─────────────────────────────────────────────
router.post('/', async (req, res) => {
  try {
    const { id: buyer_id, full_name } = req.user;
    const {
      seller_id, product_id, product_name,
      quantity, unit, price_per_unit,
      delivery_date, delivery_address, notes,
    } = req.body;

    if (!seller_id || !product_name || !quantity || !price_per_unit) {
      return res.status(400).json({ success: false, message: 'Missing required fields.' });
    }

    const result = await withTransaction(async (client) => {
      const { rows: sellerRows } = await client.query(
        `SELECT role FROM users WHERE id = $1 AND account_status = 'active'`,
        [seller_id]
      );
      if (!sellerRows.length) throw new Error('Seller not found.');

      const { rows } = await client.query(
        `INSERT INTO agreements
           (buyer_id, seller_id, seller_role, product_id, product_name,
            quantity, unit, price_per_unit, delivery_date, delivery_address, notes)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)
         RETURNING *`,
        [
          buyer_id,
          seller_id,
          sellerRows[0].role,
          product_id    || null,
          product_name,
          parseFloat(quantity),
          unit          || 'kg',
          parseFloat(price_per_unit),
          delivery_date || null,
          delivery_address || null,
          notes         || null,
        ]
      );

      await notify(client, {
        userId:      seller_id,
        type:        'agreement_new',
        title:       'New Agreement Request',
        message:     `New agreement request from ${full_name}.`,
        agreementId: rows[0].id,
      });

      return rows[0];
    });

    res.status(201).json({ success: true, data: result, message: 'Agreement created.' });
  } catch (err) {
    console.error('POST /agreements', err);
    res.status(400).json({ success: false, message: err.message || 'Failed to create agreement.' });
  }
});

// ── GET /api/agreements/:id ───────────────────────────────────────────────────
router.get('/:id', async (req, res) => {
  try {
    const { id: userId } = req.user;
    const { rows } = await query(
      `SELECT a.*,
              buyer.full_name  AS buyer_name,
              seller.full_name AS seller_name
       FROM agreements a
       JOIN users buyer  ON buyer.id  = a.buyer_id
       JOIN users seller ON seller.id = a.seller_id
       WHERE a.id = $1 AND (a.buyer_id = $2 OR a.seller_id = $2)`,
      [req.params.id, userId]
    );
    if (!rows.length) {
      return res.status(404).json({ success: false, message: 'Agreement not found.' });
    }
    res.json({ success: true, data: rows[0] });
  } catch (err) {
    console.error('GET /agreements/:id', err);
    res.status(500).json({ success: false, message: 'Failed to load agreement.' });
  }
});

// ── PATCH /api/agreements/:id — update status and/or proof_status ─────────────
router.patch('/:id', async (req, res) => {
  try {
    const { id: userId, full_name } = req.user;
    const { status, proof_status }  = req.body;

    const { rows: agRows } = await query(
      `SELECT * FROM agreements WHERE id = $1`,
      [req.params.id]
    );
    if (!agRows.length) {
      return res.status(404).json({ success: false, message: 'Agreement not found.' });
    }
    const ag = agRows[0];

    if (ag.buyer_id !== userId && ag.seller_id !== userId) {
      return res.status(403).json({ success: false, message: 'Not authorized.' });
    }

    await withTransaction(async (client) => {
      // Build dynamic SET clause
      const updates = [];
      const vals    = [];
      let   idx     = 1;

      if (status) {
        updates.push(`status = $${idx++}`);
        vals.push(status);
      }

      if (proof_status) {
        updates.push(`proof_status = $${idx++}`);
        vals.push(proof_status);

        if (proof_status === 'verified') {
          updates.push(`proof_verified_at = NOW()`);
          updates.push(`proof_verified_by = $${idx++}`);
          vals.push(userId);
          updates.push(`activated_at = NOW()`);
          // If status wasn't explicitly passed, auto-set to active
          if (!status) {
            updates.push(`status = 'active'`);
          }
        }
      }

      if (!updates.length) return;

      vals.push(req.params.id);
      await client.query(
        `UPDATE agreements SET ${updates.join(', ')} WHERE id = $${idx}`,
        vals
      );

      // ── Notifications ──
      if (status === 'cancelled') {
        const recipientId = ag.buyer_id === userId ? ag.seller_id : ag.buyer_id;
        await notify(client, {
          userId:      recipientId,
          type:        'agreement_confirmed',
          title:       'Agreement Cancelled',
          message:     `Agreement was cancelled by ${full_name}.`,
          agreementId: req.params.id,
        });
      }

      if (status === 'fulfilled') {
        await notify(client, {
          userId:      ag.buyer_id,
          type:        'agreement_fulfilled',
          title:       'Agreement Fulfilled',
          message:     'Your agreement has been fulfilled.',
          agreementId: req.params.id,
        });
        // Also notify seller
        await notify(client, {
          userId:      ag.seller_id,
          type:        'agreement_fulfilled',
          title:       'Agreement Fulfilled',
          message:     'Agreement has been marked as fulfilled.',
          agreementId: req.params.id,
        });
      }

      if (proof_status === 'verified') {
        await notify(client, {
          userId:      ag.buyer_id,
          type:        'agreement_confirmed',
          title:       'Agreement Confirmed',
          message:     'Your payment was verified. Agreement is now active. 🎉',
          agreementId: req.params.id,
        });
      }

      if (proof_status === 'rejected') {
        await notify(client, {
          userId:      ag.buyer_id,
          type:        'proof_rejected',
          title:       'Payment Proof Rejected',
          message:     'Your payment proof was rejected. Please re-upload.',
          agreementId: req.params.id,
        });
      }
    });

    res.json({ success: true, message: 'Agreement updated.' });
  } catch (err) {
    console.error('PATCH /agreements/:id', err);
    res.status(500).json({ success: false, message: 'Failed to update agreement.' });
  }
});

// ── POST /api/agreements/:id/proof — buyer/vendor uploads payment proof ───────
router.post('/:id/proof', upload.single('proof'), async (req, res) => {
  try {
    const { id: buyerId, full_name } = req.user;
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No file uploaded.' });
    }

    const { rows: agRows } = await query(
      `SELECT * FROM agreements WHERE id = $1 AND buyer_id = $2`,
      [req.params.id, buyerId]
    );
    if (!agRows.length) {
      return res.status(404).json({ success: false, message: 'Agreement not found.' });
    }

    const { createClient } = require('@supabase/supabase-js');
    const supabase = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    );
    const ext      = path.extname(req.file.originalname).toLowerCase();
    const fileName = `proof-${req.params.id}-${Date.now()}${ext}`;

    const { error } = await supabase.storage
      .from('nagaguno-uploads')
      .upload(`proofs/${fileName}`, req.file.buffer, {
        contentType: req.file.mimetype,
        upsert: true,
      });
    if (error) throw error;

    const { data: { publicUrl } } = supabase.storage
      .from('nagaguno-uploads')
      .getPublicUrl(`proofs/${fileName}`);

    await withTransaction(async (client) => {
      await client.query(
        `UPDATE agreements
         SET payment_proof_url = $1,
             proof_uploaded_at = NOW(),
             proof_status      = 'pending'
         WHERE id = $2`,
        [publicUrl, req.params.id]
      );
      await notify(client, {
        userId:      agRows[0].seller_id,
        type:        'proof_uploaded',
        title:       'Payment Proof Uploaded',
        message:     `${full_name} uploaded payment proof. Please verify.`,
        agreementId: req.params.id,
      });
    });

    res.json({ success: true, data: { url: publicUrl }, message: 'Payment proof uploaded.' });
  } catch (err) {
    console.error('POST /agreements/:id/proof', err);
    res.status(500).json({ success: false, message: 'Failed to upload proof.' });
  }
});

// ── PATCH /api/agreements/:id/proof — seller confirms or rejects proof ────────
router.patch('/:id/proof', async (req, res) => {
  try {
    const { id: sellerId, full_name } = req.user;
    const { action } = req.body; // 'confirm' | 'reject'

    if (!['confirm', 'reject'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'action must be confirm or reject.',
      });
    }

    const { rows: agRows } = await query(
      `SELECT * FROM agreements WHERE id = $1 AND seller_id = $2`,
      [req.params.id, sellerId]
    );
    if (!agRows.length) {
      return res.status(404).json({ success: false, message: 'Agreement not found.' });
    }

    await withTransaction(async (client) => {
      if (action === 'confirm') {
        await client.query(
          `UPDATE agreements
           SET proof_status      = 'verified',
               proof_verified_at = NOW(),
               proof_verified_by = $1,
               status            = 'active',
               activated_at      = NOW()
           WHERE id = $2`,
          [sellerId, req.params.id]
        );
        await notify(client, {
          userId:      agRows[0].buyer_id,
          type:        'agreement_confirmed',
          title:       'Agreement Confirmed',
          message:     'Your payment was verified. Agreement is now active. 🎉',
          agreementId: req.params.id,
        });
      } else {
        await client.query(
          `UPDATE agreements SET proof_status = 'rejected' WHERE id = $1`,
          [req.params.id]
        );
        await notify(client, {
          userId:      agRows[0].buyer_id,
          type:        'proof_rejected',
          title:       'Payment Proof Rejected',
          message:     'Your payment proof was rejected. Please re-upload.',
          agreementId: req.params.id,
        });
      }
    });

    res.json({
      success: true,
      message: action === 'confirm' ? 'Agreement activated.' : 'Proof rejected.',
    });
  } catch (err) {
    console.error('PATCH /agreements/:id/proof', err);
    res.status(500).json({ success: false, message: 'Failed to process proof.' });
  }
});

// ── DELETE /api/agreements/:id — cancel ───────────────────────────────────────
router.delete('/:id', async (req, res) => {
  try {
    const { id: userId } = req.user;
    const { rows } = await query(
      `UPDATE agreements SET status = 'cancelled', cancelled_at = NOW()
       WHERE id = $1 AND buyer_id = $2 AND status = 'pending'
       RETURNING id`,
      [req.params.id, userId]
    );
    if (!rows.length) {
      return res.status(404).json({
        success: false,
        message: 'Agreement not found or cannot be cancelled.',
      });
    }
    res.json({ success: true, message: 'Agreement cancelled.' });
  } catch (err) {
    console.error('DELETE /agreements/:id', err);
    res.status(500).json({ success: false, message: 'Failed to cancel agreement.' });
  }
});

module.exports = router;