require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false }
});

async function runSeed() {
  console.log('🌱 Connecting to Supabase for NagaGuno...');
  try {
    const salt = await bcrypt.genSalt(12);
    const hashedPw = await bcrypt.hash(process.env.ADMIN_PASSWORD, salt);

    const query = `
      INSERT INTO users (email, password, full_name, role)
      VALUES ($1, $2, $3, 'admin')
      ON CONFLICT (email) DO NOTHING;
    `;

    await pool.query(query, [
      process.env.ADMIN_EMAIL,
      hashedPw,
      process.env.ADMIN_FULL_NAME
    ]);

    console.log('✅ SUCCESS! Admin user created: ' + process.env.ADMIN_EMAIL);
    process.exit(0);
  } catch (err) {
    console.error('❌ ERROR: Seed failed:', err.message);
    process.exit(1);
  }
}

runSeed();