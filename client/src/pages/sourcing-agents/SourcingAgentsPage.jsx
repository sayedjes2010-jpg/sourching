import React, { useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Edit2, Trash2, Star, Globe, Mail, Phone, MessageCircle,
  MapPin, BadgeCheck, Percent, Languages, Briefcase, Building2, CreditCard
} from 'lucide-react';
import { getSourcingAgents, upsertSourcingAgent, deleteSourcingAgent, tagsApi } from '../../lib/api';
import LogoUpload from '../../components/ui/LogoUpload';
import Table from '../../components/ui/Table';
import Modal from '../../components/ui/Modal';
import Input, { Textarea, Select } from '../../components/ui/Input';
import MultiSelect from '../../components/ui/MultiSelect';
import ConfirmDialog from '../../components/ui/ConfirmDialog';
import Badge, { StatusBadge } from '../../components/ui/Badge';
import { useToast } from '../../components/ui/Toast';
import { formatDate, COUNTRIES, CURRENCIES, CHINA_PROVINCES } from '../../lib/utils';
import SearchSelect from '../../components/ui/SearchSelect';

const PAYMENT_METHODS = ['Wire Transfer', 'PayPal', 'Alipay', 'WeChat Pay', 'Wise', 'Payoneer', 'Crypto (USDT)', 'Cash', 'Other'];
const LANGUAGES = ['English', 'Chinese (Mandarin)', 'Chinese (Cantonese)', 'Spanish', 'Arabic', 'Hindi', 'Portuguese', 'French', 'German', 'Japanese', 'Korean', 'Vietnamese', 'Thai', 'Malay', 'Turkish', 'Russian', 'Italian'];
const SPECIALTIES = ['Electronics', 'Clothing & Apparel', 'Home & Garden', 'Toys & Games', 'Health & Beauty', 'Sports & Outdoors', 'Automotive', 'Industrial', 'Food & Beverages', 'Furniture', 'Packaging', 'Raw Materials', 'General Merchandise'];
const SOURCING_PLATFORMS = ['Alibaba', '1688.com', 'Global Sources', 'Made-in-China', 'DHgate', 'Taobao', 'Factory Direct'];

const BLANK = {
  name: '', company_name: '', title: '',
  logo: '', facebook: '',
  email: '', phone: '', whatsapp: '', wechat: '', line_id: '', skype: '', linkedin: '',
  website: '', address: '', city: '', state: '', country: '', zip_code: '',
  specialties: [], sourcing_platforms: [], commission_rate: '', commission_type: 'percentage',
  min_order_value: '', currency: 'USD', payment_methods: [], payment_terms: '',
  languages: [], years_experience: '',
  verified: false, rating: '', status: 'active',
  bank_name: '', bank_account: '', bank_swift: '', bank_country: '',
  notes: '', internal_notes: '',
};

export default function SourcingAgentsPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState(BLANK);
  const [tagIds, setTagIds] = useState([]);
  const [deleting, setDeleting] = useState(null);
  const [activeTab, setActiveTab] = useState('personal');
  const [search, setSearch] = useState('');

  const { data = [], isLoading } = useQuery({ queryKey: ['sourcing_agents', search], queryFn: () => getSourcingAgents({ search }) });
  const { data: tags = [] } = useQuery({ queryKey: ['tags'], queryFn: tagsApi.getAll });

  const upsert = useMutation({
    mutationFn: ({ agent, tids }) => upsertSourcingAgent(agent, tids),
    onSuccess: () => { qc.invalidateQueries(['sourcing_agents']); toast({ message: `Sourcing agent ${editing ? 'updated' : 'created'}`, type: 'success' }); setModal(false); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });
  const del = useMutation({
    mutationFn: deleteSourcingAgent,
    onSuccess: () => { qc.invalidateQueries(['sourcing_agents']); toast({ message: 'Agent deleted', type: 'success' }); setDeleting(null); },
    onError: (e) => toast({ message: e.message, type: 'error' }),
  });

  const openNew = () => { setEditing(null); setForm(BLANK); setTagIds([]); setActiveTab('personal'); setModal(true); };
  const openEdit = (row) => {
    setEditing(row);
    setForm({
      ...BLANK, ...row,
      commission_rate: row.commission_rate ?? '', min_order_value: row.min_order_value ?? '',
      years_experience: row.years_experience ?? '', rating: row.rating ?? '',
      specialties: row.specialties || [], sourcing_platforms: row.sourcing_platforms || [],
      payment_methods: row.payment_methods || [], languages: row.languages || [],
    });
    setTagIds((row.sourcing_agent_tags || []).map(t => t.tag?.id).filter(Boolean));
    setActiveTab('personal');
    setModal(true);
  };
  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));
  const fBool = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.checked }));

  const toggleArr = (key, val) => setForm(p => ({
    ...p, [key]: p[key].includes(val) ? p[key].filter(x => x !== val) : [...p[key], val],
  }));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    const payload = {
      ...form, id: editing?.id,
      commission_rate: form.commission_rate ? parseFloat(form.commission_rate) : null,
      min_order_value: form.min_order_value ? parseFloat(form.min_order_value) : null,
      years_experience: form.years_experience ? parseInt(form.years_experience) : null,
      rating: form.rating ? parseInt(form.rating) : null,
    };
    upsert.mutate({ agent: payload, tids: tagIds });
  };

  const tagOptions = tags.map(t => ({ value: t.id, label: t.name, color: t.color }));

  const Stars = ({ n }) => (
    <span className="flex items-center gap-0.5">
      {[1,2,3,4,5].map(i => <Star key={i} size={11} className={i <= n ? 'fill-yellow-400 text-yellow-400' : 'text-slate-200'} />)}
    </span>
  );

  const cols = [
    { label: 'Agent', key: 'name', sortable: true, render: (v, r) => (
      <div className="flex items-center gap-2.5">
        {r.logo
          ? <img src={r.logo} alt="" className="w-9 h-9 rounded-full object-cover flex-shrink-0 border border-slate-200" onError={e => { e.target.style.display='none'; }} />
          : <div className="w-9 h-9 rounded-full bg-gradient-to-br from-primary-400 to-primary-600 flex items-center justify-center text-white font-bold text-sm flex-shrink-0">{v[0]?.toUpperCase()}</div>
        }
        <div>
          <div className="flex items-center gap-1.5">
            <p className="font-semibold text-slate-800">{v}</p>
            {r.verified && <BadgeCheck size={13} className="text-blue-500" />}
          </div>
          {r.company_name && <p className="text-xs text-slate-400 flex items-center gap-1"><Building2 size={10}/>{r.company_name}</p>}
          {r.title && <p className="text-[10px] text-slate-400">{r.title}</p>}
        </div>
      </div>
    )},
    { label: 'Location', render: (_, r) => (
      <span className="flex items-center gap-1 text-xs text-slate-500">
        <MapPin size={11} />{[r.city, r.country].filter(Boolean).join(', ') || '—'}
      </span>
    )},
    { label: 'Contact', render: (_, r) => (
      <div className="space-y-0.5">
        {r.email && <a href={`mailto:${r.email}`} className="flex items-center gap-1 text-xs text-primary-600 hover:underline"><Mail size={10}/>{r.email}</a>}
        {r.whatsapp && <span className="flex items-center gap-1 text-xs text-green-600"><MessageCircle size={10}/>{r.whatsapp}</span>}
        {r.wechat && <span className="flex items-center gap-1 text-xs text-slate-400">WeChat: {r.wechat}</span>}
      </div>
    )},
    { label: 'Specialties', render: (_, r) => (
      <div className="flex flex-wrap gap-1">
        {(r.specialties || []).slice(0, 2).map(s => <span key={s} className="badge bg-slate-100 text-slate-600 border border-slate-200 text-[10px]">{s}</span>)}
        {(r.specialties || []).length > 2 && <span className="badge bg-slate-100 text-slate-500 text-[10px]">+{r.specialties.length - 2}</span>}
      </div>
    )},
    { label: 'Commission', key: 'commission_rate', sortable: true, render: (v, r) => v ? (
      <span className="flex items-center gap-1 text-xs font-medium text-slate-700">
        <Percent size={10}/>{v}%
        {r.commission_type !== 'percentage' && <span className="text-slate-400 font-normal">({r.commission_type})</span>}
      </span>
    ) : '—'},
    { label: 'Rating', key: 'rating', render: v => v ? <Stars n={v} /> : '—' },
    { label: 'Status', key: 'status', render: v => <StatusBadge status={v} /> },
    { label: '', render: (_, r) => (
      <div className="flex items-center gap-1 justify-end">
        <button className="btn-ghost py-1 px-2" onClick={() => openEdit(r)}><Edit2 size={13} /></button>
        <button className="btn-ghost py-1 px-2 text-red-500 hover:bg-red-50" onClick={() => setDeleting(r)}><Trash2 size={13} /></button>
      </div>
    ), width: 80 },
  ];

  const TABS = [
    { id: 'personal', label: 'Profile' },
    { id: 'contact', label: 'Contact' },
    { id: 'address', label: 'Address' },
    { id: 'business', label: 'Business' },
    { id: 'payment', label: 'Payment & Bank' },
    { id: 'tags', label: 'Tags & Notes' },
  ];

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Sourcing Agents</h1>
          <p className="text-sm text-slate-400 mt-0.5">Independent agents who source products on your behalf</p>
        </div>
        <button className="btn-primary" onClick={openNew}><Plus size={15} /> Add Sourcing Agent</button>
      </div>

      <div className="card">
        <Table columns={cols} data={data} loading={isLoading} searchable searchPlaceholder="Search agents..." onSearch={setSearch} emptyMessage="No sourcing agents yet" />
      </div>

      {/* Form Modal */}
      <Modal open={modal} onClose={() => setModal(false)} title={editing ? `Edit: ${editing.name}` : 'Add Sourcing Agent'} size="2xl"
        footer={<><button className="btn-secondary" onClick={() => setModal(false)}>Cancel</button><button className="btn-primary" onClick={handleSubmit} disabled={upsert.isPending}>{upsert.isPending ? 'Saving...' : 'Save Agent'}</button></>}>
        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tab nav */}
          <div className="flex gap-1 bg-slate-100 p-1 rounded-lg overflow-x-auto">
            {TABS.map(t => (
              <button key={t.id} type="button" onClick={() => setActiveTab(t.id)}
                className={`flex-shrink-0 px-3 py-1.5 rounded-md text-xs font-medium whitespace-nowrap transition-colors ${activeTab === t.id ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-700'}`}>
                {t.label}
              </button>
            ))}
          </div>

          {/* Profile */}
          {activeTab === 'personal' && (
            <div className="space-y-3">
              <div className="flex items-center gap-4 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <LogoUpload value={form.logo} onChange={v => setForm(p => ({ ...p, logo: v }))} initials={form.name?.[0]?.toUpperCase() || '?'} />
                <p className="text-xs text-slate-400">Click the circle to upload a profile photo</p>
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Input label="Full Name" value={form.name} onChange={f('name')} required placeholder="Li Wei" />
                <Input label="Company / Agency" value={form.company_name} onChange={f('company_name')} placeholder="Sourcing Pro Co." />
                <Input label="Title / Role" value={form.title} onChange={f('title')} placeholder="Senior Sourcing Consultant" />
              </div>
              <div className="grid grid-cols-3 gap-3">
                <Select label="Status" value={form.status} onChange={f('status')}>
                  <option value="active">Active</option>
                  <option value="inactive">Inactive</option>
                  <option value="blacklisted">Blacklisted</option>
                </Select>
                <Select label="Rating" value={form.rating} onChange={f('rating')}>
                  <option value="">No rating</option>
                  {[1,2,3,4,5].map(n => <option key={n} value={n}>{n} ★</option>)}
                </Select>
                <Input label="Years Experience" type="number" value={form.years_experience} onChange={f('years_experience')} placeholder="5" />
              </div>
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl border border-slate-200">
                <input type="checkbox" id="verified" checked={form.verified} onChange={fBool('verified')} className="w-4 h-4 accent-primary-600 rounded" />
                <label htmlFor="verified" className="flex items-center gap-1.5 text-sm text-slate-700 cursor-pointer">
                  <BadgeCheck size={15} className="text-blue-500" /> Verified Agent
                  <span className="text-xs text-slate-400 font-normal">(you have confirmed their identity and credentials)</span>
                </label>
              </div>
            </div>
          )}

          {/* Contact */}
          {activeTab === 'contact' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-3">
                <Input label="Email" type="email" value={form.email} onChange={f('email')} placeholder="agent@email.com" />
                <Input label="Phone / Mobile" value={form.phone} onChange={f('phone')} placeholder="+86 138 XXXX XXXX" />
                <Input label="WhatsApp" value={form.whatsapp} onChange={f('whatsapp')} placeholder="+86 138 XXXX XXXX" />
                <Input label="WeChat ID" value={form.wechat} onChange={f('wechat')} placeholder="wechat_username" />
                <Input label="LINE ID" value={form.line_id} onChange={f('line_id')} placeholder="line_username" />
                <Input label="Skype" value={form.skype} onChange={f('skype')} placeholder="skype_username" />
                <Input label="LinkedIn" value={form.linkedin} onChange={f('linkedin')} placeholder="linkedin.com/in/..." />
                <Input label="Website" value={form.website} onChange={f('website')} placeholder="https://agentwebsite.com" />
                <Input label="Facebook" value={form.facebook} onChange={f('facebook')} placeholder="https://facebook.com/agentprofile" />
              </div>
              <div className="form-group">
                <label className="label">Languages</label>
                <div className="flex flex-wrap gap-2">
                  {LANGUAGES.map(l => (
                    <button key={l} type="button" onClick={() => toggleArr('languages', l)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-medium border transition-all ${form.languages.includes(l) ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
                      {l}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Address */}
          {activeTab === 'address' && (
            <div className="space-y-3">
              <div className="col-span-2"><Input label="Street Address" value={form.address} onChange={f('address')} /></div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="City" value={form.city} onChange={f('city')} />
                {form.country === 'China'
                  ? <SearchSelect label="Province / Region" options={CHINA_PROVINCES} value={form.state} onChange={f('state')} placeholder="Select province…" />
                  : <Input label="State / Province" value={form.state} onChange={f('state')} />
                }
                <Select label="Country" value={form.country} onChange={f('country')}>
                  <option value="">Select country</option>
                  {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                </Select>
                <Input label="ZIP Code" value={form.zip_code} onChange={f('zip_code')} />
              </div>
            </div>
          )}

          {/* Business */}
          {activeTab === 'business' && (
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <Select label="Commission Type" value={form.commission_type} onChange={f('commission_type')}>
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Amount</option>
                  <option value="negotiable">Negotiable</option>
                </Select>
                <Input label={form.commission_type === 'percentage' ? 'Commission Rate (%)' : 'Commission Amount'} type="number" step="0.01" value={form.commission_rate} onChange={f('commission_rate')} placeholder={form.commission_type === 'percentage' ? '3.5' : '500'} />
                <Select label="Currency" value={form.currency} onChange={f('currency')}>
                  {CURRENCIES.map(c => <option key={c} value={c}>{c}</option>)}
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <Input label="Min Order Value" type="number" step="0.01" value={form.min_order_value} onChange={f('min_order_value')} placeholder="1000.00" prefix={form.currency} />
                <Input label="Payment Terms" value={form.payment_terms} onChange={f('payment_terms')} placeholder="e.g. 50% advance, 50% on delivery" />
              </div>
              <div className="form-group">
                <label className="label">Product Specialties</label>
                <div className="flex flex-wrap gap-2">
                  {SPECIALTIES.map(s => (
                    <button key={s} type="button" onClick={() => toggleArr('specialties', s)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${form.specialties.includes(s) ? 'bg-primary-600 text-white border-primary-600' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="label">Sourcing Platforms They Use</label>
                <div className="flex flex-wrap gap-2">
                  {SOURCING_PLATFORMS.map(s => (
                    <button key={s} type="button" onClick={() => toggleArr('sourcing_platforms', s)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${form.sourcing_platforms.includes(s) ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
                      {s}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* Payment & Bank */}
          {activeTab === 'payment' && (
            <div className="space-y-4">
              <div className="form-group">
                <label className="label">Accepted Payment Methods</label>
                <div className="flex flex-wrap gap-2">
                  {PAYMENT_METHODS.map(m => (
                    <button key={m} type="button" onClick={() => toggleArr('payment_methods', m)}
                      className={`px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-all ${form.payment_methods.includes(m) ? 'bg-green-600 text-white border-green-600' : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'}`}>
                      {m}
                    </button>
                  ))}
                </div>
              </div>
              <div className="bg-amber-50 rounded-xl p-4 border border-amber-200 space-y-3">
                <p className="text-xs font-semibold text-amber-700 flex items-center gap-1.5"><CreditCard size={13}/> Bank Details (Confidential)</p>
                <div className="grid grid-cols-2 gap-3">
                  <Input label="Bank Name" value={form.bank_name} onChange={f('bank_name')} placeholder="ICBC" />
                  <Input label="Account Number / IBAN" value={form.bank_account} onChange={f('bank_account')} placeholder="XXXX XXXX XXXX" />
                  <Input label="SWIFT / BIC Code" value={form.bank_swift} onChange={f('bank_swift')} placeholder="ICBKCNBJ" />
                  <Select label="Bank Country" value={form.bank_country} onChange={f('bank_country')}>
                    <option value="">Select country</option>
                    {COUNTRIES.map(c => <option key={c} value={c}>{c}</option>)}
                  </Select>
                </div>
              </div>
            </div>
          )}

          {/* Tags & Notes */}
          {activeTab === 'tags' && (
            <div className="space-y-3">
              <div className="relative">
                <MultiSelect label="Tags" options={tagOptions} value={tagIds} onChange={setTagIds} placeholder="Assign tags..." />
              </div>
              <Textarea label="Public Notes" value={form.notes} onChange={f('notes')} rows={3} placeholder="General notes about working with this agent..." />
              <Textarea label="Internal Notes (Private)" value={form.internal_notes} onChange={f('internal_notes')} rows={3} placeholder="Confidential internal observations..." />
            </div>
          )}
        </form>
      </Modal>

      <ConfirmDialog open={!!deleting} onClose={() => setDeleting(null)} onConfirm={() => del.mutate(deleting?.id)} loading={del.isPending}
        title="Delete Sourcing Agent" message={`Delete "${deleting?.name}"? This may affect linked price entries.`} />
    </div>
  );
}
