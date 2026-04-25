import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Trash2, Star, ChevronDown, ExternalLink, Check } from 'lucide-react';
import {
  getSuppliers, upsertSupplier, deleteSupplier,
  getSourcingAgents, upsertSourcingAgent, deleteSourcingAgent,
  competitorsApi,
  getLogisticsCompanies, upsertLogisticsCompany, deleteLogisticsCompany,
} from '../../lib/api';
import { useToast } from '../../components/ui/Toast';
import { COUNTRIES, CURRENCIES } from '../../lib/utils';

const STATUS_COLORS = {
  active:   'bg-green-100 text-green-700',
  inactive: 'bg-slate-100 text-slate-500',
  pending:  'bg-yellow-100 text-yellow-700',
  blocked:  'bg-red-100 text-red-600',
};

const CI = 'input text-sm py-1.5'; // compact input class

function Stars({ n = 0, max = 5 }) {
  return (
    <span className="flex gap-0.5">
      {Array.from({ length: max }, (_, i) => (
        <Star key={i} size={11} className={i < n ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200'} />
      ))}
    </span>
  );
}

function StatusPill({ v }) {
  return <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${STATUS_COLORS[v] || 'bg-slate-100 text-slate-500'}`}>{v || '—'}</span>;
}

/* ─────────────────────────────── SUPPLIERS ─────────────────────────────── */
const BLANK_SUP = { company_name: '', contact_person: '', country: '', email: '', phone: '', status: 'active', rating: '', currency: 'USD' };

function SuppliersSection() {
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState(BLANK_SUP);
  const { data: rows = [] } = useQuery({ queryKey: ['suppliers', ''], queryFn: () => getSuppliers() });

  const add = useMutation({
    mutationFn: (s) => upsertSupplier(s),
    onSuccess: () => { qc.invalidateQueries(['suppliers']); setForm(BLANK_SUP); toast({ message: 'Supplier added', type: 'success' }); },
    onError: e => toast({ message: e.message, type: 'error' }),
  });
  const del = useMutation({
    mutationFn: deleteSupplier,
    onSuccess: () => { qc.invalidateQueries(['suppliers']); toast({ message: 'Deleted', type: 'success' }); },
    onError: e => toast({ message: e.message, type: 'error' }),
  });

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const submit = () => {
    if (!form.company_name.trim()) return;
    add.mutate({ ...form, rating: form.rating ? parseInt(form.rating) : null, sourcing_platform_id: null });
  };

  return (
    <Section title="Suppliers" count={rows.length} color="blue">
      {/* Quick-add row */}
      <QuickRow onAdd={submit} pending={add.isPending}>
        <input value={form.company_name} onChange={f('company_name')} onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Company name *" className={`${CI} flex-[2] min-w-0`} />
        <input value={form.contact_person} onChange={f('contact_person')} placeholder="Contact" className={`${CI} flex-1 min-w-0`} />
        <CountrySelect value={form.country} onChange={f('country')} />
        <input value={form.email} onChange={f('email')} placeholder="Email" className={`${CI} flex-1 min-w-0`} type="email" />
        <input value={form.phone} onChange={f('phone')} placeholder="Phone" className={`${CI} w-28 min-w-0`} />
        <select value={form.status} onChange={f('status')} className={`${CI} w-24`}>
          {['active','inactive','pending'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
        <select value={form.currency} onChange={f('currency')} className={`${CI} w-20`}>
          {CURRENCIES.slice(0,15).map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <select value={form.rating} onChange={f('rating')} className={`${CI} w-20`}>
          <option value="">★ Rating</option>
          {[1,2,3,4,5].map(n => <option key={n} value={n}>{'★'.repeat(n)}</option>)}
        </select>
      </QuickRow>

      {/* List */}
      <div className="divide-y divide-slate-100">
        {rows.map(r => (
          <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 group text-sm">
            <div className="flex-[2] min-w-0">
              <p className="font-bold text-slate-800 truncate">{r.company_name}</p>
              {r.contact_person && <p className="text-xs text-slate-400 truncate">{r.contact_person}</p>}
            </div>
            <span className="flex-1 text-slate-500 truncate min-w-0">{r.country || '—'}</span>
            <span className="flex-1 text-slate-500 truncate min-w-0">{r.email || '—'}</span>
            <span className="w-28 text-slate-500 truncate">{r.phone || '—'}</span>
            <StatusPill v={r.status} />
            <span className="w-10 text-xs font-bold text-slate-500">{r.currency}</span>
            <Stars n={r.rating || 0} />
            <button onClick={() => { if (confirm(`Delete "${r.company_name}"?`)) del.mutate(r.id); }}
              className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-red-500 transition-opacity flex-shrink-0">
              <Trash2 size={13} />
            </button>
          </div>
        ))}
        {rows.length === 0 && <EmptyRow text="No suppliers yet" />}
      </div>
    </Section>
  );
}

/* ─────────────────────────────── SOURCING AGENTS ───────────────────────── */
const BLANK_AGENT = { name: '', company_name: '', country: '', email: '', phone: '', commission_rate: '', commission_type: 'percentage', status: 'active' };

function AgentsSection() {
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState(BLANK_AGENT);
  const { data: rows = [] } = useQuery({ queryKey: ['sourcing_agents', ''], queryFn: () => getSourcingAgents() });

  const add = useMutation({
    mutationFn: (a) => upsertSourcingAgent(a),
    onSuccess: () => { qc.invalidateQueries(['sourcing_agents']); setForm(BLANK_AGENT); toast({ message: 'Agent added', type: 'success' }); },
    onError: e => toast({ message: e.message, type: 'error' }),
  });
  const del = useMutation({
    mutationFn: deleteSourcingAgent,
    onSuccess: () => { qc.invalidateQueries(['sourcing_agents']); toast({ message: 'Deleted', type: 'success' }); },
    onError: e => toast({ message: e.message, type: 'error' }),
  });

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const submit = () => {
    if (!form.name.trim()) return;
    add.mutate({ ...form, commission_rate: form.commission_rate ? parseFloat(form.commission_rate) : null });
  };

  return (
    <Section title="Sourcing Agents" count={rows.length} color="purple">
      <QuickRow onAdd={submit} pending={add.isPending}>
        <input value={form.name} onChange={f('name')} onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Agent name *" className={`${CI} flex-[2] min-w-0`} />
        <input value={form.company_name} onChange={f('company_name')} placeholder="Company" className={`${CI} flex-1 min-w-0`} />
        <CountrySelect value={form.country} onChange={f('country')} />
        <input value={form.email} onChange={f('email')} placeholder="Email" className={`${CI} flex-1 min-w-0`} type="email" />
        <input value={form.phone} onChange={f('phone')} placeholder="Phone" className={`${CI} w-28 min-w-0`} />
        <div className="flex items-center gap-1 w-32 flex-shrink-0">
          <input value={form.commission_rate} onChange={f('commission_rate')} placeholder="Comm%" className={`${CI} flex-1 min-w-0`} type="number" step="0.1" min="0" />
          <span className="text-xs text-slate-400 font-bold">%</span>
        </div>
        <select value={form.status} onChange={f('status')} className={`${CI} w-24`}>
          {['active','inactive','pending'].map(s => <option key={s} value={s}>{s}</option>)}
        </select>
      </QuickRow>

      <div className="divide-y divide-slate-100">
        {rows.map(r => (
          <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 group text-sm">
            <div className="flex-[2] min-w-0">
              <p className="font-bold text-slate-800 truncate">{r.name}</p>
              {r.company_name && <p className="text-xs text-slate-400 truncate">{r.company_name}</p>}
            </div>
            <span className="flex-1 text-slate-500 truncate min-w-0">{r.country || '—'}</span>
            <span className="flex-1 text-slate-500 truncate min-w-0">{r.email || '—'}</span>
            <span className="w-28 text-slate-500 truncate">{r.phone || '—'}</span>
            <span className="w-32 text-slate-600 font-semibold">{r.commission_rate != null ? `${r.commission_rate}%` : '—'}</span>
            <StatusPill v={r.status} />
            <button onClick={() => { if (confirm(`Delete "${r.name}"?`)) del.mutate(r.id); }}
              className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-red-500 transition-opacity flex-shrink-0">
              <Trash2 size={13} />
            </button>
          </div>
        ))}
        {rows.length === 0 && <EmptyRow text="No sourcing agents yet" />}
      </div>
    </Section>
  );
}

/* ─────────────────────────────── COMPETITORS ───────────────────────────── */
const BLANK_COMP = { name: '', website: '', country: '', marketplace: '', notes: '' };
const MARKETPLACES = ['Amazon', 'eBay', 'Walmart', 'Etsy', 'Shopify', 'AliExpress', 'Taobao', 'JD.com', 'Lazada', 'Shopee', 'Own Website', 'Other'];

function CompetitorsSection() {
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState(BLANK_COMP);
  const { data: rows = [] } = useQuery({ queryKey: ['competitors'], queryFn: competitorsApi.getAll });

  const add = useMutation({
    mutationFn: competitorsApi.upsert,
    onSuccess: () => { qc.invalidateQueries(['competitors']); setForm(BLANK_COMP); toast({ message: 'Competitor added', type: 'success' }); },
    onError: e => toast({ message: e.message, type: 'error' }),
  });
  const del = useMutation({
    mutationFn: competitorsApi.delete,
    onSuccess: () => { qc.invalidateQueries(['competitors']); toast({ message: 'Deleted', type: 'success' }); },
    onError: e => toast({ message: e.message, type: 'error' }),
  });

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const submit = () => { if (!form.name.trim()) return; add.mutate(form); };

  return (
    <Section title="Competitors" count={rows.length} color="red">
      <QuickRow onAdd={submit} pending={add.isPending}>
        <input value={form.name} onChange={f('name')} onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Competitor name *" className={`${CI} flex-[2] min-w-0`} />
        <input value={form.website} onChange={f('website')} placeholder="Website URL" className={`${CI} flex-[2] min-w-0`} />
        <CountrySelect value={form.country} onChange={f('country')} />
        <select value={form.marketplace} onChange={f('marketplace')} className={`${CI} flex-1`}>
          <option value="">Marketplace</option>
          {MARKETPLACES.map(m => <option key={m} value={m}>{m}</option>)}
        </select>
        <input value={form.notes} onChange={f('notes')} placeholder="Notes" className={`${CI} flex-1 min-w-0`} />
      </QuickRow>

      <div className="divide-y divide-slate-100">
        {rows.map(r => (
          <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 group text-sm">
            <span className="flex-[2] font-bold text-slate-800 truncate min-w-0">{r.name}</span>
            <span className="flex-[2] min-w-0">
              {r.website
                ? <a href={r.website.startsWith('http') ? r.website : `https://${r.website}`} target="_blank" rel="noopener noreferrer"
                    className="text-primary-600 hover:underline flex items-center gap-1 truncate">
                    {r.website} <ExternalLink size={11} className="flex-shrink-0" />
                  </a>
                : <span className="text-slate-400">—</span>}
            </span>
            <span className="flex-1 text-slate-500 truncate min-w-0">{r.country || '—'}</span>
            <span className="flex-1 text-slate-500 truncate min-w-0">{r.marketplace || '—'}</span>
            <span className="flex-1 text-slate-400 text-xs truncate min-w-0">{r.notes || ''}</span>
            <button onClick={() => { if (confirm(`Delete "${r.name}"?`)) del.mutate(r.id); }}
              className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-red-500 transition-opacity flex-shrink-0">
              <Trash2 size={13} />
            </button>
          </div>
        ))}
        {rows.length === 0 && <EmptyRow text="No competitors yet" />}
      </div>
    </Section>
  );
}

/* ─────────────────────────────── LOGISTICS ─────────────────────────────── */
const SERVICE_TYPES = ['Air', 'Sea', 'Road', 'Express', 'Courier', 'Rail'];
const BLANK_LOG = { name: '', country: '', service_types: [], transit_time_min: '', transit_time_max: '', price_per_kg: '', currency: 'USD', status: 'active' };

function LogisticsSection() {
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState(BLANK_LOG);
  const { data: rows = [] } = useQuery({ queryKey: ['logistics'], queryFn: () => getLogisticsCompanies() });

  const add = useMutation({
    mutationFn: (l) => upsertLogisticsCompany(l),
    onSuccess: () => { qc.invalidateQueries(['logistics']); setForm(BLANK_LOG); toast({ message: 'Logistics company added', type: 'success' }); },
    onError: e => toast({ message: e.message, type: 'error' }),
  });
  const del = useMutation({
    mutationFn: deleteLogisticsCompany,
    onSuccess: () => { qc.invalidateQueries(['logistics']); toast({ message: 'Deleted', type: 'success' }); },
    onError: e => toast({ message: e.message, type: 'error' }),
  });

  const f = k => e => setForm(p => ({ ...p, [k]: e.target.value }));
  const toggleService = s => setForm(p => ({
    ...p, service_types: p.service_types.includes(s) ? p.service_types.filter(x => x !== s) : [...p.service_types, s],
  }));
  const submit = () => {
    if (!form.name.trim()) return;
    add.mutate({
      ...form,
      transit_time_min: form.transit_time_min ? parseInt(form.transit_time_min) : null,
      transit_time_max: form.transit_time_max ? parseInt(form.transit_time_max) : null,
      price_per_kg: form.price_per_kg ? parseFloat(form.price_per_kg) : null,
      service_types: form.service_types.length ? form.service_types : null,
    });
  };

  return (
    <Section title="Logistics Companies" count={rows.length} color="green">
      <div className="px-4 py-3 bg-slate-50 border-b border-slate-200 space-y-2">
        <div className="flex items-center gap-2 flex-wrap">
          <input value={form.name} onChange={f('name')} onKeyDown={e => e.key === 'Enter' && submit()} placeholder="Company name *" className={`${CI} flex-[2] min-w-0`} />
          <CountrySelect value={form.country} onChange={f('country')} />
          <div className="flex items-center gap-1.5 flex-shrink-0">
            <span className="text-xs font-bold text-slate-500">Transit:</span>
            <input value={form.transit_time_min} onChange={f('transit_time_min')} placeholder="Min" className={`${CI} w-14`} type="number" />
            <span className="text-slate-400 text-sm">–</span>
            <input value={form.transit_time_max} onChange={f('transit_time_max')} placeholder="Max" className={`${CI} w-14`} type="number" />
            <span className="text-xs text-slate-400">days</span>
          </div>
          <div className="flex items-center gap-1">
            <input value={form.price_per_kg} onChange={f('price_per_kg')} placeholder="$/kg" className={`${CI} w-20`} type="number" step="0.01" />
            <select value={form.currency} onChange={f('currency')} className={`${CI} w-18`}>
              {CURRENCIES.slice(0,10).map(c => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
          <select value={form.status} onChange={f('status')} className={`${CI} w-24`}>
            {['active','inactive'].map(s => <option key={s} value={s}>{s}</option>)}
          </select>
          <button onClick={submit} disabled={!form.name.trim() || add.isPending}
            className="btn-primary py-1.5 px-3 text-sm flex-shrink-0">
            <Plus size={14} /> Add
          </button>
        </div>
        {/* Service type chips */}
        <div className="flex items-center gap-1.5 flex-wrap">
          <span className="text-xs font-bold text-slate-500">Services:</span>
          {SERVICE_TYPES.map(s => (
            <button key={s} type="button" onClick={() => toggleService(s)}
              className={`px-2 py-0.5 rounded-full text-xs font-bold border transition-all ${
                form.service_types.includes(s)
                  ? 'bg-green-600 border-green-600 text-white'
                  : 'bg-white border-slate-300 text-slate-600 hover:border-green-400'
              }`}>{s}</button>
          ))}
        </div>
      </div>

      <div className="divide-y divide-slate-100">
        {rows.map(r => (
          <div key={r.id} className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50 group text-sm">
            <span className="flex-[2] font-bold text-slate-800 truncate min-w-0">{r.name}</span>
            <span className="flex-1 text-slate-500 truncate">{r.country || '—'}</span>
            <div className="flex-1 flex flex-wrap gap-1">
              {(r.service_types || []).map(s => (
                <span key={s} className="px-1.5 py-0.5 bg-green-50 text-green-700 rounded text-xs font-bold">{s}</span>
              ))}
              {!r.service_types?.length && <span className="text-slate-400">—</span>}
            </div>
            <span className="w-24 text-slate-500">
              {r.transit_time_min || r.transit_time_max
                ? `${r.transit_time_min ?? '?'}–${r.transit_time_max ?? '?'} days`
                : '—'}
            </span>
            <span className="w-24 font-semibold text-slate-700">
              {r.price_per_kg != null ? `${r.currency} ${r.price_per_kg}/kg` : '—'}
            </span>
            <StatusPill v={r.status} />
            <button onClick={() => { if (confirm(`Delete "${r.name}"?`)) del.mutate(r.id); }}
              className="opacity-0 group-hover:opacity-100 p-1 text-slate-300 hover:text-red-500 transition-opacity flex-shrink-0">
              <Trash2 size={13} />
            </button>
          </div>
        ))}
        {rows.length === 0 && <EmptyRow text="No logistics companies yet" />}
      </div>
    </Section>
  );
}

/* ─────────────────────────────── SHARED UI ─────────────────────────────── */
const SECTION_COLORS = {
  blue:   'border-blue-200 bg-blue-600',
  purple: 'border-purple-200 bg-purple-600',
  red:    'border-red-200 bg-red-500',
  green:  'border-green-200 bg-green-600',
};

function Section({ title, count, color, children }) {
  const [open, setOpen] = useState(true);
  return (
    <div className={`card overflow-hidden border-t-4 ${SECTION_COLORS[color]?.split(' ')[0]}`}>
      <button
        onClick={() => setOpen(v => !v)}
        className="w-full flex items-center gap-3 px-5 py-3.5 hover:bg-slate-50 transition-colors">
        <span className={`w-2.5 h-2.5 rounded-full ${SECTION_COLORS[color]?.split(' ')[1]}`} />
        <span className="text-base font-bold text-slate-900">{title}</span>
        <span className="text-sm font-semibold text-slate-400 bg-slate-100 px-2 py-0.5 rounded-full">{count}</span>
        <ChevronDown size={16} className={`ml-auto text-slate-400 transition-transform ${open ? '' : '-rotate-90'}`} />
      </button>
      {open && children}
    </div>
  );
}

function QuickRow({ onAdd, pending, children }) {
  return (
    <div className="flex items-center gap-2 px-4 py-2.5 bg-slate-50 border-b border-slate-200 flex-wrap">
      {children}
      <button onClick={onAdd} disabled={pending}
        className="btn-primary py-1.5 px-3 text-sm flex-shrink-0">
        <Plus size={14} /> {pending ? 'Adding…' : 'Add'}
      </button>
    </div>
  );
}

function CountrySelect({ value, onChange }) {
  return (
    <select value={value} onChange={onChange} className={`${CI} flex-1 min-w-0`}>
      <option value="">Country</option>
      {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
    </select>
  );
}

function EmptyRow({ text }) {
  return <p className="text-center py-5 text-sm text-slate-400 font-medium">{text}</p>;
}

/* ─────────────────────────────── PAGE ──────────────────────────────────── */
export default function DirectoryPage() {
  return (
    <div className="space-y-5">
      <div>
        <h1 className="page-title">Directory</h1>
        <p className="text-base text-slate-500 font-medium mt-1">
          Quick-add suppliers, sourcing agents, competitors and logistics companies.
        </p>
      </div>

      <SuppliersSection />
      <AgentsSection />
      <CompetitorsSection />
      <LogisticsSection />
    </div>
  );
}
