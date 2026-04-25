import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Plus, Edit2, Trash2, TrendingUp } from 'lucide-react';
import { keywordsApi } from '../../lib/api';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Input, { Textarea, Select } from '../../components/ui/Input';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { formatDate } from '../../lib/utils';

const BLANK = { keyword: '', search_volume: '', competition_level: '', notes: '' };

export default function KeywordsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [deleting, setDeleting] = useState(null);

  const { data = [], isLoading } = useQuery({ queryKey: ['keywords'], queryFn: keywordsApi.getAll });

  const upsert = useMutation({
    mutationFn: keywordsApi.upsert,
    onSuccess: () => { qc.invalidateQueries(['keywords']); toast({ message: `Keyword ${editing ? 'updated' : 'created'}`, type: 'success' }); setModal(false); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });
  const del = useMutation({
    mutationFn: keywordsApi.delete,
    onSuccess: () => { qc.invalidateQueries(['keywords']); toast({ message: 'Keyword deleted', type: 'success' }); setDeleting(null); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const openNew = () => { setEditing(null); setForm(BLANK); setModal(true); };
  const openEdit = (row) => { setEditing(row); setForm({ ...BLANK, ...row, search_volume: row.search_volume ?? '' }); setModal(true); };
  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));
  const handleSubmit = (e) => { e.preventDefault(); if (!form.keyword.trim()) return; upsert.mutate({ ...form, id: editing?.id, search_volume: form.search_volume ? parseInt(form.search_volume) : null }); };

  const competitionBadge = { low: 'success', medium: 'warning', high: 'danger' };

  const cols = [
    { label: 'Keyword', key: 'keyword', sortable: true, render: v => <span className="font-medium text-slate-800 font-mono text-sm">{v}</span> },
    { label: 'Search Volume', key: 'search_volume', sortable: true, render: v => v ? (
      <span className="flex items-center gap-1 text-slate-600"><TrendingUp size={12} />{v.toLocaleString()}</span>
    ) : '—' },
    { label: 'Competition', key: 'competition_level', render: v => v ? <Badge variant={competitionBadge[v] || 'default'}>{v}</Badge> : '—' },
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
          <h1 className="page-title">Keywords</h1>
          <p className="text-sm text-slate-400 mt-0.5">Track search keywords for SEO and product discovery</p>
        </div>
        <button className="btn-primary" onClick={openNew}><Plus size={15} /> Add Keyword</button>
      </div>

      <div className="card">
        <Table columns={cols} data={data} loading={isLoading} searchable searchPlaceholder="Search keywords..." emptyMessage="No keywords yet" />
      </div>

      <Modal open={modal} onClose={() => setModal(false)} title={editing ? 'Edit Keyword' : 'Add Keyword'}
        footer={<><button className="btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSubmit} disabled={upsert.isPending}>{upsert.isPending ? 'Saving...' : 'Save'}</button></>}>
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input label="Keyword" value={form.keyword} onChange={f('keyword')} required placeholder="e.g. wireless earbuds" />
          <div className="grid grid-cols-2 gap-3">
            <Input label="Search Volume" type="number" value={form.search_volume} onChange={f('search_volume')} placeholder="e.g. 50000" hint="Monthly searches" />
            <Select label="Competition Level" value={form.competition_level} onChange={f('competition_level')}>
              <option value="">Unknown</option>
              <option value="low">Low</option>
              <option value="medium">Medium</option>
              <option value="high">High</option>
            </Select>
          </div>
          <Textarea label="Notes" value={form.notes} onChange={f('notes')} rows={2} placeholder="Additional notes..." />
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting?.id)} loading={del.isPending}
        title="Delete Keyword" message={`Delete keyword "${deleting?.keyword}"?`} />
    </div>
  );
}
