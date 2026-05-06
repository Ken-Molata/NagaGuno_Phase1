require('dotenv').config();
const express      = require('express');
const helmet       = require('helmet');
const cors         = require('cors');
const compression  = require('compression');
const cookieParser = require('cookie-parser');
const morgan       = require('morgan');
const rateLimit    = require('express-rate-limit');

const authRoutes = require('./routes/auth');

const app  = express();
const PORT = process.env.PORT || 5000;

// ── Security ──────────────────────────────────────────────────
app.use(helmet({
  crossOriginEmbedderPolicy: false,
  crossOriginResourcePolicy: { policy: 'cross-origin' },
  crossOriginOpenerPolicy: false, // ← ADD THIS
  contentSecurityPolicy: {
    directives: {
      defaultSrc:  ["'self'"],
      imgSrc:      ["'self'", "data:", "blob:", "https://*.supabase.co"],
      scriptSrc:   ["'self'"],
      styleSrc:    ["'self'", "https:", "'unsafe-inline'"],
      fontSrc:     ["'self'", "https:", "data:"],
      connectSrc:  ["'self'", "https://*.supabase.co"],
    },
  },
}));
// ── CORS ──────────────────────────────────────────────────────
const allowedOrigins = [
  'http://localhost:3000/',
  'http://localhost:3000',
  'http://127.0.0.1:3000',
  'http://localhost:5173',
  'http://localhost:3001',
  'https://nagaguno.vercel.app',
];
if (process.env.CLIENT_URL) allowedOrigins.push(process.env.CLIENT_URL);
if (process.env.FRONTEND_URL) allowedOrigins.push(process.env.FRONTEND_URL);

app.use(cors({
  origin: (origin, callback) => {
    if (!origin) return callback(null, true);
    if (allowedOrigins.includes(origin) || process.env.NODE_ENV !== 'production') {
      callback(null, true);
    } else {
      callback(new Error('Not allowed by CORS'));
    }
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With', 'Accept'],
}));

// Replace your existing rateLimit block in server.js with this:

// Replace your existing rateLimit block in server.js with this:

// ── Rate limiting ─────────────────────────────────────────────
const isDev = process.env.NODE_ENV !== 'production';

// Auth routes — skip entirely in dev, strict in prod
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      isDev ? 10000 : 20,
  skip:     () => isDev,             // ← skip rate limit completely in dev
  standardHeaders: true,
  legacyHeaders:   false,
  message: { success: false, message: 'Too many auth attempts, please try again later.' },
});

// General API limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max:      isDev ? 10000 : 200,
  skip:     (req) => isDev || req.path === '/health',
  standardHeaders: true,
  legacyHeaders:   false,
  message: { success: false, message: 'Too many requests, please try again later.' },
});

// Apply auth limiter only to auth routes
app.use('/api/auth', authLimiter);

// Apply general limiter to everything else
app.use('/api', apiLimiter);

// ── Body parsing ──────────────────────────────────────────────
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ── Logging ───────────────────────────────────────────────────
app.use(morgan(process.env.NODE_ENV === 'production' ? 'combined' : 'dev'));

// ── Health check ──────────────────────────────────────────────
app.get('/health', (req, res) => {
  res.json({
    status:       'ok',
    service:      'NagaGuno API',
    version:      '2.0',
    db_connected: true,
    timestamp:    new Date().toISOString(),
  });
});

// ── Routes ────────────────────────────────────────────────────
// ── Routes ────────────────────────────────────────────────────
// ── Routes ────────────────────────────────────────────────────
app.use('/api/auth',          require('./routes/auth.js'));
app.use('/api/profiles',      require('./routes/profile.js'));
app.use('/api/products',      require('./routes/products.js'));
app.use('/api/marketplace',   require('./routes/marketplace.js'));
app.use('/api/orders',        require('./routes/orders.js'));
app.use('/api/agreements',    require('./routes/agreement.js'));
app.use('/api/production',    require('./routes/cropPlans.js'));
app.use('/api/notifications', require('./routes/notifications.js'));
app.use('/api/admin',         require('./routes/admin.js'));
app.use('/api/dashboard',     require('./routes/dashboard.js'));

// ── 404 ───────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: `Route ${req.method} ${req.path} not found` });
});

// ── Global error handler ──────────────────────────────────────
app.use((err, req, res, next) => {
  console.error('❌ Unhandled error:', err);
  if (err.message === 'Not allowed by CORS') {
    return res.status(403).json({ success: false, message: 'CORS policy blocked this request.' });
  }
  res.status(err.status || 500).json({
    success: false,
    message: process.env.NODE_ENV === 'production' ? 'Internal server error' : err.message,
  });
});

// ── Start ─────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`\n🌱 NagaGuno API running on port ${PORT}`);
  console.log(`   Environment: ${process.env.NODE_ENV || 'development'}`);
  console.log(`   CORS Allowed: ${allowedOrigins.join(', ')}`);
  console.log(`   Health: http://localhost:${PORT}/health\n`);
});

module.exports = app;