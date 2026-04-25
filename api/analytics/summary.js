const { supabase, cors, auth } = require('../_lib');

module.exports = async (req, res) => {
  cors(res);
  if (req.method === 'OPTIONS') return res.status(200).end();

  const user = await auth(req);
  if (!user) return res.status(401).json({ error: 'Unauthorized' });

  try {
    const [products, suppliers, competitors, categories] = await Promise.all([
      supabase.from('products').select('id, status, cost_price, target_sell_price, potentiality_score, created_at'),
      supabase.from('suppliers').select('id, status, country, rating'),
      supabase.from('competitors').select('id'),
      supabase.from('categories').select('id'),
    ]);

    const productRows  = products.data  || [];
    const supplierRows = suppliers.data || [];

    const byStatus = productRows.reduce((acc, p) => {
      acc[p.status] = (acc[p.status] || 0) + 1; return acc;
    }, {});

    const scored    = productRows.filter(p => p.potentiality_score);
    const avgScore  = scored.length
      ? (scored.reduce((s, p) => s + p.potentiality_score, 0) / scored.length).toFixed(1)
      : 0;

    const margined  = productRows.filter(p => p.cost_price && p.target_sell_price);
    const avgMargin = margined.length
      ? (margined.reduce((s, p) => s + (p.target_sell_price - p.cost_price) / p.target_sell_price * 100, 0) / margined.length).toFixed(1)
      : 0;

    const suppliersByCountry = supplierRows.reduce((acc, s) => {
      if (s.country) acc[s.country] = (acc[s.country] || 0) + 1; return acc;
    }, {});
    const topCountries = Object.entries(suppliersByCountry)
      .sort((a, b) => b[1] - a[1]).slice(0, 5)
      .map(([country, count]) => ({ country, count }));

    const now = new Date();
    const monthlyProductAdditions = Array.from({ length: 6 }, (_, i) => {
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
        products:    productRows.length,
        suppliers:   supplierRows.length,
        competitors: (competitors.data || []).length,
        categories:  (categories.data  || []).length,
      },
      productsByStatus: byStatus,
      avgPotentialityScore:   parseFloat(avgScore),
      avgMarginPercent:       parseFloat(avgMargin),
      topSupplierCountries:   topCountries,
      monthlyProductAdditions,
      supplierRatingDist: [1,2,3,4,5].map(r => ({
        rating: r,
        count: supplierRows.filter(s => s.rating === r).length,
      })),
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Analytics error' });
  }
};
