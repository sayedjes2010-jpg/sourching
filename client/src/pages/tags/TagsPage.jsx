import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2 } from 'lucide-react';
import { tagsApi } from '../../lib/api';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Input, { Select } from '../../components/ui/Input';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { formatDate } from '../../lib/utils';

const BLANK = { name: '', color: '#6366f1', type: 'general' };
const PRESET_COLORS = ['#6366f1','#8b5cf6','#ec4899','#ef4444','#f97316','#f59e0b','#22c55e','#10b981','#06b6d4','#3b82f6','#64748b','#1e293b'];

export default function TagsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [deleting, setDeleting] = useState(null);

  const { data = [], isLoading } = useQuery({ queryKey: ['tags'], queryFn: tagsApi.getAll });

  const upsert = useMutation({
    mutationFn: tagsApi.upsert,
    onSuccess: () => { qc.invalidateQueries(['tags']); toast({ message: `Tag ${editing ? 'updated' : 'created'}`, type: 'success' }); setModal(false); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });
  const del = useMutation({
    mutationFn: tagsApi.delete,
    onSuccess: () => { qc.invalidateQueries(['tags']); toast({ message: 'Tag deleted', type: 'success' }); setDeleting(null); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const openNew = () => { setEditing(null); setForm(BLANK); setModal(true); };
  const openEdit = (row) => { setEditing(row); setForm({ ...BLANK, ...row }); setModal(true); };
  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));
  const handleSubmit = (e) => { e.preventDefault(); if (!form.name.trim()) return; upsert.mutate({ ...form, id: editing?.id }); };

  const cols = [
    { label: 'Tag', key: 'name', sortable: true, render: (v, r) => (
      <span className="badge border" style={{ backgroundColor: r.color + '20', color: r.color, borderColor: r.color + '50' }}>
        <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: r.color }} />
        {v}
      </span>
    )},
    { label: 'Type', key: 'type', render: v => <Badge variant="default">{v}</Badge> },
    { label: 'Color', key: 'color', render: v => <span className="font-mono text-xs text-slate-500">{v}</span> },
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
          <h1 className="page-title">Tags</h1>
          <p className="text-sm text-slate-400 mt-0.5">Label products and suppliers for quick filtering</p>
        </div>
        <button className="btn-primary" onClick={openNew}><Plus size={15} /> Add Tag</button>
      </div>

      <div className="card">
        <Table columns={cols} data={data} loading={isLoading} searchable searchPlaceholder="Search tags..." emptyMessage="No tags yet" />
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Tag' : 'Add Tag'}
        footer={<><button className="btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSubmit} disabled={upsert.isPending}>{upsert.isPending ? 'Saving...' : 'Save'}</button></>}>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Tag Name" value={form.name} onChange={f('name')} required placeholder="e.g. High Margin" />
            <Select label="Type" value={form.type} onChange={f('type')}>
              <option value="general">General</option>
              <option value="product">Product</option>
              <option value="supplier">Supplier</option>
            </Select>
          </div>
          <div className="form-group">
            <label className="label">Color</label>
            <div className="flex flex-wrap gap-2 mb-2">
              {PRESET_COLORS.map(c => (
                <button key={c} type="button" onClick={() => setForm(p => ({ ...p, color: c }))}
                  className={`w-6 h-6 rounded-full border-2 transition-transform hover:scale-110 ${form.color === c ? 'border-slate-800 scale-110' : 'border-transparent'}`}
                  style={{ backgroundColor: c }} />
              ))}
            </div>
            <div className="flex items-center gap-2">
              <input type="color" value={form.color} onChange={f('color')} className="w-10 h-9 rounded cursor-pointer border border-slate-200" />
              <input type="text" value={form.color} onChange={f('color')} className="input" placeholder="#6366f1" />
            </div>
          </div>
          {form.name && (
            <div className="form-group">
              <label className="label">Preview</label>
              <span className="badge border w-fit" style={{ backgroundColor: form.color + '20', color: form.color, borderColor: form.color + '50' }}>
                <span className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: form.color }} />
                {form.name}
              </span>
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting?.id)} loading={del.isPending}
        title="Delete Tag" message={`Delete tag "${deleting?.name}"?`} />
    </div>
  );
}
