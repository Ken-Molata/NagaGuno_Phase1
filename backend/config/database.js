const { Pool } = require('pg');

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  // CRITICAL: Supabase REQUIRES SSL. 
  // 'rejectUnauthorized: false' allows the connection even if the hotspot 
  // messes with the certificate handshake.
  ssl: {
    rejectUnauthorized: false 
  }, 
  max: 10,
  idleTimeoutMillis: 60000,
  connectionTimeoutMillis: 60000, 
});

pool.on('error', (err) => {
  console.error('❌ Unexpected DB error:', err);
});

// Transaction helper (Required for your authController.js)
const withTransaction = async (callback) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
};

// Test connection
(async () => {
  console.log('⏳ Connecting to Supabase via Hotspot...');
  try {
    const client = await pool.connect();
    console.log('✅ PostgreSQL connected successfully!');
    client.release();
  } catch (err) {
    console.error('❌ Connection error:', err.message);
    console.log('💡 TIP: Ensure your .env has the correct DATABASE_URL from Supabase.');
  }
})();

module.exports = { 
  query: (text, params) => pool.query(text, params),
  withTransaction, // Add this so authController doesn't crash
  pool 
};