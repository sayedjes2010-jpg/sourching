import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Globe } from 'lucide-react';
import { platformsApi } from '../../lib/api';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Input, { Textarea, Select } from '../../components/ui/Input';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { formatDate, COUNTRIES } from '../../lib/utils';

const BLANK = { name: '', website: '', country: '', type: 'b2b', notes: '' };

export default function PlatformsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [deleting, setDeleting] = useState(null);

  const { data = [], isLoading } = useQuery({ queryKey: ['platforms'], queryFn: platformsApi.getAll });

  const upsert = useMutation({
    mutationFn: platformsApi.upsert,
    onSuccess: () => { qc.invalidateQueries(['platforms']); toast({ message: `Platform ${editing ? 'updated' : 'created'}`, type: 'success' }); setModal(false); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });
  const del = useMutation({
    mutationFn: platformsApi.delete,
    onSuccess: () => { qc.invalidateQueries(['platforms']); toast({ message: 'Platform deleted', type: 'success' }); setDeleting(null); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const openNew = () => { setEditing(null); setForm(BLANK); setModal(true); };
  const openEdit = (row) => { setEditing(row); setForm({ ...BLANK, ...row }); setModal(true); };
  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));
  const handleSubmit = (e) => { e.preventDefault(); if (!form.name.trim()) return; upsert.mutate({ ...form, id: editing?.id }); };

  const typeVariants = { b2b: 'info', b2c: 'primary', wholesale: 'warning', manufacturer: 'success', other: 'default' };

  const cols = [
    { label: 'Platform', key: 'name', sortable: true, render: v => <span className="font-medium text-slate-800">{v}</span> },
    { label: 'Type', key: 'type', render: v => <Badge variant={typeVariants[v] || 'default'}>{v?.toUpperCase()}</Badge> },
    { label: 'Country', key: 'country', render: v => v || '—' },
    { label: 'Website', key: 'website', render: v => v ? <a href={v} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary-600 hover:underline text-xs"><Globe size={12}/>{v.replace(/^https?:\/\//, '')}</a> : '—' },
    { label: 'Notes', key: 'notes', render: v => v ? <span className="text-slate-400 text-xs line-clamp-1">{v}</span> : '—' },
    { label: 'Created', key: 'created_at', sortable: true, render: v => formatDate(v) },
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
          <h1 className="page-title">Sourcing Platforms</h1>
          <p className="text-sm text-slate-400 mt-0.5">Marketplaces and sourcing websites (Alibaba, 1688, etc.)</p>
        </div>
        <button className="btn-primary" onClick={openNew}><Plus size={15} /> Add Platform</button>
      </div>

      <div className="card">
        <Table columns={cols} data={data} loading={isLoading} searchable searchPlaceholder="Search platforms..." emptyMessage="No platforms yet" />
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Platform' : 'Add Sourcing Platform'}
        footer={<><button className="btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSubmit} disabled={upsert.isPending}>{upsert.isPending ? 'Saving...' : 'Save'}</button></>}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Platform Name" value={form.name} onChange={f('name')} required placeholder="e.g. Alibaba" />
            <Select label="Type" value={form.type} onChange={f('type')}>
              <option value="b2b">B2B</option>
              <option value="b2c">B2C</option>
              <option value="wholesale">Wholesale</option>
              <option value="manufacturer">Manufacturer Direct</option>
              <option value="other">Other</option>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Input label="Website URL" value={form.website} onChange={f('website')} placeholder="https://alibaba.com" />
            <Select label="Country" value={form.country} onChange={f('country')}>
              <option value="">Select country</option>
              {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <Textarea label="Notes" value={form.notes} onChange={f('notes')} rows={2} placeholder="Additional info..." />
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting?.id)} loading={del.isPending}
        title="Delete Platform" message={`Delete "${deleting?.name}"?`} />
    </div>
  );
}
