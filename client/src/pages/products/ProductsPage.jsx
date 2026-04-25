import { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, Eye, Package, Search, X } from 'lucide-react';
import { getProducts, deleteProduct, categoriesApi } from '../../lib/api';
import Table from '../../components/ui/Table';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { StatusBadge } from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { formatCurrency, scoreColor } from '../../lib/utils';

const fmt  = (v, cur = 'USD') => v != null ? formatCurrency(v, cur) : null;
const best = (arr, key) => arr?.length ? Math.min(...arr.map(r => r[key]).filter(v => v != null)) : null;
const avg  = (arr, key) => {
  const vals = arr?.map(r => r[key]).filter(v => v != null) || [];
  return vals.length ? vals.reduce((s, v) => s + v, 0) / vals.length : null;
};

// Compact pill
const Pill = ({ label, value, color = 'slate' }) => {
  const colors = {
    slate:  'bg-slate-50 text-slate-600 border-slate-200',
    green:  'bg-green-50 text-green-700 border-green-200',
    blue:   'bg-blue-50 text-blue-700 border-blue-200',
    purple: 'bg-purple-50 text-purple-700 border-purple-200',
    amber:  'bg-amber-50 text-amber-700 border-amber-200',
  };
  return (
    <span className={`inline-flex items-center gap-0.5 text-[10px] font-semibold border rounded px-1.5 py-0.5 whitespace-nowrap ${colors[color]}`}>
      <span className="text-[9px] font-normal opacity-60">{label}</span> {value}
    </span>
  );
};

export default function ProductsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const [search, setSearch]             = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [deleting, setDeleting]         = useState(null);

  const { data = [], isLoading } = useQuery({
    queryKey: ['products', search, statusFilter, categoryFilter],
    queryFn:  () => getProducts({ search, status: statusFilter, category_id: categoryFilter }),
  });
  const { data: categories = [] } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.getAll });

  const del = useMutation({
    mutationFn: deleteProduct,
    onSuccess:  () => { qc.invalidateQueries(['products']); toast({ message: 'Product deleted', type: 'success' }); setDeleting(null); },
    onError:    (e) => toast({ message: e.message, type: 'error' }),
  });

  const cols = [
    // ── Image + Name ────────────────────────────────────────────────────────
    {
      label: 'Product', key: 'name', sortable: true, render: (v, r) => (
        <div className="flex items-center gap-2.5 min-w-0">
          {/* Thumbnail */}
          <div className="flex-shrink-0 w-10 h-10 rounded-lg overflow-hidden border border-slate-200 bg-slate-50">
            {r.images?.[0]
              ? <img src={r.images[0]} alt="" className="w-full h-full object-cover" />
              : <div className="w-full h-full flex items-center justify-center"><Package size={16} className="text-slate-300" /></div>
            }
          </div>
          <div className="min-w-0">
            <p className="font-semibold text-slate-800 text-sm leading-tight truncate max-w-[180px]">{v}</p>
            <div className="flex items-center gap-1.5 mt-0.5 flex-wrap">
              {r.sku && <code className="text-[9px] text-slate-400 bg-slate-100 px-1 rounded">{r.sku}</code>}
              {r.category?.name && (
                <span className="text-[10px] bg-primary-50 text-primary-600 border border-primary-100 px-1.5 py-0.5 rounded font-medium">{r.category.name}</span>
              )}
            </div>
          </div>
        </div>
      ),
    },

    // ── Cost / Target / Margin ────────────────────────────────────────────────
    {
      label: 'Cost · Target', key: 'cost_price', sortable: true, render: (v, r) => {
        const margin = r.cost_price && r.target_sell_price
          ? ((r.target_sell_price - r.cost_price) / r.target_sell_price * 100).toFixed(1)
          : null;
        return (
          <div className="space-y-0.5">
            {r.cost_price != null && (
              <div className="text-xs text-slate-500">
                Cost <b className="text-slate-700">{fmt(r.cost_price, r.currency)}</b>
              </div>
            )}
            {r.target_sell_price != null && (
              <div className="text-xs text-slate-500">
                Target <b className="text-green-600">{fmt(r.target_sell_price, r.currency)}</b>
              </div>
            )}
            {margin && (
              <span className="inline-block text-[10px] font-bold bg-green-50 text-green-700 border border-green-200 px-1.5 py-0.5 rounded">
                {margin}% margin
              </span>
            )}
            {!r.cost_price && !r.target_sell_price && <span className="text-slate-300 text-xs">—</span>}
          </div>
        );
      },
    },

    // ── Price Matrix ──────────────────────────────────────────────────────────
    {
      label: 'Price Matrix', render: (_, r) => {
        const entries = r.product_price_entries || [];
        const bestP   = best(entries, 'unit_price');
        const cur     = entries[0]?.currency || r.currency || 'USD';
        return (
          <div className="text-center">
            <div className="text-lg font-bold text-slate-700 leading-tight">{entries.length}</div>
            <div className="text-[10px] text-slate-400 mb-1">quotes</div>
            {bestP != null
              ? <Pill label="best" value={fmt(bestP, cur)} color="green" />
              : <span className="text-slate-300 text-[10px]">no data</span>
            }
          </div>
        );
      },
    },

    // ── Sale Prices ───────────────────────────────────────────────────────────
    {
      label: 'Sale Prices', render: (_, r) => {
        const sales = r.product_sale_prices || [];
        const bestS = best(sales, 'sale_price');
        const cur   = sales[0]?.currency || r.currency || 'USD';
        return (
          <div className="text-center">
            <div className="text-lg font-bold text-slate-700 leading-tight">{sales.length}</div>
            <div className="text-[10px] text-slate-400 mb-1">prices</div>
            {bestS != null
              ? <Pill label="best" value={fmt(bestS, cur)} color="blue" />
              : <span className="text-slate-300 text-[10px]">no data</span>
            }
          </div>
        );
      },
    },

    // ── Logistics ─────────────────────────────────────────────────────────────
    {
      label: 'Logistics', render: (_, r) => {
        const lqs   = r.product_logistics_quotes || [];
        const bestL = best(lqs, 'flat_price') ?? best(lqs, 'min_charge');
        const cur   = lqs[0]?.currency || r.currency || 'USD';
        return (
          <div className="text-center">
            <div className="text-lg font-bold text-slate-700 leading-tight">{lqs.length}</div>
            <div className="text-[10px] text-slate-400 mb-1">quotes</div>
            {bestL != null
              ? <Pill label="cheapest" value={fmt(bestL, cur)} color="purple" />
              : <span className="text-slate-300 text-[10px]">no data</span>
            }
          </div>
        );
      },
    },

    // ── Status + Score ────────────────────────────────────────────────────────
    {
      label: 'Status', key: 'status', sortable: true, render: (v, r) => (
        <div className="space-y-1">
          <StatusBadge status={v} />
          {r.potentiality_score && (
            <div className={`text-[10px] font-bold ${scoreColor(r.potentiality_score)}`}>
              ★ {r.potentiality_score}<span className="font-normal opacity-50">/10</span>
            </div>
          )}
        </div>
      ),
    },

    // ── Tags ──────────────────────────────────────────────────────────────────
    {
      label: 'Tags', render: (_, r) => {
        const tags = r.product_tags || [];
        if (!tags.length) return <span className="text-slate-300 text-xs">—</span>;
        return (
          <div className="flex flex-wrap gap-1 max-w-[120px]">
            {tags.slice(0, 2).map(t => t.tag && (
              <span key={t.tag.id} className="text-[9px] font-semibold border rounded px-1.5 py-0.5"
                style={{ backgroundColor: t.tag.color + '18', color: t.tag.color, borderColor: t.tag.color + '40' }}>
                {t.tag.name}
              </span>
            ))}
            {tags.length > 2 && <span className="text-[9px] bg-slate-100 text-slate-400 px-1 py-0.5 rounded">+{tags.length - 2}</span>}
          </div>
        );
      },
    },

    // ── Actions ───────────────────────────────────────────────────────────────
    {
      label: '', render: (_, r) => (
        <div className="flex items-center gap-0.5 justify-end">
          <button className="btn-ghost py-1 px-1.5" onClick={() => navigate(`/products/${r.id}`)} title="View"><Eye size={13} /></button>
          <button className="btn-ghost py-1 px-1.5" onClick={() => navigate(`/products/${r.id}/edit`)} title="Edit"><Edit2 size={13} /></button>
          <button className="btn-ghost py-1 px-1.5 text-red-400 hover:bg-red-50" onClick={() => setDeleting(r)} title="Delete"><Trash2 size={13} /></button>
        </div>
      ), width: 80,
    },
  ];

  const activeCount   = data.filter(p => p.status === 'active').length;
  const sourcingCount = data.filter(p => p.status === 'sourcing').length;
  const hasFilter     = statusFilter || categoryFilter || search;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="page-title">Products</h1>
          <p className="text-sm text-slate-400 mt-0.5">
            {data.length} total · <span className="text-green-600 font-medium">{activeCount} active</span> · <span className="text-blue-600 font-medium">{sourcingCount} sourcing</span>
          </p>
        </div>
        <button className="btn-primary shrink-0" onClick={() => navigate('/products/new')}>
          <Plus size={15} /> Add Product
        </button>
      </div>

      {/* Filter + Search bar */}
      <div className="flex flex-wrap items-center gap-2">
        {/* Search */}
        <div className="relative flex-1 min-w-[160px] max-w-xs">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Search products..."
            className="input pl-7 py-1.5 text-xs w-full"
          />
          {search && (
            <button onClick={() => setSearch('')} className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
              <X size={12} />
            </button>
          )}
        </div>

        {/* Status filter */}
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="input w-auto py-1.5 text-xs shrink-0">
          <option value="">All Statuses</option>
          <option value="sourcing">Sourcing</option>
          <option value="sampling">Sampling</option>
          <option value="active">Active</option>
          <option value="inactive">Inactive</option>
          <option value="discontinued">Discontinued</option>
        </select>

        {/* Category filter */}
        <select value={categoryFilter} onChange={e => setCategoryFilter(e.target.value)} className="input w-auto py-1.5 text-xs shrink-0">
          <option value="">All Categories</option>
          {categories.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
        </select>

        {/* Clear */}
        {hasFilter && (
          <button className="btn-ghost py-1.5 px-2 text-xs text-slate-500 shrink-0" onClick={() => { setStatusFilter(''); setCategoryFilter(''); setSearch(''); }}>
            <X size={11} /> Clear
          </button>
        )}
      </div>

      {/* Table — horizontally scrollable on small screens */}
      <div className="card p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <Table
            columns={cols}
            data={data}
            loading={isLoading}
            emptyMessage="No products yet — add your first product"
            pageSize={25}
          />
        </div>
      </div>

      <ConfirmDialog
        open={!!deleting}
        onClose={() => setDeleting(null)}
        onConfirm={() => del.mutate(deleting?.id)}
        loading={del.isPending}
        title="Delete Product"
        message={`Permanently delete "${deleting?.name}"?`}
      />
    </div>
  );
}
