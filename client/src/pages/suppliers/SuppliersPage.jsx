import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import { Plus, Edit2, Trash2, Mail, Phone, MapPin } from 'lucide-react';
import LogoUpload from '../../components/ui/LogoUpload';
import { getSuppliers, upsertSupplier, deleteSupplier, tagsApi, platformsApi } from '../../lib/api';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Input, { Textarea, Select } from '../../components/ui/Input';
import MultiSelect from '../../components/ui/MultiSelect';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Badge, { StatusBadge } from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { formatDate, COUNTRIES, PAYMENT_TERMS, CURRENCIES, CHINA_PROVINCES } from '../../lib/utils';
import SearchSelect from '../../components/ui/SearchSelect';

const BLANK = {
  company_name: '', contact_person: '', title: '', email: '', phone: '', whatsapp: '',
  website: '', facebook: '', logo: '',
  address: '', city: '', state: '', country: '', zip_code: '',
  payment_terms: '', lead_time_days: '', moq: '', currency: 'USD',
  rating: '', status: 'active', notes: '', sourcing_platform_id: '',
};

export default function SuppliersPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [tagIds, setTagIds] = useState([]);
  const [deleting, setDeleting] = useState(null);
  const [search, setSearch] = useState('');

  const { data = [], isLoading } = useQuery({ queryKey: ['suppliers', search], queryFn: () => getSuppliers({ search }) });
  const { data: tags = [] } = useQuery({ queryKey: ['tags'], queryFn: tagsApi.getAll });
  const { data: platforms = [] } = useQuery({ queryKey: ['platforms'], queryFn: platformsApi.getAll });

  const upsert = useMutation({
    mutationFn: ({ supplier, tids }) => upsertSupplier(supplier, tids),
    onSuccess: () => { qc.invalidateQueries(['suppliers']); toast({ message: `Supplier ${editing ? 'updated' : 'created'}`, type: 'success' }); setModal(false); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const del = useMutation({
    mutationFn: deleteSupplier,
    onSuccess: () => { qc.invalidateQueries(['suppliers']); toast({ message: 'Supplier deleted', type: 'success' }); setDeleting(null); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const openNew = () => { setEditing(null); setForm(BLANK); setTagIds([]); setModal(true); };
  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...BLANK, ...row, lead_time_days: row.lead_time_days ?? '', moq: row.moq ?? '', rating: row.rating ?? '' });
    setTagIds((row.supplier_tags || []).map(t => t.tag?.id).filter(Boolean));
    setModal(true);
  };
  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.company_name.trim()) return;
    const payload = { ...form, id: editing?.id, lead_time_days: form.lead_time_days ? parseInt(form.lead_time_days) : null, moq: form.moq ? parseInt(form.moq) : null, rating: form.rating ? parseInt(form.rating) : null, sourcing_platform_id: form.sourcing_platform_id || null };
    upsert.mutate({ supplier: payload, tids: tagIds });
  };

  const tagOptions = tags.map(t => ({ value: t.id, label: t.name, color: t.color }));
  const platformOptions = platforms.map(p => ({ value: p.id, label: p.name }));

  const cols = [
    // Company + logo
    { label: 'Supplier', key: 'company_name', sortable: true, render: (v, r) => (
      <div className="flex items-center gap-2.5">
        {r.logo
          ? <img src={r.logo} alt="" className="w-9 h-9 rounded-full object-cover flex-shrink-0 border border-slate-200" onError={e => { e.target.style.display='none'; }} />
          : <div className="w-9 h-9 rounded-full bg-primary-100 flex items-center justify-center text-primary-700 font-bold text-sm flex-shrink-0">{v[0]?.toUpperCase()}</div>
        }
        <div>
          <p className="font-semibold text-slate-800 text-sm leading-tight">{v}</p>
          {r.contact_person && (
            <p className="text-[10px] text-slate-400 leading-tight">{r.contact_person}{r.title ? ` · ${r.title}` : ''}</p>
          )}
        </div>
      </div>
    )},

    // Location: city · province · country
    { label: 'Location', key: 'country', sortable: true, render: (v, r) => {
      const parts = [r.city, r.state, v].filter(Boolean);
      return parts.length
        ? <div className="flex items-start gap-1 text-xs text-slate-500"><MapPin size={11} className="mt-0.5 flex-shrink-0"/><span className="leading-snug">{parts.join(' · ')}</span></div>
        : <span className="text-slate-300 text-xs">—</span>;
    }},

    // Contact
    { label: 'Contact', key: 'email', render: (v, r) => (
      <div className="space-y-0.5">
        {r.email
          ? <a href={`mailto:${r.email}`} className="flex items-center gap-1 text-[11px] text-primary-600 hover:underline truncate max-w-[160px]"><Mail size={10}/>{r.email}</a>
          : null
        }
        {r.phone && <span className="flex items-center gap-1 text-[11px] text-slate-500"><Phone size={10}/>{r.phone}</span>}
        {!r.email && !r.phone && <span className="text-slate-300 text-xs">—</span>}
      </div>
    )},

    // MOQ · Lead time
    { label: 'MOQ', key: 'moq', sortable: true, render: (v, r) => (
      <div className="space-y-0.5">
        {v ? (
          <span className="text-xs font-semibold text-slate-700">{v.toLocaleString()} <span className="font-normal text-slate-400">units</span></span>
        ) : null}
        {r.lead_time_days ? (
          <div className="text-[10px] text-slate-400">{r.lead_time_days}d lead time</div>
        ) : null}
        {!v && !r.lead_time_days && <span className="text-slate-300 text-xs">—</span>}
      </div>
    )},

    // Status
    { label: 'Status', key: 'status', sortable: true, render: v => <StatusBadge status={v} /> },

    // Actions
    { label: '', render: (_, r) => (
      <div className="flex items-center gap-0.5 justify-end">
        <button className="btn-ghost py-1 px-1.5" onClick={() => openEdit(r)}><Edit2 size={13} /></button>
        <button className="btn-ghost py-1 px-1.5 text-red-400 hover:bg-red-50" onClick={() => setDeleting(r)}><Trash2 size={13} /></button>
      </div>
    ), width: 70 },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Suppliers</h1>
          <p className="text-sm text-slate-400 mt-0.5">{data.length} suppliers tracked</p>
        </div>
        <button className="btn-primary" onClick={openNew}><Plus size={15} /> Add Supplier</button>
      </div>

      <div className="card p-0 overflow-hidden">
        <Table columns={cols} data={data} loading={isLoading} searchable searchPlaceholder="Search suppliers..." onSearch={setSearch} emptyMessage="No suppliers yet" />
      </div>

      {/* Supplier Form Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing ? `Edit: ${editing.company_name}` : 'Add Supplier'} size="xl"
        footer={<><button className="btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSubmit} disabled={upsert.isPending}>{upsert.isPending ? 'Saving...' : 'Save Supplier'}</button></>}>
        <form onSubmit={handleSubmit} className="space-y-5">
          {/* Company Info */}
          <div>
            <p className="section-title mb-3">Company Information</p>
            <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200 mb-3">
              <LogoUpload value={form.logo} onChange={v => setForm(p => ({ ...p, logo: v }))} initials={form.company_name?.[0]?.toUpperCase() || '?'} />
              <p className="text-xs text-slate-400">Click the circle to upload a company logo</p>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Input label="Company Name" value={form.company_name} onChange={f('company_name')} required placeholder="ABC Trading Co." />
              <Select label="Sourcing Platform" value={form.sourcing_platform_id} onChange={f('sourcing_platform_id')}>
                <option value="">Select platform</option>
                {platformOptions.map(p => <option key={p.value} value={p.value}>{p.label}</option>)}
              </Select>
              <Input label="Website" value={form.website} onChange={f('website')} placeholder="https://supplier.com" />
              <Input label="Facebook Page" value={form.facebook} onChange={f('facebook')} placeholder="https://facebook.com/supplierpage" />
              <div className="grid grid-cols-2 gap-2">
                <Select label="Status" value={form.status} onChange={f('status')}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="blacklisted">Blacklisted</option>
                </Select>
                <Select label="Rating" value={form.rating} onChange={f('rating')}>
                  <option value="">No rating</option>
                  {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} ★</option>)}
                </Select>
              </div>
            </div>
          </div>

          {/* Contact Person */}
          <div>
            <p className="section-title mb-3">Sales Manager / Contact</p>
            <div className="grid grid-cols-3 gap-3">
              <Input label="Contact Person" value={form.contact_person} onChange={f('contact_person')} placeholder="John Smith" />
              <Input label="Job Title" value={form.title} onChange={f('title')} placeholder="Sales Manager" />
              <Input label="Email" type="email" value={form.email} onChange={f('email')} placeholder="contact@supplier.com" />
              <Input label="Phone" value={form.phone} onChange={f('phone')} placeholder="+86 123 4567 8900" />
              <Input label="WhatsApp" value={form.whatsapp} onChange={f('whatsapp')} placeholder="+86 123 4567 8900" />
            </div>
          </div>

          {/* Address */}
          <div>
            <p className="section-title mb-3">Address</p>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2"><Input label="Street Address" value={form.address} onChange={f('address')} placeholder="123 Factory Road, Industrial Zone" /></div>
              <Input label="City" value={form.city} onChange={f('city')} placeholder="Shenzhen" />
              {form.country === 'China'
                ? <SearchSelect label="Province / Region" options={CHINA_PROVINCES} value={form.state} onChange={f('state')} placeholder="Select province…" />
                : <Input label="State / Province" value={form.state} onChange={f('state')} placeholder="Guangdong" />
              }
              <Select label="Country" value={form.country} onChange={f('country')}>
                <option value="">Select country</option>
                {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
              </Select>
              <Input label="ZIP / Postal Code" value={form.zip_code} onChange={f('zip_code')} placeholder="518000" />
            </div>
          </div>

          {/* Terms */}
          <div>
            <p className="section-title mb-3">Trading Terms</p>
            <div className="grid grid-cols-3 gap-3">
              <Select label="Payment Terms" value={form.payment_terms} onChange={f('payment_terms')}>
                <option value="">Select terms</option>
                {PAYMENT_TERMS.map(t => <option key={t} value={t}>{t}</option>)}
              </Select>
              <Input label="Lead Time (days)" type="number" value={form.lead_time_days} onChange={f('lead_time_days')} placeholder="30" />
              <Input label="MOQ" type="number" value={form.moq} onChange={f('moq')} placeholder="100" />
              <Select label="Currency" value={form.currency} onChange={f('currency')}>
                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </Select>
            </div>
          </div>

          {/* Tags + Notes */}
          <div className="grid grid-cols-2 gap-3">
            <div className="relative">
              <MultiSelect label="Tags" options={tagOptions} value={tagIds} onChange={setTagIds} placeholder="Select tags..." />
            </div>
            <Textarea label="Notes" value={form.notes} onChange={f('notes')} rows={3} placeholder="Internal notes about this supplier..." />
          </div>
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting?.id)} loading={del.isPending}
        title="Delete Supplier" message={`Delete "${deleting?.company_name}"? This may affect linked products.`} />
    </div>
  );
}
