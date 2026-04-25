import React, { useState, useRef, useEffect, useMemo } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  Plus, X, Search, ChevronDown, Save, ToggleLeft, ToggleRight, Zap
} from 'lucide-react';
import { getAttributeDefinitions, upsertAttributeDefinition } from '../../lib/api';
import { useToast } from '../ui/Toast';

const TYPE_BADGE = {
  text:         'bg-slate-100 text-slate-600',
  number:       'bg-blue-50 text-blue-600',
  select:       'bg-purple-50 text-purple-600',
  multi_select: 'bg-indigo-50 text-indigo-600',
  boolean:      'bg-green-50 text-green-600',
  range:        'bg-orange-50 text-orange-600',
};
const TYPE_LABELS = {
  text: 'Text', number: 'Number', select: 'Select',
  multi_select: 'Multi', boolean: 'Yes/No', range: 'Range',
};

/** Compute all combo configs from variant defs + current values */
function generateConfigs(variantDefs, values) {
  const arrays = variantDefs
    .map(def => (values.find(v => v.attribute_id === def.id)?.array_values || []))
    .filter(arr => arr.length > 0);
  if (arrays.length === 0) return [];
  const combos = arrays.reduce(
    (acc, arr) => acc.flatMap(combo => arr.map(v => [...combo, v])),
    [[]]
  );
  return combos.map(combo => ({ label: combo.join(' / '), value: combo[0], unit: '' }));
}

/* ─── Variant value editor: chip row for one variant attr ─── */
function VariantRow({ def, values, onAdd, onRemove, onRemoveAttr }) {
  const [input, setInput] = useState('');

  const handleAdd = (v) => {
    const val = (v ?? input).toString().trim();
    if (!val || values.includes(val)) return;
    onAdd(val);
    setInput('');
  };

  return (
    <div className="flex items-center gap-2 px-3 py-2 group">
      <span className="text-sm font-bold text-slate-800 w-24 flex-shrink-0 truncate" title={def.name}>
        {def.name}
        {def.unit && <span className="text-xs text-slate-400 font-normal ml-1">{def.unit}</span>}
      </span>

      <div className="flex-1 flex items-center flex-wrap gap-1">
        {values.map(v => (
          <span key={v}
            className="inline-flex items-center gap-0.5 px-2.5 py-0.5 bg-amber-100 border border-amber-400 text-amber-800 rounded-full text-sm font-bold">
            {v}
            <button type="button" onClick={() => onRemove(v)}
              className="hover:text-red-600 ml-0.5 leading-none"><X size={10} /></button>
          </span>
        ))}

        {def.attr_type === 'select' ? (
          <select value="" onChange={e => e.target.value && handleAdd(e.target.value)}
            className="h-6 text-xs border border-dashed border-amber-400 rounded-full px-2 bg-amber-50 text-amber-700 font-semibold cursor-pointer outline-none">
            <option value="">+ value</option>
            {(def.options || []).filter(o => !values.includes(o)).map(o =>
              <option key={o} value={o}>{o}</option>
            )}
          </select>
        ) : (
          <input
            value={input}
            onChange={e => setInput(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), handleAdd())}
            placeholder={`+ add${def.unit ? ` ${def.unit}` : ''}`}
            className="h-6 text-xs border border-dashed border-amber-400 rounded-full px-2.5 bg-amber-50 text-amber-700 font-semibold placeholder:text-amber-400 outline-none w-24 focus:w-32 transition-all"
          />
        )}
      </div>

      <button type="button" onClick={onRemoveAttr}
        className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 flex-shrink-0 transition-opacity">
        <X size={14} />
      </button>
    </div>
  );
}

/* ─── Descriptive value input ─── */
function DescRow({ def, value, onChange, onRemoveAttr }) {
  if (def.attr_type === 'boolean') {
    return (
      <div className="flex items-center gap-2 px-3 py-2 group">
        <span className="text-sm font-bold text-slate-700 w-28 flex-shrink-0 truncate" title={def.name}>{def.name}</span>
        <button type="button" onClick={() => onChange(!value)}
          className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-sm font-semibold transition-all ${
            value ? 'bg-green-50 border-green-400 text-green-700' : 'bg-slate-50 border-slate-300 text-slate-500'
          }`}>
          {value ? <ToggleRight size={15} className="text-green-500" /> : <ToggleLeft size={15} />}
          {value ? 'Yes' : 'No'}
        </button>
        <button type="button" onClick={onRemoveAttr}
          className="ml-auto opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400"><X size={14} /></button>
      </div>
    );
  }

  if (def.attr_type === 'select') {
    return (
      <div className="flex items-center gap-2 px-3 py-2 group">
        <span className="text-sm font-bold text-slate-700 w-28 flex-shrink-0 truncate" title={def.name}>{def.name}</span>
        <select value={value || ''} onChange={e => onChange(e.target.value)} className="input text-sm py-1 flex-1">
          <option value="">—</option>
          {(def.options || []).map(o => <option key={o} value={o}>{o}</option>)}
        </select>
        <button type="button" onClick={onRemoveAttr}
          className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400"><X size={14} /></button>
      </div>
    );
  }

  if (def.attr_type === 'multi_select') {
    const selected = Array.isArray(value) ? value : [];
    return (
      <div className="flex items-start gap-2 px-3 py-2 group">
        <span className="text-sm font-bold text-slate-700 w-28 flex-shrink-0 truncate mt-0.5" title={def.name}>{def.name}</span>
        <div className="flex-1 flex flex-wrap gap-1">
          {(def.options || []).map(o => {
            const sel = selected.includes(o);
            return (
              <button key={o} type="button"
                onClick={() => onChange(sel ? selected.filter(s => s !== o) : [...selected, o])}
                className={`px-2 py-0.5 rounded-full text-xs font-semibold border transition-all ${
                  sel ? 'bg-primary-600 border-primary-600 text-white' : 'bg-white border-slate-300 text-slate-600 hover:border-primary-300'
                }`}>{o}</button>
            );
          })}
        </div>
        <button type="button" onClick={onRemoveAttr}
          className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400 mt-0.5"><X size={14} /></button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2 px-3 py-2 group">
      <span className="text-sm font-bold text-slate-700 w-28 flex-shrink-0 truncate" title={def.name}>{def.name}</span>
      <div className="flex-1 flex items-center gap-1.5">
        <input
          type={def.attr_type === 'number' ? 'number' : 'text'}
          value={value ?? ''}
          onChange={e => onChange(e.target.value)}
          placeholder={def.unit ? `0` : '—'}
          className="input text-sm py-1 flex-1"
          min={def.min_value} max={def.max_value}
        />
        {def.unit && <span className="text-sm font-bold text-slate-400 flex-shrink-0">{def.unit}</span>}
      </div>
      <button type="button" onClick={onRemoveAttr}
        className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-red-400"><X size={14} /></button>
    </div>
  );
}

/* ─── Quick-create a new attribute ─── */
function QuickCreate({ onCreated, onCancel }) {
  const qc = useQueryClient();
  const toast = useToast();
  const [form, setForm] = useState({ name: '', attr_type: 'text', unit: '', is_variant_forming: false, options: [], industry_tags: [] });
  const [optInput, setOptInput] = useState('');

  const save = useMutation({
    mutationFn: upsertAttributeDefinition,
    onSuccess: (data) => { qc.invalidateQueries(['attribute_definitions']); toast({ message: `"${data.name}" created`, type: 'success' }); onCreated(data); },
    onError: e => toast({ message: e.message, type: 'error' }),
  });

  const addOpt = () => {
    const v = optInput.trim();
    if (!v || form.options.includes(v)) return;
    setForm(p => ({ ...p, options: [...p.options, v] }));
    setOptInput('');
  };

  return (
    <div className="bg-amber-50 border-2 border-amber-300 rounded-xl p-4 space-y-3">
      <div className="flex items-center gap-2">
        <Zap size={14} className="text-amber-500" />
        <span className="text-sm font-bold text-amber-800">Quick Create Attribute</span>
        <button type="button" onClick={onCancel} className="ml-auto text-slate-400 hover:text-slate-600"><X size={15} /></button>
      </div>

      <div className="grid grid-cols-2 gap-2">
        <div className="form-group">
          <label className="label">Name</label>
          <input value={form.name} onChange={e => setForm(p => ({ ...p, name: e.target.value }))} placeholder="e.g. Wattage" className="input" />
        </div>
        <div className="form-group">
          <label className="label">Type</label>
          <select value={form.attr_type} onChange={e => setForm(p => ({ ...p, attr_type: e.target.value }))} className="input bg-white">
            {Object.entries(TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </select>
        </div>
        <div className="form-group">
          <label className="label">Unit</label>
          <input value={form.unit} onChange={e => setForm(p => ({ ...p, unit: e.target.value }))} placeholder="W, GB, kg..." className="input" />
        </div>
        <div className="form-group">
          <label className="label">Creates Variants?</label>
          <button type="button" onClick={() => setForm(p => ({ ...p, is_variant_forming: !p.is_variant_forming }))}
            className={`flex items-center gap-1.5 px-3 py-2 rounded-xl border-2 text-sm font-semibold w-full transition-all ${
              form.is_variant_forming ? 'bg-amber-100 border-amber-400 text-amber-700' : 'bg-white border-slate-300 text-slate-600'
            }`}>
            {form.is_variant_forming ? <ToggleRight size={16} className="text-amber-500" /> : <ToggleLeft size={16} />}
            {form.is_variant_forming ? '⚡ Yes' : 'No'}
          </button>
        </div>
      </div>

      {(form.attr_type === 'select' || form.attr_type === 'multi_select') && (
        <div className="form-group">
          <label className="label">Options</label>
          <div className="flex gap-2">
            <input value={optInput} onChange={e => setOptInput(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && (e.preventDefault(), addOpt())}
              placeholder="Add option, press Enter" className="input flex-1 text-sm" />
            <button type="button" onClick={addOpt} className="btn-secondary px-3"><Plus size={14} /></button>
          </div>
          {form.options.length > 0 && (
            <div className="flex flex-wrap gap-1.5 mt-2">
              {form.options.map(o => (
                <span key={o} className="flex items-center gap-1 px-2.5 py-0.5 bg-white border-2 border-slate-300 rounded-full text-sm font-semibold">
                  {o} <button type="button" onClick={() => setForm(p => ({ ...p, options: p.options.filter(x => x !== o) }))}><X size={11} /></button>
                </span>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="flex justify-end gap-2">
        <button type="button" onClick={onCancel} className="btn-secondary">Cancel</button>
        <button type="button"
          onClick={() => save.mutate({ ...form, slug: form.name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, '') })}
          disabled={!form.name || save.isPending} className="btn-primary">
          <Save size={13} /> {save.isPending ? 'Creating...' : 'Create & Add'}
        </button>
      </div>
    </div>
  );
}

/* ─── Main AttributeBuilder ─── */
/**
 * Props:
 *   values: { attribute_id, text_value, number_value, boolean_value, array_values }[]
 *   onChange: (newValues) => void
 *   onVariantConfigs: (configs: {label,value,unit}[]) => void  — optional
 *   categoryHint: string
 */
export default function AttributeBuilder({ values = [], onChange, onVariantConfigs, categoryHint = '' }) {
  const [search, setSearch] = useState('');
  const [showPicker, setShowPicker] = useState(false);
  const [showQuickCreate, setShowQuickCreate] = useState(false);
  const pickerRef = useRef(null);

  const { data: allDefs = [] } = useQuery({
    queryKey: ['attribute_definitions'],
    queryFn: () => getAttributeDefinitions(),
  });

  // Close picker on outside click
  useEffect(() => {
    const h = e => { if (pickerRef.current && !pickerRef.current.contains(e.target)) setShowPicker(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);

  const selectedIds = values.map(v => v.attribute_id);
  const selectedDefs = allDefs.filter(d => selectedIds.includes(d.id));
  const variantDefs = selectedDefs.filter(d => d.is_variant_forming);
  const descriptiveDefs = selectedDefs.filter(d => !d.is_variant_forming);

  // Available attrs (not yet selected), filtered by search
  const availableDefs = allDefs.filter(d =>
    !selectedIds.includes(d.id) &&
    (!search || d.name.toLowerCase().includes(search.toLowerCase()) || (d.unit || '').toLowerCase().includes(search.toLowerCase()))
  );

  // Emit generated configs whenever variant values change
  const variantSnapshot = JSON.stringify(
    values.filter(v => variantDefs.some(d => d.id === v.attribute_id)).map(v => ({ id: v.attribute_id, arr: v.array_values }))
  );
  useEffect(() => {
    if (!onVariantConfigs) return;
    onVariantConfigs(generateConfigs(variantDefs, values));
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [variantSnapshot, variantDefs.length]);

  // Config count preview
  const configCount = useMemo(() => {
    const arrays = variantDefs.map(d => values.find(v => v.attribute_id === d.id)?.array_values || []).filter(a => a.length > 0);
    if (arrays.length === 0) return 0;
    return arrays.reduce((p, a) => p * a.length, 1);
  }, [variantDefs, values]);

  /* ── helpers ── */
  const getVal = (attrId) => {
    const v = values.find(x => x.attribute_id === attrId);
    if (!v) return undefined;
    const def = allDefs.find(d => d.id === attrId);
    if (!def) return undefined;
    if (def.is_variant_forming) return v.array_values || [];
    if (def.attr_type === 'boolean') return v.boolean_value ?? false;
    if (def.attr_type === 'number') return v.number_value;
    if (def.attr_type === 'multi_select') return v.array_values || [];
    return v.text_value;
  };

  const setVal = (attrId, val) => {
    const def = allDefs.find(d => d.id === attrId);
    const existing = values.find(v => v.attribute_id === attrId) || { attribute_id: attrId };
    let updated;
    if (def?.is_variant_forming) {
      updated = { ...existing, array_values: Array.isArray(val) ? val : [val].filter(Boolean) };
    } else if (def?.attr_type === 'boolean') {
      updated = { ...existing, boolean_value: val };
    } else if (def?.attr_type === 'number') {
      updated = { ...existing, number_value: val !== '' && val != null ? parseFloat(val) : null };
    } else if (def?.attr_type === 'multi_select') {
      updated = { ...existing, array_values: val };
    } else {
      updated = { ...existing, text_value: val != null ? String(val) : null };
    }
    onChange(values.some(v => v.attribute_id === attrId)
      ? values.map(v => v.attribute_id === attrId ? updated : v)
      : [...values, updated]);
  };

  const addVariantValue = (attrId, newVal) => {
    const cur = getVal(attrId) || [];
    setVal(attrId, [...cur, newVal]);
  };

  const removeVariantValue = (attrId, val) => {
    const cur = getVal(attrId) || [];
    setVal(attrId, cur.filter(v => v !== val));
  };

  const addAttr = (def) => {
    if (selectedIds.includes(def.id)) return;
    const initial = def.is_variant_forming
      ? { attribute_id: def.id, array_values: [] }
      : def.attr_type === 'boolean' ? { attribute_id: def.id, boolean_value: false }
      : def.attr_type === 'multi_select' ? { attribute_id: def.id, array_values: [] }
      : { attribute_id: def.id, text_value: null };
    onChange([...values, initial]);
    setSearch('');
    setShowPicker(false);
  };

  const removeAttr = (attrId) => onChange(values.filter(v => v.attribute_id !== attrId));

  return (
    <div className="space-y-3">

      {/* ── Attribute picker ── */}
      <div className="relative" ref={pickerRef}>
        <button type="button"
          onClick={() => { setShowPicker(v => !v); setShowQuickCreate(false); setSearch(''); }}
          className="w-full flex items-center gap-2 px-3 py-2.5 border-2 border-dashed border-slate-300 rounded-xl text-sm font-semibold text-slate-500 hover:border-primary-400 hover:text-primary-600 hover:bg-primary-50 transition-all">
          <Plus size={15} />
          <span>Add attribute…</span>
          <ChevronDown size={14} className={`ml-auto transition-transform ${showPicker ? 'rotate-180' : ''}`} />
        </button>

        {showPicker && (
          <div className="absolute top-full left-0 right-0 z-30 mt-1 bg-white border-2 border-slate-200 rounded-xl shadow-xl overflow-hidden">
            <div className="flex items-center gap-2 px-3 py-2 border-b border-slate-200">
              <Search size={13} className="text-slate-400 flex-shrink-0" />
              <input autoFocus value={search} onChange={e => setSearch(e.target.value)}
                placeholder="Search attributes…"
                className="flex-1 outline-none text-sm font-medium text-slate-700 placeholder:text-slate-400" />
              {search && <button type="button" onClick={() => setSearch('')}><X size={13} className="text-slate-400" /></button>}
            </div>
            <div className="max-h-56 overflow-y-auto">
              {availableDefs.length === 0 ? (
                <p className="text-center text-sm text-slate-400 py-4">No more attributes{search ? ` matching "${search}"` : ''}</p>
              ) : availableDefs.map(def => (
                <button key={def.id} type="button" onClick={() => addAttr(def)}
                  className="w-full flex items-center gap-2 px-3 py-2 hover:bg-slate-50 transition-colors">
                  {def.is_variant_forming && <Zap size={12} className="text-amber-500 flex-shrink-0" />}
                  <span className="text-sm font-semibold text-slate-800 flex-1 text-left">{def.name}</span>
                  {def.unit && <span className="text-xs text-slate-400">{def.unit}</span>}
                  <span className={`text-xs px-1.5 py-0.5 rounded font-bold ${TYPE_BADGE[def.attr_type] || 'bg-slate-100 text-slate-600'}`}>
                    {TYPE_LABELS[def.attr_type] || def.attr_type}
                  </span>
                </button>
              ))}
            </div>
            <div className="px-3 py-2 border-t border-slate-100 bg-slate-50">
              <button type="button"
                onClick={() => { setShowPicker(false); setShowQuickCreate(true); }}
                className="w-full text-center text-sm font-bold text-primary-600 hover:text-primary-700 py-0.5">
                + Create new attribute
              </button>
            </div>
          </div>
        )}
      </div>

      {/* ── Variant Attributes ── */}
      {variantDefs.length > 0 && (
        <div className="border-2 border-amber-300 rounded-xl overflow-hidden bg-amber-50">
          <div className="flex items-center gap-2 px-3 py-2 bg-amber-100 border-b border-amber-200">
            <Zap size={13} className="text-amber-600" />
            <span className="text-xs font-bold text-amber-800 uppercase tracking-wide">Variant Attributes</span>
            {configCount > 0 && (
              <span className="ml-auto text-xs font-bold text-amber-700 bg-amber-200 px-2 py-0.5 rounded-full">
                → {configCount} price config{configCount !== 1 ? 's' : ''}
              </span>
            )}
          </div>
          <div className="divide-y divide-amber-100">
            {variantDefs.map(def => (
              <VariantRow key={def.id}
                def={def}
                values={getVal(def.id) || []}
                onAdd={v => addVariantValue(def.id, v)}
                onRemove={v => removeVariantValue(def.id, v)}
                onRemoveAttr={() => removeAttr(def.id)}
              />
            ))}
          </div>
          {configCount > 0 && (
            <div className="px-3 py-1.5 bg-amber-100 border-t border-amber-200">
              <p className="text-xs text-amber-700 font-medium">
                These {configCount} configurations will appear in the Price Matrix tab
              </p>
            </div>
          )}
        </div>
      )}

      {/* ── Descriptive Attributes ── */}
      {descriptiveDefs.length > 0 && (
        <div className="border-2 border-slate-200 rounded-xl overflow-hidden">
          <div className="px-3 py-1.5 bg-slate-50 border-b border-slate-200">
            <span className="text-xs font-bold text-slate-500 uppercase tracking-wide">Specifications</span>
          </div>
          <div className="divide-y divide-slate-100">
            {descriptiveDefs.map(def => (
              <DescRow key={def.id}
                def={def}
                value={getVal(def.id)}
                onChange={v => setVal(def.id, v)}
                onRemoveAttr={() => removeAttr(def.id)}
              />
            ))}
          </div>
        </div>
      )}

      {/* ── Empty state ── */}
      {values.length === 0 && !showQuickCreate && (
        <div className="text-center py-5 text-slate-400">
          <p className="text-sm font-semibold">No attributes yet</p>
          <p className="text-xs mt-0.5">Use "Add attribute" above to describe specs and variants</p>
        </div>
      )}

      {/* ── Quick Create ── */}
      {showQuickCreate && (
        <QuickCreate
          onCreated={def => { addAttr(def); setShowQuickCreate(false); }}
          onCancel={() => setShowQuickCreate(false)}
        />
      )}
    </div>
  );
}
