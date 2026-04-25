import React, { useState, useRef } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, Trash2, Edit2, Search, Layers, X, Save,
  ToggleLeft, ToggleRight, Tag, ChevronDown, ChevronRight
} from 'lucide-react';
import { getAttributeDefinitions, upsertAttributeDefinition, deleteAttributeDefinition } from '../../lib/api';
import Input, { Select } from '../../components/ui/Input';
import SearchSelect from '../../components/ui/SearchSelect';
import { useToast } from '../../components/ui/Toast';
import Spinner from '../../components/ui/Spinner';

const INDUSTRIES = [
  'All','Electronics','Storage','Computers','Mobile','Lighting','Fashion','Apparel',
  'Footwear','Watches','Jewelry','Food','Beverages','FMCG','Supplements',
  'Beauty','Skincare','Power Tools','Industrial','Appliances','Kitchen',
  'Furniture','Home','Decor','Sports','Outdoors','Automotive','Wearables',
];

const TYPE_COLORS = {
  text:        'bg-slate-100 text-slate-700',
  number:      'bg-blue-50 text-blue-700',
  select:      'bg-purple-50 text-purple-700',
  multi_select:'bg-indigo-50 text-indigo-700',
  boolean:     'bg-green-50 text-green-700',
  range:       'bg-orange-50 text-orange-700',
};

const TYPE_LABELS = {
  text: 'Text', number: 'Number', select: 'Select',
  multi_select: 'Multi-Select', boolean: 'Yes/No', range: 'Range',
};

const BLANK = {
  name: '', slug: '', attr_type: 'text', unit: '',
  options: [], min_value: '', max_value: '',
  industry_tags: [], is_variant_forming: false, sort_order: 0,
};

const industryOpts = INDUSTRIES.filter(i => i !== 'All').map(i => ({ value: i, label: i }));
const typeOpts = Object.entries(TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }));

/* ─── Inline row with expandable options editor ─── */
function AttrRow({ attr, onEdit, onDelete, upsert }) {
  const [expanded, setExpanded] = useState(false);
  const [optInput, setOptInput] = useState('');
  const inputRef = useRef(null);
  const canHaveOptions = attr.attr_type === 'select' || attr.attr_type === 'multi_select';

  const saveOptions = (newOptions) => {
    upsert.mutate({ ...attr, options: newOptions });
  };

  const addOption = () => {
    const v = optInput.trim();
    if (!v) return;
    const current = attr.options || [];
    if (current.includes(v)) return;
    saveOptions([...current, v]);
    setOptInput('');
  };

  const removeOption = (o) => {
    saveOptions((attr.options || []).filter(x => x !== o));
  };

  return (
    <div className="hover:bg-slate-50 transition-colors">
      <div className="flex items-center gap-4 px-5 py-3 group">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-base font-bold text-slate-900">{attr.name}</span>
            {attr.unit && <span className="text-sm text-slate-400 font-medium">({attr.unit})</span>}
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${TYPE_COLORS[attr.attr_type]}`}>
              {TYPE_LABELS[attr.attr_type]}
            </span>
            {attr.is_variant_forming && (
              <span className="px-2 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                ⚡ Variant
              </span>
            )}
            {(attr.industry_tags || []).length > 0 && (
              <span className="text-xs text-slate-400 font-medium">
                {attr.industry_tags.slice(0, 3).map(t => `#${t}`).join(' ')}
                {attr.industry_tags.length > 3 && ` +${attr.industry_tags.length - 3}`}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1">
          {/* Options toggle for select types */}
          {canHaveOptions && (
            <button onClick={() => { setExpanded(v => !v); setTimeout(() => inputRef.current?.focus(), 50); }}
              className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold transition-colors ${
                expanded ? 'bg-primary-100 text-primary-700' : 'text-slate-400 hover:text-primary-600 hover:bg-primary-50'
              }`}>
              {expanded ? <ChevronDown size={13} /> : <ChevronRight size={13} />}
              {(attr.options?.length || 0)} options
            </button>
          )}
          <div className="opacity-0 group-hover:opacity-100 transition-opacity flex items-center gap-1">
            <button onClick={onEdit} className="p-1.5 text-slate-400 hover:text-primary-600 hover:bg-primary-50 rounded-lg transition-colors">
              <Edit2 size={14} />
            </button>
            <button onClick={onDelete} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>

      {/* Inline options editor */}
      {canHaveOptions && expanded && (
        <div className="px-5 pb-3 -mt-1">
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 space-y-2">
            <div className="flex flex-wrap gap-1.5">
              {(attr.options || []).map(o => (
                <span key={o} className="inline-flex items-center gap-1 px-2.5 py-0.5 bg-white border border-slate-300 rounded-full text-sm font-semibold text-slate-700">
                  {o}
                  <button type="button" onClick={() => removeOption(o)} className="text-slate-400 hover:text-red-500 leading-none">
                    <X size={11} />
                  </button>
                </span>
              ))}
              {(attr.options || []).length === 0 && (
                <span className="text-xs text-slate-400 font-medium">No options yet — add below</span>
              )}
            </div>
            <div className="flex gap-2">
              <input ref={inputRef} value={optInput} onChange={e => setOptInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addOption())}
                placeholder="Type option, press Enter to add…"
                className="input text-sm py-1.5 flex-1" />
              <button type="button" onClick={addOption} disabled={!optInput.trim() || upsert.isPending}
                className="btn-primary py-1.5 px-3 text-sm flex-shrink-0">
                <Plus size={13} /> Add
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default function AttributesPage() {
  const qc = useQueryClient();
  const toast = useToast();
  const [industry, setIndustry] = useState('All');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(null); // null | { mode:'add'|'edit', data }
  const [form, setForm] = useState(BLANK);
  const [optionInput, setOptionInput] = useState('');

  const { data: attrs = [], isLoading, isError, error } = useQuery({
    queryKey: ['attribute_definitions'],
    queryFn: () => getAttributeDefinitions(),
    retry: 1,
  });

  const upsert = useMutation({
    mutationFn: upsertAttributeDefinition,
    onSuccess: () => {
      qc.invalidateQueries(['attribute_definitions']);
      toast({ message: modal?.mode === 'edit' ? 'Attribute updated' : 'Attribute created', type: 'success' });
      setModal(null);
    },
    onError: e => toast({ message: e.message, type: 'error' }),
  });

  const remove = useMutation({
    mutationFn: deleteAttributeDefinition,
    onSuccess: () => { qc.invalidateQueries(['attribute_definitions']); toast({ message: 'Deleted', type: 'success' }); },
    onError: e => toast({ message: e.message, type: 'error' }),
  });

  const openAdd = () => { setForm(BLANK); setOptionInput(''); setModal({ mode: 'add' }); };
  const openEdit = (a) => {
    setForm({ ...a, options: a.options || [], industry_tags: a.industry_tags || [], min_value: a.min_value ?? '', max_value: a.max_value ?? '' });
    setOptionInput('');
    setModal({ mode: 'edit', data: a });
  };

  const f = k => e => setForm(p => ({ ...p, [k]: e.target?.value ?? e }));

  const addOption = () => {
    const v = optionInput.trim();
    if (!v || form.options.includes(v)) return;
    setForm(p => ({ ...p, options: [...p.options, v] }));
    setOptionInput('');
  };

  const removeOption = o => setForm(p => ({ ...p, options: p.options.filter(x => x !== o) }));
  const toggleIndustry = tag => setForm(p => ({
    ...p,
    industry_tags: p.industry_tags.includes(tag)
      ? p.industry_tags.filter(t => t !== tag)
      : [...p.industry_tags, tag],
  }));

  const handleSave = () => {
    if (!form.name.trim()) return toast({ message: 'Name is required', type: 'warning' });
    const payload = {
      ...form,
      ...(modal?.mode === 'edit' ? { id: modal.data.id } : {}),
      slug: form.slug || form.name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''),
      min_value: form.min_value !== '' ? parseFloat(form.min_value) : null,
      max_value: form.max_value !== '' ? parseFloat(form.max_value) : null,
      options: ['select', 'multi_select'].includes(form.attr_type) ? form.options : [],
    };
    upsert.mutate(payload);
  };

  const filtered = attrs.filter(a => {
    const matchIndustry = industry === 'All' || (a.industry_tags || []).includes(industry);
    const matchSearch = !search || a.name.toLowerCase().includes(search.toLowerCase());
    return matchIndustry && matchSearch;
  });

  // Group by first industry tag
  const grouped = filtered.reduce((acc, a) => {
    const group = (a.industry_tags || ['General'])[0] || 'General';
    if (!acc[group]) acc[group] = [];
    acc[group].push(a);
    return acc;
  }, {});

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="page-title">Product Attributes</h1>
          <p className="text-base text-slate-500 font-medium mt-1">
            {attrs.length} global attribute definitions across all industries
          </p>
        </div>
        <button className="btn-primary" onClick={openAdd}><Plus size={16} /> New Attribute</button>
      </div>

      {/* Filters */}
      <div className="card p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search} onChange={e => setSearch(e.target.value)}
              placeholder="Search attributes..."
              className="input pl-10"
            />
          </div>
          <span className="text-sm font-semibold text-slate-500">{filtered.length} shown</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {INDUSTRIES.map(ind => (
            <button key={ind} onClick={() => setIndustry(ind)}
              className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                industry === ind
                  ? 'bg-primary-600 text-white'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}>
              {ind}
            </button>
          ))}
        </div>
      </div>

      {/* Attribute groups */}
      {isLoading ? (
        <div className="flex justify-center py-20"><Spinner size="lg" /></div>
      ) : isError ? (
        <div className="card p-8 text-center">
          <p className="text-base font-bold text-red-600 mb-1">Failed to load attributes</p>
          <p className="text-sm text-slate-500 font-medium">{error?.message || 'Unknown error — check your connection and try refreshing.'}</p>
        </div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="card p-16 text-center text-slate-400">
          <Layers size={40} className="mx-auto mb-3 text-slate-300" />
          <p className="text-lg font-bold">No attributes found</p>
        </div>
      ) : (
        Object.entries(grouped).sort(([a],[b]) => a.localeCompare(b)).map(([group, items]) => (
          <div key={group} className="card overflow-hidden">
            <div className="px-5 py-3 bg-slate-50 border-b border-slate-200 flex items-center gap-2">
              <Tag size={15} className="text-primary-600" />
              <span className="text-base font-bold text-slate-800">{group}</span>
              <span className="ml-auto text-sm text-slate-400 font-medium">{items.length} attributes</span>
            </div>
            <div className="divide-y divide-slate-100">
              {items.map(attr => (
                <AttrRow key={attr.id} attr={attr} onEdit={() => openEdit(attr)} onDelete={() => { if (confirm(`Delete "${attr.name}"?`)) remove.mutate(attr.id); }} upsert={upsert} />
              ))}
            </div>
          </div>
        ))
      )}

      {/* ── Modal ──────────────────────────────────────────────────────────── */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-start justify-center p-4 pt-16 bg-black/40 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl animate-fade-in">
            <div className="flex items-center justify-between p-5 border-b border-slate-200">
              <h2 className="text-xl font-bold text-slate-900">
                {modal.mode === 'edit' ? 'Edit Attribute' : 'New Attribute'}
              </h2>
              <button onClick={() => setModal(null)} className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-100">
                <X size={20} />
              </button>
            </div>

            <div className="p-5 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="grid grid-cols-2 gap-4">
                <Input label="Attribute Name" value={form.name} onChange={f('name')} required placeholder="e.g. Storage Capacity" />
                <SearchSelect label="Type" options={typeOpts} value={form.attr_type} onChange={f('attr_type')} clearable={false} />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <Input label="Unit (optional)" value={form.unit} onChange={f('unit')} placeholder="e.g. W, GB, mm, kg" />
                <div className="form-group">
                  <label className="label">Variant-Forming</label>
                  <button type="button" onClick={() => setForm(p => ({ ...p, is_variant_forming: !p.is_variant_forming }))}
                    className={`flex items-center gap-2.5 px-4 py-2.5 rounded-xl border-2 font-semibold text-sm transition-all ${
                      form.is_variant_forming
                        ? 'bg-amber-50 border-amber-400 text-amber-700'
                        : 'bg-slate-50 border-slate-300 text-slate-600'
                    }`}>
                    {form.is_variant_forming ? <ToggleRight size={20} className="text-amber-500" /> : <ToggleLeft size={20} />}
                    {form.is_variant_forming ? '⚡ Creates Variants' : 'Descriptive Only'}
                  </button>
                  <p className="text-xs text-slate-400 mt-1">Variant attributes create separate price entries (like 38W vs 48W)</p>
                </div>
              </div>

              {(form.attr_type === 'number' || form.attr_type === 'range') && (
                <div className="grid grid-cols-2 gap-4">
                  <Input label="Min Value" type="number" value={form.min_value} onChange={f('min_value')} placeholder="0" />
                  <Input label="Max Value" type="number" value={form.max_value} onChange={f('max_value')} placeholder="9999" />
                </div>
              )}

              {(form.attr_type === 'select' || form.attr_type === 'multi_select') && (
                <div className="form-group">
                  <label className="label">Options</label>
                  <div className="flex gap-2">
                    <input
                      value={optionInput} onChange={e => setOptionInput(e.target.value)}
                      onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addOption())}
                      placeholder="Type option and press Enter..."
                      className="input flex-1"
                    />
                    <button type="button" onClick={addOption} className="btn-secondary flex-shrink-0">
                      <Plus size={15} /> Add
                    </button>
                  </div>
                  {form.options.length > 0 && (
                    <div className="flex flex-wrap gap-2 mt-3 p-3 bg-slate-50 rounded-xl border-2 border-slate-200">
                      {form.options.map(o => (
                        <span key={o} className="flex items-center gap-1.5 px-3 py-1 bg-white border-2 border-slate-300 rounded-full text-sm font-semibold text-slate-700">
                          {o}
                          <button type="button" onClick={() => removeOption(o)} className="text-slate-400 hover:text-red-500">
                            <X size={12} />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="form-group">
                <label className="label">Industry Tags</label>
                <div className="flex flex-wrap gap-1.5">
                  {INDUSTRIES.filter(i => i !== 'All').map(ind => (
                    <button key={ind} type="button" onClick={() => toggleIndustry(ind)}
                      className={`px-3 py-1 rounded-full text-sm font-semibold transition-colors ${
                        form.industry_tags.includes(ind)
                          ? 'bg-primary-600 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}>
                      {ind}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-5 border-t border-slate-200">
              <button onClick={() => setModal(null)} className="btn-secondary">Cancel</button>
              <button onClick={handleSave} disabled={upsert.isPending} className="btn-primary">
                <Save size={15} />{upsert.isPending ? 'Saving...' : 'Save Attribute'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
