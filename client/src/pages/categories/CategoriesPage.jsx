import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Building2, Edit2, Trash2 } from 'lucide-react';
import { categoriesApi } from '../../lib/api';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Input, { Textarea, Select } from '../../components/ui/Input';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import { useToast } from '../../components/ui/Toast';
import { formatDate } from '../../lib/utils';

const BLANK = { name: '', slug: '', parent_id: '', description: '', color: '#6366f1' };

export default function CategoriesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [deleting, setDeleting] = useState(null);

  const { data = [], isLoading } = useQuery({ queryKey: ['categories'], queryFn: categoriesApi.getAll });

  const upsert = useMutation({
    mutationFn: (row) => categoriesApi.upsert(row),
    onSuccess: () => { qc.invalidateQueries(['categories']); toast({ message: `Category ${editing ? 'updated' : 'created'}`, type: 'success' }); setModal(false); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const del = useMutation({
    mutationFn: categoriesApi.delete,
    onSuccess: () => { qc.invalidateQueries(['categories']); toast({ message: 'Category deleted', type: 'success' }); setDeleting(null); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const openNew = () => { setEditing(null); setForm(BLANK); setModal(true); };
  const openEdit = (row) => { setEditing(row); setForm({ ...BLANK, ...row }); setModal(true); };
  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    upsert.mutate({ ...form, id: editing?.id, slug: form.slug || form.name.toLowerCase().replace(/\s+/g, '-') });
  };

  const cols = [
    { label: 'Name', key: 'name', sortable: true, render: (v, r) => (
      <div className="flex items-center gap-2">
        <span className="w-3 h-3 rounded-full flex-shrink-0" style={{ backgroundColor: r.color || '#6366f1' }} />
        <span className="font-medium text-slate-800">{v}</span>
      </div>
    )},
    { label: 'Slug', key: 'slug', render: v => <code className="text-xs text-slate-500 bg-slate-50 px-1.5 py-0.5 rounded">{v}</code> },
    { label: 'Parent', key: 'parent_id', render: (v) => v ? data.find(d => d.id === v)?.name || '—' : '—' },
    { label: 'Description', key: 'description', render: v => v ? <span className="text-slate-500 text-xs">{v}</span> : '—' },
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
          <h1 className="page-title">Categories</h1>
          <p className="text-sm text-slate-400 mt-0.5">Organize products into hierarchical categories</p>
        </div>
        <button className="btn-primary" onClick={openNew}><Plus size={15} /> Add Category</button>
      </div>

      <div className="card">
        <Table columns={cols} data={data} loading={isLoading} searchable searchPlaceholder="Search categories..." emptyMessage="No categories yet" />
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Category' : 'Add Category'}
        footer={<><button className="btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSubmit} disabled={upsert.isPending}>{upsert.isPending ? 'Saving...' : 'Save'}</button></>}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <Input label="Name" value={form.name} onChange={f('name')} required placeholder="e.g. Electronics" />
            <Input label="Slug" value={form.slug} onChange={f('slug')} placeholder="auto-generated" hint="URL-friendly identifier" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select label="Parent Category" value={form.parent_id} onChange={f('parent_id')}>
              <option value="">None (top-level)</option>
              {data.filter(d => d.id !== editing?.id).map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
            </Select>
            <div className="form-group">
              <label className="label">Color</label>
              <div className="flex items-center gap-2">
                <input type="color" value={form.color || '#6366f1'} onChange={f('color')} className="w-10 h-9 rounded cursor-pointer border border-slate-200" />
                <input type="text" value={form.color || '#6366f1'} onChange={f('color')} className="input flex-1" placeholder="#6366f1" />
              </div>
            </div>
          </div>
          <Textarea label="Description" value={form.description} onChange={f('description')} rows={2} placeholder="Optional description" />
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting?.id)} loading={del.isPending}
        title="Delete Category" message={`Delete "${deleting?.name}"? Products in this category will become uncategorized.`} />
    </div>
  );
}
