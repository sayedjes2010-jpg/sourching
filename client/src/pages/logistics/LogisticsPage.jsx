import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Edit2, Trash2, Globe, Mail, Phone, Star, MapPin,
  Plane, Ship, Truck, Zap, PackageCheck, Train
} from 'lucide-react';
import { getLogisticsCompanies, upsertLogisticsCompany, deleteLogisticsCompany } from '../../lib/api';
import LogoUpload from '../../components/ui/LogoUpload';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Input, { Textarea, Select } from '../../components/ui/Input';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Badge from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { formatDate, COUNTRIES, CURRENCIES } from '../../lib/utils';

const SERVICE_TYPES = ['air', 'sea', 'road', 'express', 'courier', 'rail'];
const INCOTERMS = ['EXW', 'FOB', 'CIF', 'DDP', 'DAP', 'FCA', 'CPT', 'CFR'];

const SERVICE_ICONS = {
  air: <Plane size={12} />, sea: <Ship size={12} />, road: <Truck size={12} />,
  express: <Zap size={12} />, courier: <PackageCheck size={12} />, rail: <Train size={12} />,
};
const SERVICE_COLORS = {
  air: 'bg-sky-50 text-sky-700 border-sky-200',
  sea: 'bg-blue-50 text-blue-700 border-blue-200',
  road: 'bg-amber-50 text-amber-700 border-amber-200',
  express: 'bg-purple-50 text-purple-700 border-purple-200',
  courier: 'bg-green-50 text-green-700 border-green-200',
  rail: 'bg-orange-50 text-orange-700 border-orange-200',
};

const BLANK = {
  name: '', contact_person: '', email: '', phone: '', whatsapp: '', website: '', facebook: '', logo: '',
  address: '', city: '', state: '', country: '', zip_code: '',
  service_types: [], origin_countries: [], dest_countries: [],
  transit_time_min: '', transit_time_max: '',
  price_per_kg: '', price_per_cbm: '', min_charge: '', currency: 'USD',
  tracking_url: '', certifications: '', incoterms: [],
  rating: '', status: 'active', notes: '',
};

export default function LogisticsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [deleting, setDeleting] = useState(null);
  const [activeTab, setActiveTab] = useState('company');

  const { data = [], isLoading } = useQuery({ queryKey: ['logistics'], queryFn: () => getLogisticsCompanies() });

  const upsert = useMutation({
    mutationFn: upsertLogisticsCompany,
    onSuccess: () => { qc.invalidateQueries(['logistics']); toast({ message: `Logistics company ${editing ? 'updated' : 'created'}`, type: 'success' }); setModal(false); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });
  const del = useMutation({
    mutationFn: deleteLogisticsCompany,
    onSuccess: () => { qc.invalidateQueries(['logistics']); toast({ message: 'Deleted', type: 'success' }); setDeleting(null); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const openNew = () => { setEditing(null); setForm(BLANK); setActiveTab('company'); setModal(true); };
  const openEdit = (row) => {
    setEditing(row);
    setForm({ ...BLANK, ...row, transit_time_min: row.transit_time_min ?? '', transit_time_max: row.transit_time_max ?? '', price_per_kg: row.price_per_kg ?? '', price_per_cbm: row.price_per_cbm ?? '', min_charge: row.min_charge ?? '', rating: row.rating ?? '', service_types: row.service_types || [], incoterms: row.incoterms || [], origin_countries: row.origin_countries || [], dest_countries: row.dest_countries || [] });
    setActiveTab('company');
    setModal(true);
  };
  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const toggleArr = (key, val) => setForm(p => ({
    ...p,
    [key]: p[key].includes(val) ? p[key].filter(x => x !== val) : [...p[key], val],
  }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    upsert.mutate({
      ...form, id: editing?.id,
      transit_time_min: form.transit_time_min ? parseInt(form.transit_time_min) : null,
      transit_time_max: form.transit_time_max ? parseInt(form.transit_time_max) : null,
      price_per_kg: form.price_per_kg ? parseFloat(form.price_per_kg) : null,
      price_per_cbm: form.price_per_cbm ? parseFloat(form.price_per_cbm) : null,
      min_charge: form.min_charge ? parseFloat(form.min_charge) : null,
      rating: form.rating ? parseInt(form.rating) : null,
    });
  };

  const Stars = ({ n }) => (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => <Star key={i} size={11} className={i <= n ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200'} />)}
    </span>
  );

  const cols = [
    { label: 'Company', key: 'name', sortable: true, render: (v, r) => (
      <div className="flex items-center gap-2.5">
        {r.logo
          ? <img src={r.logo} alt="" className="w-8 h-8 rounded-full object-cover flex-shrink-0 border border-slate-200" onError={e => { e.target.style.display='none'; }} />
          : <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-sm flex-shrink-0">{v[0]?.toUpperCase()}</div>
        }
        <div>
          <p className="font-semibold text-slate-800">{v}</p>
          {r.contact_person && <p className="text-xs text-slate-400">{r.contact_person}</p>}
        </div>
      </div>
    )},
    { label: 'Services', key: 'service_types', render: (v) => (
      <div className="flex flex-wrap gap-1">
        {(v || []).map(s => (
          <span key={s} className={`badge border text-[10px] flex items-center gap-0.5 ${SERVICE_COLORS[s] || 'bg-slate-50 text-slate-600 border-slate-200'}`}>
            {SERVICE_ICONS[s]}{s}
          </span>
        ))}
      </div>
    )},
    { label: 'Country', key: 'country', render: (v, r) => (
      <span className="flex items-center gap-1 text-xs text-slate-500"><MapPin size={11}/>{[r.city, v].filter(Boolean).join(', ') || '—'}</span>
    )},
    { label: 'Transit', key: 'transit_time_min', render: (v, r) => (
      v || r.transit_time_max ? <span className="text-xs text-slate-600">{v || '?'}–{r.transit_time_max || '?'} days</span> : '—'
    )},
    { label: 'Base Rates', render: (_, r) => (
      <div className="text-xs space-y-0.5 text-slate-600">
        {r.price_per_kg && <div><span className="text-slate-400">Per kg:</span> <b>{r.currency} {r.price_per_kg}</b></div>}
        {r.price_per_cbm && <div><span className="text-slate-400">Per CBM:</span> <b>{r.currency} {r.price_per_cbm}</b></div>}
        {!r.price_per_kg && !r.price_per_cbm && '—'}
      </div>
    )},
    { label: 'Rating', key: 'rating', render: v => v ? <Stars n={v} /> : '—' },
    { label: 'Status', key: 'status', render: v => <Badge variant={v === 'active' ? 'success' : 'default'}>{v}</Badge> },
    { label: '', render: (_, r) => (
      <div className="flex items-center gap-1 justify-end">
        <button className="btn-ghost py-1 px-2" onClick={() => openEdit(r)}><Edit2 size={13} /></button>
        <button className="btn-ghost py-1 px-2 text-red-500 hover:bg-red-50" onClick={() => setDeleting(r)}><Trash2 size={13} /></button>
      </div>
    ), width: 80 },
  ];

  const TABS = [
    { id: 'company', label: 'Company Info' },
    { id: 'services', label: 'Services & Routes' },
    { id: 'pricing', label: 'Base Pricing' },
    { id: 'terms', label: 'Terms & Notes' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Logistics Companies</h1>
          <p className="text-sm text-slate-400 mt-0.5">Freight forwarders, couriers, and shipping partners</p>
        </div>
        <button className="btn-primary" onClick={openNew}><Plus size={15} /> Add Logistics Company</button>
      </div>

      <div className="card">
        <Table columns={cols} data={data} loading={isLoading} searchable searchPlaceholder="Search companies..." emptyMessage="No logistics companies yet" />
      </div>

      {/* Form Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing ? `Edit: ${editing.name}` : 'Add Logistics Company'} size="xl"
        footer={<><button className="btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSubmit} disabled={upsert.isPending}>{upsert.isPending ? 'Saving...' : 'Save'}</button></>}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tab nav */}
          <div className="flex gap-1 bg-slate-100 p-1 rounded-lg">
            {TABS.map(t => (
              <button key={t.id} type="button" onClick={() => setActiveTab(t.id)}
                className={`flex-1 px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${activeTab === t.id ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Company Info */}
          {activeTab === 'company' && (
            <div className="space-y-3">
              <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <LogoUpload value={form.logo} onChange={v => setForm(p => ({ ...p, logo: v }))} initials={form.name?.[0]?.toUpperCase() || '?'} />
                <p className="text-xs text-slate-400">Click the circle to upload a company logo</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Company Name" value={form.name} onChange={f('name')} required placeholder="DHL Express" />
                <div className="grid grid-cols-2 gap-2">
                  <Select label="Status" value={form.status} onChange={f('status')}>
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </Select>
                  <Select label="Rating" value={form.rating} onChange={f('rating')}>
                    <option value="">No rating</option>
                    {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} ★</option>)}
                  </Select>
                </div>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input label="Contact Person" value={form.contact_person} onChange={f('contact_person')} placeholder="John Smith" />
                <Input label="Email" type="email" value={form.email} onChange={f('email')} placeholder="logistics@dhl.com" />
                <Input label="Phone" value={form.phone} onChange={f('phone')} placeholder="+1 800 XXXXXXX" />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="WhatsApp" value={form.whatsapp} onChange={f('whatsapp')} placeholder="+1 XXX XXXXXXX" />
                <Input label="Website" value={form.website} onChange={f('website')} placeholder="https://dhl.com" />
                <Input label="Facebook Page" value={form.facebook} onChange={f('facebook')} placeholder="https://facebook.com/dhlexpress" />
              </div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide pt-1">Address</p>
              <div className="grid grid-cols-2 gap-3">
                <div className="col-span-2"><Input label="Street Address" value={form.address} onChange={f('address')} placeholder="123 Logistics Park" /></div>
                <Input label="City" value={form.city} onChange={f('city')} />
                <Input label="State / Province" value={form.state} onChange={f('state')} />
                <Select label="Country" value={form.country} onChange={f('country')}>
                  <option value="">Select country</option>
                  {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </Select>
                <Input label="ZIP Code" value={form.zip_code} onChange={f('zip_code')} />
              </div>
            </div>
          )}

          {/* Services & Routes */}
          {activeTab === 'services' && (
            <div className="space-y-4">
              <div className="form-group">
                <label className="label">Service Types</label>
                <div className="flex flex-wrap gap-2">
                  {SERVICE_TYPES.map(s => (
                    <button key={s} type="button" onClick={() => toggleArr('service_types', s)}
                      className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border transition-all ${form.service_types.includes(s) ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
                      {SERVICE_ICONS[s]}{s.charAt(0).toUpperCase() + s.slice(1)}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Min Transit Time (days)" type="number" value={form.transit_time_min} onChange={f('transit_time_min')} placeholder="3" />
                <Input label="Max Transit Time (days)" type="number" value={form.transit_time_max} onChange={f('transit_time_max')} placeholder="7" />
              </div>
              <Input label="Tracking URL Template" value={form.tracking_url} onChange={f('tracking_url')} placeholder="https://track.dhl.com/{tracking_number}" />
              <div className="form-group">
                <label className="label">Incoterms Supported</label>
                <div className="flex flex-wrap gap-2">
                  {INCOTERMS.map(t => (
                    <button key={t} type="button" onClick={() => toggleArr('incoterms', t)}
                      className={`px-2.5 py-1 rounded text-xs font-mono font-medium border transition-all ${form.incoterms.includes(t) ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
                      {t}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Pricing */}
          {activeTab === 'pricing' && (
            <div className="space-y-3">
              <div className="bg-blue-50 rounded-xl p-3 text-xs text-blue-700 border border-blue-100">
                These are base/reference rates. Actual quotes per product are added in the product form.
              </div>
              <Select label="Currency" value={form.currency} onChange={f('currency')}>
                {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
              </Select>
              <div className="grid grid-cols-3 gap-3">
                <Input label="Price Per KG" type="number" step="0.01" value={form.price_per_kg} onChange={f('price_per_kg')} placeholder="2.50" prefix={form.currency} />
                <Input label="Price Per CBM" type="number" step="0.01" value={form.price_per_cbm} onChange={f('price_per_cbm')} placeholder="150.00" prefix={form.currency} />
                <Input label="Minimum Charge" type="number" step="0.01" value={form.min_charge} onChange={f('min_charge')} placeholder="50.00" prefix={form.currency} />
              </div>
            </div>
          )}

          {/* Terms */}
          {activeTab === 'terms' && (
            <div className="space-y-3">
              <Input label="Certifications / Licenses" value={form.certifications} onChange={f('certifications')} placeholder="IATA, FIATA, AEO, ISO 9001..." />
              <Textarea label="Notes" value={form.notes} onChange={f('notes')} rows={4} placeholder="Special handling capabilities, restrictions, notes..." />
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting?.id)} loading={del.isPending}
        title="Delete Logistics Company" message={`Delete "${deleting?.name}"?`} />
    </div>
  );
}
