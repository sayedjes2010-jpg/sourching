require('dotenv').config({ path: '../.env' });
const express = require('express');
const cors = require('cors');
const path = require('path');
const rateLimit = require('express-rate-limit');
const { createClient } = require('@supabase/supabase-js');

const app = express();
const PORT = 8888;
const isDev = process.env.NODE_ENV !== 'production';

// ── Supabase admin client ───────────────────────────────────────────────────
const supabase = createClient(
  process.env.SUPABASE_URL || '',
  process.env.SUPABASE_SERVICE_ROLE_KEY || ''
);

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({
  origin: isDev
    ? (origin, cb) => cb(null, true)   // allow any localhost origin in dev
    : true,
  credentials: true,
}));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

const limiter = rateLimit({ windowMs: 15 * 60 * 1000, max: 500, standardHeaders: true, legacyHeaders: false });
app.use('/api', limiter);

// ── Auth middleware ─────────────────────────────────────────────────────────
const authMiddleware = async (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'No token provided' });
  const { data: { user }, error } = await supabase.auth.getUser(token);
  if (error || !user) return res.status(401).json({ error: 'Invalid token' });
  req.user = user;
  next();
};

// ── Health check ────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// ── Analytics endpoint (complex queries) ───────────────────────────────────
app.get('/api/analytics/summary', authMiddleware, async (req, res) => {
  try {
    const [products, suppliers, competitors, categories] = await Promise.all([
      supabase.from('products').select('id, status, cost_price, target_sell_price, potentiality_score, created_at', { count: 'exact' }),
      supabase.from('suppliers').select('id, status, country, rating', { count: 'exact' }),
      supabase.from('competitors').select('id', { count: 'exact' }),
      supabase.from('categories').select('id', { count: 'exact' }),
    ]);

    const productRows = products.data || [];
    const supplierRows = suppliers.data || [];

    const byStatus = productRows.reduce((acc, p) => { acc[p.status] = (acc[p.status] || 0) + 1; return acc; }, {});
    const avgScore = productRows.length ? (productRows.reduce((s, p) => s + (p.potentiality_score || 0), 0) / productRows.filter(p => p.potentiality_score).length).toFixed(1) : 0;
    const avgMargin = productRows.filter(p => p.cost_price && p.target_sell_price).map(p => ((p.target_sell_price - p.cost_price) / p.target_sell_price * 100)).reduce((s, m, _, a) => s + m / a.length, 0).toFixed(1);

    const suppliersByCountry = supplierRows.reduce((acc, s) => { if (s.country) acc[s.country] = (acc[s.country] || 0) + 1; return acc; }, {});
    const topCountries = Object.entries(suppliersByCountry).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([country, count]) => ({ country, count }));

    // Monthly product additions
    const now = new Date();
    const monthlyData = Array.from({ length: 6 }, (_, i) => {
      const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
      const label = d.toLocaleString('default', { month: 'short' });
      const count = productRows.filter(p => {
        const c = new Date(p.created_at);
        return c.getMonth() === d.getMonth() && c.getFullYear() === d.getFullYear();
      }).length;
      return { label, count };
    });

    res.json({
      totals: {
        products: products.count || 0,
        suppliers: suppliers.count || 0,
        competitors: competitors.count || 0,
        categories: categories.count || 0,
      },
      productsByStatus: byStatus,
      avgPotentialityScore: parseFloat(avgScore),
      avgMarginPercent: parseFloat(avgMargin),
      topSupplierCountries: topCountries,
      monthlyProductAdditions: monthlyData,
      supplierRatingDist: [1,2,3,4,5].map(r => ({ rating: r, count: supplierRows.filter(s => s.rating === r).length })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Analytics error' });
  }
});

// ── User management (requires service-role key) ────────────────────────────
app.post('/api/users/create', authMiddleware, async (req, res) => {
  try {
    const { data: caller } = await supabase.from('profiles').select('role').eq('id', req.user.id).single();
    if (!caller || caller.role !== 'admin') return res.status(403).json({ error: 'Admin access required' });

    const { email, password, full_name, role, permissions } = req.body;
    if (!email || !password) return res.status(400).json({ error: 'Email and password are required' });

    const { data, error } = await supabase.auth.admin.createUser({
      email, password, email_confirm: true, user_metadata: { full_name: full_name || '' },
    });
    if (error) return res.status(400).json({ error: error.message });

    if (data.user?.id) {
      await supabase.from('profiles').upsert({
        id: data.user.id, email,
        full_name: full_name || '',
        role: role || 'manager',
        permissions: (role === 'admin') ? {} : (permissions || {}),
      });
    }
    res.json({ user: data.user });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message || 'Failed to create user' });
  }
});

// ── Serve React build in production ────────────────────────────────────────
if (!isDev) {
  const distPath = path.join(__dirname, '../client/dist');
  app.use(express.static(distPath));
  app.get('*', (req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

// ── Error handling ──────────────────────────────────────────────────────────
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({ error: 'Internal server error' });
});

// ── Error handlers — log but don't crash ────────────────────────────────────
process.on('uncaughtException', (err) => {
  console.error('\n[Server] Uncaught Exception:', err.message);
  console.error(err.stack);
});
process.on('unhandledRejection', (reason) => {
  console.error('\n[Server] Unhandled Rejection:', reason);
});

const server = app.listen(PORT, () => {
  console.log(`\n   PSM Server running on http://localhost:${PORT}`);
  console.log(`   Mode: ${isDev ? 'development' : 'production'}\n`);
});

process.on('SIGTERM', () => {
  server.close(() => {
    console.log('Process terminated');
    process.exit(0);
  });
});