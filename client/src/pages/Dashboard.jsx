import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Package, Truck, ShoppingCart, BarChart2, TrendingUp,
  Activity, Globe, Star, Plus, ArrowRight, Layers
} from 'lucide-react';
import {
  AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell,
  XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend,
} from 'recharts';
import { fetchAnalytics, getProducts } from '../lib/api';
import StatCard from '../components/ui/StatCard';
import Spinner from '../components/ui/Spinner';
import Badge, { StatusBadge } from '../components/ui/Badge';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency, scoreColor } from '../lib/utils';

const STATUS_COLORS = {
  sourcing: '#3b82f6', sampling: '#f59e0b', active: '#22c55e',
  inactive: '#94a3b8', discontinued: '#ef4444',
};

const SCORE_COLORS = ['#ef4444', '#ef4444', '#f97316', '#f97316', '#f59e0b', '#f59e0b', '#84cc16', '#22c55e', '#22c55e', '#10b981'];

export default function Dashboard() {
  const { profile } = useAuth();
  const navigate = useNavigate();

  const { data: analytics, isLoading: loadingAnalytics } = useQuery({
    queryKey: ['analytics'],
    queryFn: fetchAnalytics,
    staleTime: 1000 * 60 * 5,
  });

  const { data: recentProducts = [], isLoading: loadingProducts } = useQuery({
    queryKey: ['products', '', '', ''],
    queryFn: () => getProducts({}),
    select: (data) => data.slice(0, 8),
  });

  const loading = loadingAnalytics;

  if (loading) {
    return <div className="flex items-center justify-center py-32"><Spinner size="lg" /></div>;
  }

  const totals = analytics?.totals || {};
  const byStatus = analytics?.productsByStatus || {};
  const monthly = analytics?.monthlyProductAdditions || [];
  const topCountries = analytics?.topSupplierCountries || [];
  const ratingDist = analytics?.supplierRatingDist || [];

  const pieData = Object.entries(byStatus).map(([name, value]) => ({ name, value }));

  return (
    <div className="space-y-5">
      {/* Welcome */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Welcome back, {profile?.full_name?.split(' ')[0] || 'there'} 👋
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">Here's your sourcing overview</p>
        </div>
        <button className="btn-primary" onClick={() => navigate('/products/new')}>
          <Plus size={14} /> Add Product
        </button>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-4 gap-3">
        <StatCard label="Total Products" value={totals.products ?? '—'} icon={Package} color="primary"
          sub={`${byStatus.active || 0} active`} />
        <StatCard label="Suppliers" value={totals.suppliers ?? '—'} icon={Truck} color="blue"
          sub="tracked suppliers" />
        <StatCard label="Competitors" value={totals.competitors ?? '—'} icon={ShoppingCart} color="yellow"
          sub="monitored" />
        <StatCard label="Categories" value={totals.categories ?? '—'} icon={Layers} color="green"
          sub="product categories" />
      </div>

      {/* Second row KPIs */}
      <div className="grid grid-cols-3 gap-3">
        <div className="card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-primary-50 flex items-center justify-center">
            <BarChart2 size={18} className="text-primary-600" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">Avg Potentiality</p>
            <p className={`text-2xl font-bold ${scoreColor(analytics?.avgPotentialityScore)}`}>
              {analytics?.avgPotentialityScore || '—'}<span className="text-sm text-slate-300">/10</span>
            </p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-green-50 flex items-center justify-center">
            <TrendingUp size={18} className="text-green-600" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">Avg Gross Margin</p>
            <p className="text-2xl font-bold text-green-600">
              {analytics?.avgMarginPercent ? `${analytics.avgMarginPercent}%` : '—'}
            </p>
          </div>
        </div>
        <div className="card p-4 flex items-center gap-4">
          <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center">
            <Activity size={18} className="text-blue-600" />
          </div>
          <div>
            <p className="text-xs text-slate-400 uppercase tracking-wide">Active Listings</p>
            <p className="text-2xl font-bold text-blue-600">{byStatus.active || 0}</p>
          </div>
        </div>
      </div>

      {/* Charts row */}
      <div className="grid grid-cols-3 gap-4">
        {/* Monthly additions */}
        <div className="col-span-2 card p-4">
          <p className="section-title mb-4">Products Added (Last 6 Months)</p>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={monthly} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <defs>
                <linearGradient id="colorProd" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#6366f1" stopOpacity={0.15} />
                  <stop offset="95%" stopColor="#6366f1" stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
              <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94a3b8' }} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
              <Area type="monotone" dataKey="count" stroke="#6366f1" strokeWidth={2} fill="url(#colorProd)" name="Products" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Product by status pie */}
        <div className="card p-4">
          <p className="section-title mb-4">Products by Status</p>
          {pieData.length > 0 ? (
            <>
              <ResponsiveContainer width="100%" height={150}>
                <PieChart>
                  <Pie data={pieData} cx="50%" cy="50%" innerRadius={40} outerRadius={65} paddingAngle={3} dataKey="value">
                    {pieData.map((entry, i) => (
                      <Cell key={i} fill={STATUS_COLORS[entry.name] || '#94a3b8'} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                </PieChart>
              </ResponsiveContainer>
              <div className="space-y-1.5 mt-2">
                {pieData.map(e => (
                  <div key={e.name} className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2 h-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[e.name] || '#94a3b8' }} />
                      <span className="text-slate-600 capitalize">{e.name}</span>
                    </div>
                    <span className="font-semibold text-slate-700">{e.value}</span>
                  </div>
                ))}
              </div>
            </>
          ) : (
            <div className="flex items-center justify-center h-32 text-slate-400 text-sm">No data</div>
          )}
        </div>
      </div>

      {/* Bottom row */}
      <div className="grid grid-cols-3 gap-4">
        {/* Top supplier countries */}
        <div className="card p-4">
          <p className="section-title mb-3">Top Supplier Countries</p>
          {topCountries.length > 0 ? (
            <div className="space-y-2">
              {topCountries.map((c, i) => (
                <div key={i} className="flex items-center gap-2">
                  <span className="text-xs text-slate-500 w-4">{i + 1}</span>
                  <div className="flex-1">
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="text-slate-700 font-medium flex items-center gap-1"><Globe size={10}/>{c.country}</span>
                      <span className="text-slate-400">{c.count}</span>
                    </div>
                    <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
                      <div className="h-1.5 bg-primary-400 rounded-full" style={{ width: `${(c.count / topCountries[0].count) * 100}%` }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-sm text-slate-400 text-center py-4">No supplier data</p>
          )}
        </div>

        {/* Supplier rating distribution */}
        <div className="card p-4">
          <p className="section-title mb-3">Supplier Ratings</p>
          <ResponsiveContainer width="100%" height={140}>
            <BarChart data={ratingDist} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
              <XAxis dataKey="rating" tick={{ fontSize: 11, fill: '#94a3b8' }} tickFormatter={v => `${v}★`} />
              <YAxis tick={{ fontSize: 11, fill: '#94a3b8' }} allowDecimals={false} />
              <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} formatter={(v) => [v, 'Suppliers']} />
              <Bar dataKey="count" name="Suppliers" radius={[4, 4, 0, 0]}>
                {ratingDist.map((_, i) => (
                  <Cell key={i} fill={['#ef4444', '#f97316', '#f59e0b', '#84cc16', '#22c55e'][i] || '#6366f1'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Recent products */}
        <div className="card p-4">
          <div className="flex items-center justify-between mb-3">
            <p className="section-title">Recent Products</p>
            <button onClick={() => navigate('/products')} className="text-xs text-primary-600 hover:underline flex items-center gap-1">
              View all <ArrowRight size={11} />
            </button>
          </div>
          {loadingProducts ? <Spinner /> : (
            <div className="space-y-2">
              {recentProducts.slice(0, 6).map(p => (
                <button key={p.id} onClick={() => navigate(`/products/${p.id}`)}
                  className="w-full flex items-center gap-2 p-2 rounded-lg hover:bg-slate-50 transition-colors text-left">
                  <div className="w-7 h-7 rounded-lg bg-primary-50 flex items-center justify-center flex-shrink-0">
                    <Package size={12} className="text-primary-600" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-medium text-slate-700 truncate">{p.name}</p>
                    <p className="text-[10px] text-slate-400">{p.category?.name || 'Uncategorized'}</p>
                  </div>
                  <StatusBadge status={p.status} />
                </button>
              ))}
              {recentProducts.length === 0 && (
                <p className="text-sm text-slate-400 text-center py-4">No products yet</p>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Quick actions */}
      <div className="card p-4">
        <p className="section-title mb-3">Quick Actions</p>
        <div className="flex flex-wrap gap-2">
          {[
            { label: 'Add Product', icon: Package, to: '/products/new', color: 'btn-primary' },
            { label: 'Add Supplier', icon: Truck, to: '/suppliers', color: 'btn-secondary' },
            { label: 'Add Competitor', icon: ShoppingCart, to: '/competitors', color: 'btn-secondary' },
            { label: 'Add Category', icon: Layers, to: '/categories', color: 'btn-secondary' },
          ].map(a => (
            <button key={a.label} onClick={() => navigate(a.to)} className={a.color}>
              <a.icon size={14} /> {a.label}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
