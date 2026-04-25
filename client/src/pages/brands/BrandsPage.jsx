import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, Globe } from 'lucide-react';
import { brandsApi } from '../../lib/api';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Input, { Textarea, Select } from '../../components/ui/Input';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/Toast';
import { formatDate, COUNTRIES } from '../../lib/utils';

const BLANK = { name: '', website: '', country: '', description: '' };

export default function BrandsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [deleting, setDeleting] = useState(null);

  const { data = [], isLoading } = useQuery({ queryKey: ['brands'], queryFn: brandsApi.getAll });

  const upsert = useMutation({
    mutationFn: brandsApi.upsert,
    onSuccess: () => { qc.invalidateQueries(['brands']); toast({ message: `Brand ${editing ? 'updated' : 'created'}`, type: 'success' }); setModal(false); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const del = useMutation({
    mutationFn: brandsApi.delete,
    onSuccess: () => { qc.invalidateQueries(['brands']); toast({ message: 'Brand deleted', type: 'success' }); setDeleting(null); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const openNew = () => { setEditing(null); setForm(BLANK); setModal(true); };
  const openEdit = (row) => { setEditing(row); setForm({ ...BLANK, ...row }); setModal(true); };
  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const cols = [
    { label: 'Brand', key: 'name', sortable: true, render: (v) => <span className="font-medium text-slate-800">{v}</span> },
    { label: 'Country', key: 'country', sortable: true, render: v => v || '—' },
    { label: 'Website', key: 'website', render: v => v ? <a href={v} target="_blank" rel="noreferrer" className="flex items-center gap-1 text-primary-600 hover:underline text-xs"><Globe size={12}/>{v.replace(/^https?:\/\//, '')}</a> : '—' },
    { label: 'Description', key: 'description', render: v => v ? <span className="text-slate-500 text-xs line-clamp-1">{v}</span> : '—' },
    { label: 'Created', key: 'created_at', sortable: true, render: v => formatDate(v) },
    { label: '', render: (_, r) => (
      <div className="flex items-center gap-1 justify-end">
        <button className="btn-ghost py-1 px-2" onClick={() => openEdit(r)}><Edit2 size={13} /></button>
        <button className="btn-ghost py-1 px-2 text-red-500 hover:bg-red-50" onClick={() => setDeleting(r)}><Trash2 size={13} /></button>
      </div>
    ), width: 80 },
  ];

  const handleSubmit = (e) => { e.preventDefault(); if (!form.name.trim()) return; upsert.mutate({ ...form, id: editing?.id }); };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Brands</h1>
          <p className="text-sm text-slate-400 mt-0.5">Manage product brands and manufacturers</p>
        </div>
        <button className="btn-primary" onClick={openNew}><Plus size={15} /> Add Brand</button>
      </div>

      <div className="card">
        <Table columns={cols} data={data} loading={isLoading} searchable searchPlaceholder="Search brands..." emptyMessage="No brands yet" />
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Brand' : 'Add Brand'}
        footer={<><button className="btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSubmit} disabled={upsert.isPending}>{upsert.isPending ? 'Saving...' : 'Save'}</button></>}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Brand Name" value={form.name} onChange={f('name')} required placeholder="e.g. Sony" />
            <Select label="Country of Origin" value={form.country} onChange={f('country')}>
              <option value="">Select country</option>
              {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
            </Select>
          </div>
          <Input label="Website" value={form.website} onChange={f('website')} placeholder="https://brand.com" prefix="🌐" />
          <Textarea label="Description" value={form.description} onChange={f('description')} rows={2} />
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting?.id)} loading={del.isPending}
        title="Delete Brand" message={`Delete "${deleting?.name}"?`} />
    </div>
  );
}
