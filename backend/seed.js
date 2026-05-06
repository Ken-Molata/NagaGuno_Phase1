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

runSeed();require('dotenv').config();
const { Pool }        = require('pg');
const bcrypt          = require('bcryptjs');
const { createClient } = require('@supabase/supabase-js');

// ── Clients ───────────────────────────────────────────────────
const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

// ── Sample Data ───────────────────────────────────────────────
const SAMPLE_PRODUCTS = [
  { name: 'Pechay (Bok Choy)',       category: 'vegetables', price_per_unit: 35,  unit: 'kg',     stock_qty: 100, description: 'Fresh pechay harvested daily from our farm in Barangay San Felipe.' },
  { name: 'Ampalaya (Bitter Gourd)', category: 'vegetables', price_per_unit: 50,  unit: 'kg',     stock_qty: 80,  description: 'Organically grown ampalaya. Great for blood sugar management.' },
  { name: 'Kamote (Sweet Potato)',   category: 'root_crops', price_per_unit: 28,  unit: 'kg',     stock_qty: 150, description: 'Orange-flesh kamote, sweet and nutritious.' },
  { name: 'NFA Rice',                category: 'rice',       price_per_unit: 45,  unit: 'kg',     stock_qty: 500, description: 'Premium quality rice from local paddies.' },
  { name: 'Kangkong (Water Spinach)',category: 'vegetables', price_per_unit: 20,  unit: 'bundle', stock_qty: 200, description: 'Fresh kangkong, perfect for sinigang and adobo.' },
  { name: 'Siling Labuyo',           category: 'herbs',      price_per_unit: 80,  unit: 'kg',     stock_qty: 30,  description: 'Fiery local chili, freshly picked.' },
  { name: 'Bataw (Hyacinth Bean)',   category: 'legumes',    price_per_unit: 45,  unit: 'kg',     stock_qty: 60,  description: 'Tender bataw pods, great for stews.' },
  { name: 'Kalabasa (Squash)',       category: 'vegetables', price_per_unit: 30,  unit: 'kg',     stock_qty: 120, description: 'Locally grown calabasa, sweet and creamy.' },
];

const TEST_USERS = [
  { email: 'farmer@nagaguno.test', password: 'Farmer@2026!', name: 'Maria Santos',   role: 'farmer', barangay: 'San Felipe' },
  { email: 'buyer@nagaguno.test',  password: 'Buyer@2026!',  name: 'Jose Reyes',     role: 'buyer',  barangay: 'Triangulo'  },
  { email: 'vendor@nagaguno.test', password: 'Vendor@2026!', name: 'Ana Villanueva', role: 'vendor', barangay: 'Calauag'    },
];

// ── Step 1: Seed Admin via PostgreSQL ─────────────────────────
async function seedAdmin() {
  console.log('\n👤 Seeding admin user...');
  const salt     = await bcrypt.genSalt(12);
  const hashedPw = await bcrypt.hash(process.env.ADMIN_PASSWORD, salt);

  await pool.query(
    `INSERT INTO users (email, password, full_name, role)
     VALUES ($1, $2, $3, 'admin')
     ON CONFLICT (email) DO NOTHING;`,
    [process.env.ADMIN_EMAIL, hashedPw, process.env.ADMIN_FULL_NAME]
  );
  console.log(`✅ Admin created: ${process.env.ADMIN_EMAIL}`);
}

// ── Step 2: Seed Test Users via Supabase Auth ─────────────────
async function seedTestUsers() {
  console.log('\n👥 Seeding test users via Supabase Auth...');
  const createdFarmerIds = [];

  for (const u of TEST_USERS) {
    const { data, error } = await supabase.auth.admin.createUser({
      email:         u.email,
      password:      u.password,
      email_confirm: true,
      user_metadata: {
        full_name: u.name,
        role:      u.role,
        barangay:  u.barangay,
        phone:     '09XX XXX XXXX',
      },
    });

    if (error) { console.warn(`⚠️  ${u.email}: ${error.message}`); continue; }
    console.log(`✅ User created: ${u.email} (${u.role})`);
    if (u.role === 'farmer') createdFarmerIds.push(data.user.id);
  }

  return createdFarmerIds;
}

// ── Step 3: Seed Products + Crop Plans ───────────────────────
async function seedFarmerData(farmerIds) {
  if (!farmerIds.length) { console.warn('⚠️  No farmer ID found, skipping products.'); return; }
  const fid = farmerIds[0];

  console.log('\n🌾 Seeding products...');
  for (const p of SAMPLE_PRODUCTS) {
    const { error } = await supabase.from('products').insert({ ...p, farmer_id: fid, is_available: true });
    if (error) console.warn(`⚠️  Product "${p.name}": ${error.message}`);
  }
  console.log(`✅ Seeded ${SAMPLE_PRODUCTS.length} products`);

  console.log('\n🌱 Seeding crop plans...');
  const crops = [
    {
      name: 'Pechay Batch 2', category: 'vegetables', quantity_kg: 50, stage: 'growing',
      planted_date:   new Date(Date.now() - 14 * 86400000).toISOString().split('T')[0],
      harvest_date:   new Date(Date.now() + 20 * 86400000).toISOString().split('T')[0],
      field_location: 'Field A, Barangay San Felipe',
    },
    {
      name: 'Kamote Crop', category: 'root_crops', quantity_kg: 200, stage: 'planted',
      planted_date:   new Date(Date.now() - 7  * 86400000).toISOString().split('T')[0],
      harvest_date:   new Date(Date.now() + 60 * 86400000).toISOString().split('T')[0],
      field_location: 'Field B, Barangay San Felipe',
    },
  ];

  for (const c of crops) {
    const { error } = await supabase.from('crop_plans').insert({ ...c, farmer_id: fid });
    if (error) console.warn(`⚠️  Crop plan "${c.name}": ${error.message}`);
  }
  console.log('✅ Seeded crop plans');
}

// ── Main ──────────────────────────────────────────────────────
async function runSeed() {
  console.log('🌱 NagaGuno Database Seeder\n');

  try {
    await seedAdmin();
    const farmerIds = await seedTestUsers();
    await seedFarmerData(farmerIds);

    console.log('\n🎉 Seeding complete!');
    console.log('\nTest accounts:');
    TEST_USERS.forEach(u =>
      console.log(`  ${u.role.padEnd(8)} ${u.email.padEnd(30)} ${u.password}`)
    );
    console.log(`  ${'admin'.padEnd(8)} ${process.env.ADMIN_EMAIL}`);

  } catch (err) {
    console.error('❌ Seed failed:', err.message);
  } finally {
    await pool.end();
    process.exit(0);
  }
}

runSeed();