import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Globe, ShoppingCart } from 'lucide-react';
import LogoUpload from '../../components/ui/LogoUpload';
import { competitorsApi } from '../../lib/api';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Input, { Textarea, Select } from '../../components/ui/Input';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/Toast';
import { formatDate, COUNTRIES } from '../../lib/utils';

const BLANK = { name: '', website: '', country: '', marketplace: '', facebook: '', logo: '', notes: '' };
const MARKETPLACES = ['Amazon', 'eBay', 'Walmart', 'Etsy', 'Shopify', 'AliExpress', 'Taobao', 'JD.com', 'Lazada', 'Shopee', 'Flipkart', 'Rakuten', 'Other'];

export default function CompetitorsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [deleting, setDeleting] = useState(null);

  const { data = [], isLoading } = useQuery({ queryKey: ['competitors'], queryFn: competitorsApi.getAll });

  const upsert = useMutation({
    mutationFn: competitorsApi.upsert,
    onSuccess: () => { qc.invalidateQueries(['competitors']); toast({ message: `Competitor ${editing ? 'updated' : 'created'}`, type: 'success' }); setModal(false); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });
  const del = useMutation({
    mutationFn: competitorsApi.delete,
    onSuccess: () => { qc.invalidateQueries(['competitors']); toast({ message: 'Competitor deleted', type: 'success' }); setDeleting(null); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const openNew = () => { setEditing(null); setForm(BLANK); setModal(true); };
  const openEdit = (row) => { setEditing(row); setForm({ ...BLANK, ...row }); setModal(true); };
  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));
  const handleSubmit = (e) => { e.preventDefault(); if (!form.name.trim()) return; upsert.mutate({ ...form, id: editing?.id }); };

  const cols = [
    { label: 'Competitor', key: 'name', sortable: true, render: (v, r) => (
      <div className="flex items-center gap-2.5">
        {r.logo
          ? <img src={r.logo} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0 border border-slate-200" onError={e => { e.target.style.display='none'; }} />
          : <div className="w-8 h-8 rounded-full bg-slate-100 flex items-center justify-center text-slate-500 font-bold text-sm flex-shrink-0">{v[0]?.toUpperCase()}</div>
        }
        <div>
          <p className="font-semibold text-slate-800">{v}</p>
          {r.marketplace && <p className="text-xs text-slate-400 flex items-center gap-1"><ShoppingCart size={10}/>{r.marketplace}</p>}
        </div>
      </div>
    )},
    { label: 'Country', key: 'country', sortable: true, render: v => v || '—' },
    { label: 'Website', key: 'website', render: v => v ? (
      <a href={v.startsWith('http') ? v : `https://${v}`} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary-600 hover:underline text-xs">
        <Globe size={12}/>{v.replace(/^https?:\/\//, '')}
      </a>
    ) : '—' },
    { label: 'Notes', key: 'notes', render: v => v ? <span className="text-slate-400 text-xs line-clamp-1">{v}</span> : '—' },
    { label: 'Added', key: 'created_at', sortable: true, render: v => formatDate(v) },
    { label: '', render: (_, r) => (
      <div className="flex items-center gap-1 justify-end">
        <button className="btn-ghost py-1 px-2" onClick={() => openEdit(r)}><Edit2 size={13} /></button>
        <button className="btn-ghost py-1 px-2 text-red-500 hover:bg-red-50" onClick={() => setDeleting(r)}><Trash2 size={13} /></button>
      </div>
    ), width: 80 },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Competitors</h1>
          <p className="text-sm text-slate-400 mt-0.5">Track competitors and their pricing per product</p>
        </div>
        <button className="btn-primary" onClick={openNew}><Plus size={15} /> Add Competitor</button>
      </div>

      <div className="card">
        <Table columns={cols} data={data} loading={isLoading} searchable searchPlaceholder="Search competitors..." emptyMessage="No competitors yet" />
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Competitor' : 'Add Competitor'}
        footer={<><button className="btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSubmit} disabled={upsert.isPending}>{upsert.isPending ? 'Saving...' : 'Save'}</button></>}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
            <LogoUpload value={form.logo} onChange={v => setForm(p => ({ ...p, logo: v }))} initials={form.name?.[0]?.toUpperCase() || '?'} />
            <p className="text-xs text-slate-400">Click the circle to upload a logo or photo</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Competitor Name" value={form.name} onChange={f('name')} required placeholder="e.g. ACME Corp" />
            <Select label="Primary Marketplace" value={form.marketplace} onChange={f('marketplace')}>
              <option value="">Select marketplace</option>
              {MARKETPLACES.map(m => <option key={m} value={m}>{m}</option>)}
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Website" value={form.website} onChange={f('website')} placeholder="https://competitor.com" />
            <Select label="Country" value={form.country} onChange={f('country')}>
              <option value="">Select country</option>
              {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <Input label="Facebook Page" value={form.facebook} onChange={f('facebook')} placeholder="https://facebook.com/competitorpage" />
          <Textarea label="Notes" value={form.notes} onChange={f('notes')} rows={2} placeholder="Notes about this competitor..." />
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting?.id)} loading={del.isPending}
        title="Delete Competitor" message={`Delete "${deleting?.name}"?`} />
    </div>
  );
}
