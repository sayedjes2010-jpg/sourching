import { useState, useEffect, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import {
  ArrowLeft, Edit2, Package, Tag, Globe, Truck, DollarSign,
  Star, MapPin, Mail, Phone, ExternalLink, Calendar,
  CheckCircle, TrendingUp, AlertTriangle, Clock,
  Layers, Box, ChevronDown, Lightbulb,
  Plus, X, Trash2, Pencil, Hash, Flag, Boxes
} from 'lucide-react';
import {
  getProduct, getPriceEntries, getSalePrices,
  getProductLogisticsQuotes, getProductPackaging,
  getProductAttributeValues, getProductConfigurations,
  getLogisticsCompanies, getSuppliers, getSourcingAgents,
  competitorsApi, upsertProductPackaging,
  addPriceEntry,    updatePriceEntry,    deletePriceEntry,
  addSalePrice,     updateSalePrice,     deleteSalePrice,
  addLogisticsQuote, updateLogisticsQuote, deleteLogisticsQuote,
} from '../../lib/api';
import { StatusBadge } from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import { formatCurrency, formatDate } from '../../lib/utils';

// ── Tiny helpers ──────────────────────────────────────────────────────────────
const pct    = (n, d) => (d ? ((n / d) * 100).toFixed(1) : null);
const avg    = arr => (arr.length ? arr.reduce((s, n) => s + n, 0) / arr.length : null);
const S_GRAD = ['#ef4444','#f97316','#f59e0b','#84cc16','#22c55e'];
const sColor = s => S_GRAD[Math.min(4, Math.floor((s - 1) / 2))];

const MARKETPLACES  = ['Amazon','eBay','Walmart','Etsy','Shopify','AliExpress','Taobao','JD.com','Lazada','Shopee','Own Website','Other'];
const SERVICE_TYPES = ['air','sea','road','express','courier','rail'];
const INCOTERMS     = ['EXW','FOB','CIF','DDP','DAP','FCA','CFR'];
const PKG_TYPES     = ['Retail Box','Poly Bag','Bulk','Blister Pack','Clamshell','Kraft Box','Tin Can','Glass Jar','Tube','Sachet'];
const PKG_MATS      = ['Cardboard','Plastic','Kraft Paper','Aluminum','Glass','Fabric','Wood','Foam'];

// ── Searchable dropdown ───────────────────────────────────────────────────────
function SS({ value, onChange, options, placeholder = 'Select…', getLabel, getSub, clearable }) {
  const [open, setOpen] = useState(false);
  const [q, setQ]       = useState('');
  const ref             = useRef(null);
  useEffect(() => {
    const h = (e) => { if (ref.current && !ref.current.contains(e.target)) setOpen(false); };
    document.addEventListener('mousedown', h);
    return () => document.removeEventListener('mousedown', h);
  }, []);
  const sel      = value ? options.find(o => o.id === value) : null;
  const filtered = options.filter(o => {
    if (!q) return true;
    return getLabel(o).toLowerCase().includes(q.toLowerCase()) ||
           (getSub ? getSub(o).toLowerCase().includes(q.toLowerCase()) : false);
  });
  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => { setOpen(v => !v); setQ(''); }}
        className={`input w-full text-left flex items-center justify-between gap-2 ${!sel ? 'text-slate-400' : 'text-slate-900'}`}>
        <span className="truncate text-sm font-medium">{sel ? getLabel(sel) : placeholder}</span>
        <div className="flex items-center gap-1 flex-shrink-0">
          {clearable && sel && (
            <span onMouseDown={e => { e.stopPropagation(); onChange(''); setOpen(false); }}
              className="p-0.5 rounded hover:bg-slate-200 text-slate-400">
              <X size={11} />
            </span>
          )}
          <ChevronDown size={13} className={`text-slate-400 transition-transform ${open ? 'rotate-180' : ''}`} />
        </div>
      </button>
      {open && (
        <div className="absolute z-50 top-full left-0 right-0 mt-1 bg-white rounded-xl border-2 border-slate-200 shadow-2xl overflow-hidden">
          <div className="p-2 border-b border-slate-100 bg-slate-50">
            <input autoFocus type="text" value={q} onChange={e => setQ(e.target.value)}
              placeholder="Search…" className="input w-full text-sm py-1.5" />
          </div>
          <div className="max-h-52 overflow-y-auto">
            {clearable && (
              <button type="button" onClick={() => { onChange(''); setOpen(false); }}
                className="w-full text-left px-3 py-2.5 text-sm text-slate-400 italic hover:bg-slate-50">
                {placeholder}
              </button>
            )}
            {filtered.length === 0
              ? <p className="text-sm text-slate-400 text-center py-4">No results</p>
              : filtered.map(o => (
                  <button key={o.id} type="button" onClick={() => { onChange(o.id); setOpen(false); setQ(''); }}
                    className={`w-full text-left px-3 py-2.5 hover:bg-primary-50 transition-colors ${value === o.id ? 'bg-primary-50' : ''}`}>
                    <p className={`text-sm font-semibold ${value === o.id ? 'text-primary-700' : 'text-slate-800'}`}>{getLabel(o)}</p>
                    {getSub && <p className="text-xs text-slate-400 font-medium mt-0.5">{getSub(o)}</p>}
                  </button>
                ))
            }
          </div>
        </div>
      )}
    </div>
  );
}

// ── Shared modal shell ────────────────────────────────────────────────────────
function Modal({ title, onClose, onSubmit, loading, children }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[92vh] flex flex-col">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 flex-shrink-0">
          <h2 className="text-base font-bold text-slate-900">{title}</h2>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400"><X size={16} /></button>
        </div>
        <div className="overflow-y-auto flex-1">
          <form onSubmit={onSubmit} className="p-5 space-y-3">
            {children}
            <div className="flex gap-2 pt-2 border-t border-slate-100">
              <button type="button" onClick={onClose} className="btn-secondary flex-1 text-sm">Cancel</button>
              <button type="submit" disabled={loading} className="btn-primary flex-1 text-sm flex items-center justify-center gap-1.5">
                {loading ? <Spinner size="sm" /> : <><CheckCircle size={13} /> Save</>}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  );
}

function F({ label, required, children, hint }) {
  return (
    <div>
      <label className="block text-xs font-bold text-slate-600 mb-1">
        {label}{required && <span className="text-red-500 ml-0.5">*</span>}
      </label>
      {children}
      {hint && <p className="text-xs text-slate-400 mt-0.5">{hint}</p>}
    </div>
  );
}

// ── Price entry modal (add + edit) ────────────────────────────────────────────
function PriceModal({ onClose, onSave, loading, suppliers, agents, configs, currency, initial }) {
  const blank = { source_type:'supplier', supplier_id:'', sourcing_agent_id:'', configuration_id:'', quantity:'', unit_price:'', currency: currency||'USD', moq:'', lead_time_days:'', valid_until:'', notes:'' };
  const [form, setForm] = useState(initial
    ? { ...blank, ...initial, quantity: initial.quantity??'', unit_price: initial.unit_price??'', moq: initial.moq??'', lead_time_days: initial.lead_time_days??'', valid_until: initial.valid_until||'', notes: initial.notes||'' }
    : blank);
  const s = (k,v) => setForm(f => ({ ...f, [k]: v }));

  const submit = (e) => {
    e.preventDefault();
    onSave({
      source_type:       form.source_type,
      supplier_id:       form.source_type==='supplier' ? form.supplier_id||null : null,
      sourcing_agent_id: form.source_type==='agent'    ? form.sourcing_agent_id||null : null,
      configuration_id:  form.configuration_id||null,
      quantity:          form.quantity ? parseInt(form.quantity) : null,
      unit_price:        parseFloat(form.unit_price),
      currency:          form.currency||'USD',
      moq:               form.moq ? parseInt(form.moq) : null,
      lead_time_days:    form.lead_time_days ? parseInt(form.lead_time_days) : null,
      valid_until:       form.valid_until||null,
      notes:             form.notes||null,
    });
  };

  const stOpts  = [{ id:'supplier', label:'Supplier' },{ id:'agent', label:'Sourcing Agent' }];
  return (
    <Modal title={initial ? 'Edit Price Quote' : 'Add Price Quote'} onClose={onClose} onSubmit={submit} loading={loading}>
      <F label="Source Type" required>
        <div className="flex gap-2">
          {stOpts.map(o => (
            <button key={o.id} type="button" onClick={() => s('source_type', o.id)}
              className={`flex-1 py-2 rounded-lg border-2 text-sm font-bold transition-all ${form.source_type===o.id ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
              {o.label}
            </button>
          ))}
        </div>
      </F>
      {form.source_type === 'supplier'
        ? <F label="Supplier" required>
            <SS value={form.supplier_id} onChange={v=>s('supplier_id',v)} options={suppliers}
              placeholder="Search supplier…" getLabel={x=>x.company_name} getSub={x=>[x.city,x.country].filter(Boolean).join(', ')} clearable />
          </F>
        : <F label="Sourcing Agent" required>
            <SS value={form.sourcing_agent_id} onChange={v=>s('sourcing_agent_id',v)} options={agents}
              placeholder="Search agent…" getLabel={x=>x.name||x.company_name||'Agent'} getSub={x=>x.country||''} clearable />
          </F>
      }
      {configs.length > 0 && (
        <F label="Configuration">
          <SS value={form.configuration_id} onChange={v=>s('configuration_id',v)} options={configs}
            placeholder="All configurations" getLabel={c=>`${c.label}${c.value?` — ${c.value}`:''}`} clearable />
        </F>
      )}
      <div className="grid grid-cols-2 gap-3">
        <F label="Quantity" required>
          <input type="number" min="1" value={form.quantity} onChange={e=>s('quantity',e.target.value)}
            className="input w-full text-sm" placeholder="100" required />
        </F>
        <F label="Unit Price" required>
          <div className="flex gap-1">
            <input type="number" step="0.01" value={form.unit_price} onChange={e=>s('unit_price',e.target.value)}
              className="input flex-1 min-w-0 text-sm" placeholder="0.00" required />
            <input type="text" value={form.currency} onChange={e=>s('currency',e.target.value)}
              className="input w-14 text-center text-xs font-mono uppercase" maxLength={3} />
          </div>
        </F>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <F label="MOQ">
          <input type="number" value={form.moq} onChange={e=>s('moq',e.target.value)} className="input w-full text-sm" placeholder="Min qty" />
        </F>
        <F label="Lead Time (days)">
          <input type="number" value={form.lead_time_days} onChange={e=>s('lead_time_days',e.target.value)} className="input w-full text-sm" placeholder="30" />
        </F>
        <F label="Valid Until">
          <input type="date" value={form.valid_until} onChange={e=>s('valid_until',e.target.value)} className="input w-full text-sm" />
        </F>
      </div>
      <F label="Notes">
        <textarea value={form.notes} onChange={e=>s('notes',e.target.value)} className="input w-full text-sm resize-none" rows={2} placeholder="Terms, conditions…" />
      </F>
    </Modal>
  );
}

// ── Sale price modal ──────────────────────────────────────────────────────────
function SaleModal({ onClose, onSave, loading, configs, competitors, currency, initial }) {
  const blank = { is_our_price:true, configuration_id:'', competitor_id:'', marketplace:'', sale_price:'', currency:currency||'USD', date_checked:new Date().toISOString().split('T')[0], url:'', notes:'' };
  const [form, setForm] = useState(initial
    ? { ...blank, ...initial, sale_price: initial.sale_price??'', url: initial.url||'', notes: initial.notes||'', date_checked: initial.date_checked||new Date().toISOString().split('T')[0] }
    : blank);
  const s = (k,v) => setForm(f => ({ ...f, [k]: v }));
  const mkOpts = MARKETPLACES.map(m => ({ id:m, label:m }));
  const submit = (e) => {
    e.preventDefault();
    onSave({
      is_our_price:    form.is_our_price,
      configuration_id: form.configuration_id||null,
      competitor_id:   !form.is_our_price ? form.competitor_id||null : null,
      marketplace:     form.marketplace||null,
      sale_price:      parseFloat(form.sale_price),
      currency:        form.currency||'USD',
      date_checked:    form.date_checked||null,
      url:             form.url||null,
      notes:           form.notes||null,
    });
  };
  return (
    <Modal title={initial ? 'Edit Sale Price' : 'Add Sale Price'} onClose={onClose} onSubmit={submit} loading={loading}>
      <F label="Price Type" required>
        <div className="flex gap-2">
          {[[true,'⭐ Our Price'],[false,'Competitor']].map(([v,l]) => (
            <button key={String(v)} type="button" onClick={() => s('is_our_price',v)}
              className={`flex-1 py-2 rounded-lg border-2 text-sm font-bold transition-all ${form.is_our_price===v ? 'border-primary-500 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
              {l}
            </button>
          ))}
        </div>
      </F>
      {!form.is_our_price && (
        <F label="Competitor">
          <SS value={form.competitor_id} onChange={v=>s('competitor_id',v)} options={competitors}
            placeholder="Search competitor…" getLabel={c=>c.name} getSub={c=>c.website||''} clearable />
        </F>
      )}
      {configs.length > 0 && (
        <F label="Configuration">
          <SS value={form.configuration_id} onChange={v=>s('configuration_id',v)} options={configs}
            placeholder="All configurations" getLabel={c=>`${c.label}${c.value?` — ${c.value}`:''}`} clearable />
        </F>
      )}
      <div className="grid grid-cols-2 gap-3">
        <F label="Sale Price" required>
          <div className="flex gap-1">
            <input type="number" step="0.01" value={form.sale_price} onChange={e=>s('sale_price',e.target.value)}
              className="input flex-1 min-w-0 text-sm" placeholder="0.00" required />
            <input type="text" value={form.currency} onChange={e=>s('currency',e.target.value)}
              className="input w-14 text-center text-xs font-mono uppercase" maxLength={3} />
          </div>
        </F>
        <F label="Marketplace">
          <SS value={form.marketplace} onChange={v=>s('marketplace',v)} options={mkOpts}
            placeholder="Select…" getLabel={m=>m.label} clearable />
        </F>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <F label="Date Checked">
          <input type="date" value={form.date_checked} onChange={e=>s('date_checked',e.target.value)} className="input w-full text-sm" />
        </F>
        <F label="Listing URL">
          <input type="url" value={form.url} onChange={e=>s('url',e.target.value)} className="input w-full text-sm" placeholder="https://…" />
        </F>
      </div>
      <F label="Notes">
        <textarea value={form.notes} onChange={e=>s('notes',e.target.value)} className="input w-full text-sm resize-none" rows={2} placeholder="Notes…" />
      </F>
    </Modal>
  );
}

// ── Logistics modal ───────────────────────────────────────────────────────────
function LogisticsModal({ onClose, onSave, loading, logisticsCos, currency, initial }) {
  const blank = { logistics_company_id:'', service_type:'air', price_per_kg:'', price_per_cbm:'', min_charge:'', currency:currency||'USD', transit_time_days:'', incoterm:'FOB', valid_until:'', notes:'' };
  const [form, setForm] = useState(initial
    ? { ...blank, ...initial, price_per_kg: initial.price_per_kg??'', price_per_cbm: initial.price_per_cbm??'', min_charge: initial.min_charge??'', transit_time_days: initial.transit_time_days??'', valid_until: initial.valid_until||'', notes: initial.notes||'' }
    : blank);
  const s = (k,v) => setForm(f => ({ ...f, [k]: v }));
  const stOpts = SERVICE_TYPES.map(t => ({ id:t, label:t.charAt(0).toUpperCase()+t.slice(1) }));
  const itOpts = INCOTERMS.map(t => ({ id:t, label:t }));
  const submit = (e) => {
    e.preventDefault();
    onSave({
      logistics_company_id: form.logistics_company_id||null,
      service_type:         form.service_type||null,
      price_per_kg:         form.price_per_kg ? parseFloat(form.price_per_kg) : null,
      price_per_cbm:        form.price_per_cbm ? parseFloat(form.price_per_cbm) : null,
      min_charge:           form.min_charge ? parseFloat(form.min_charge) : null,
      currency:             form.currency||'USD',
      transit_time_days:    form.transit_time_days ? parseInt(form.transit_time_days) : null,
      incoterm:             form.incoterm||null,
      valid_until:          form.valid_until||null,
      notes:                form.notes||null,
    });
  };
  return (
    <Modal title={initial ? 'Edit Logistics Quote' : 'Add Logistics Quote'} onClose={onClose} onSubmit={submit} loading={loading}>
      <F label="Logistics Company">
        <SS value={form.logistics_company_id} onChange={v=>s('logistics_company_id',v)} options={logisticsCos}
          placeholder="Search company…" getLabel={c=>c.name} getSub={c=>c.country||''} clearable />
      </F>
      <div className="grid grid-cols-2 gap-3">
        <F label="Service Type">
          <SS value={form.service_type} onChange={v=>s('service_type',v)} options={stOpts} getLabel={o=>o.label} placeholder="Select…" />
        </F>
        <F label="Incoterm">
          <SS value={form.incoterm} onChange={v=>s('incoterm',v)} options={itOpts} getLabel={o=>o.label} placeholder="Select…" clearable />
        </F>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <F label="Per KG">
          <input type="number" step="0.01" value={form.price_per_kg} onChange={e=>s('price_per_kg',e.target.value)} className="input w-full text-sm" placeholder="0.00" />
        </F>
        <F label="Per CBM">
          <input type="number" step="0.01" value={form.price_per_cbm} onChange={e=>s('price_per_cbm',e.target.value)} className="input w-full text-sm" placeholder="0.00" />
        </F>
        <F label="Min Charge">
          <input type="number" step="0.01" value={form.min_charge} onChange={e=>s('min_charge',e.target.value)} className="input w-full text-sm" placeholder="0.00" />
        </F>
      </div>
      <div className="grid grid-cols-3 gap-3">
        <F label="Currency">
          <input type="text" value={form.currency} onChange={e=>s('currency',e.target.value)} className="input w-full text-sm font-mono uppercase" maxLength={3} />
        </F>
        <F label="Transit (days)">
          <input type="number" value={form.transit_time_days} onChange={e=>s('transit_time_days',e.target.value)} className="input w-full text-sm" placeholder="7" />
        </F>
        <F label="Valid Until">
          <input type="date" value={form.valid_until} onChange={e=>s('valid_until',e.target.value)} className="input w-full text-sm" />
        </F>
      </div>
      <F label="Notes">
        <textarea value={form.notes} onChange={e=>s('notes',e.target.value)} className="input w-full text-sm resize-none" rows={2} placeholder="Route, conditions…" />
      </F>
    </Modal>
  );
}

// ── Packaging modal ───────────────────────────────────────────────────────────
function PackagingModal({ onClose, onSave, loading, initial }) {
  const blank = { package_type:'', package_material:'', inner_box_qty:'', master_carton_qty:'', carton_length_cm:'', carton_width_cm:'', carton_height_cm:'', cbm:'', gross_weight_kg:'', net_weight_kg:'', barcode:'', custom_label:'', fragile:false, hazmat:false, battery_included:false, ce_certified:false, rohs_certified:false, other_certifications:'', notes:'' };
  const [form, setForm] = useState(initial
    ? { ...blank, ...initial, inner_box_qty: initial.inner_box_qty??'', master_carton_qty: initial.master_carton_qty??'', carton_length_cm: initial.carton_length_cm??'', carton_width_cm: initial.carton_width_cm??'', carton_height_cm: initial.carton_height_cm??'', cbm: initial.cbm??'', gross_weight_kg: initial.gross_weight_kg??'', net_weight_kg: initial.net_weight_kg??'' }
    : blank);
  const s  = (k,v) => setForm(f => ({ ...f, [k]: v }));
  const fe = (k) => (e) => s(k, e.target.type==='checkbox' ? e.target.checked : e.target.value);

  // Auto-calc CBM
  useEffect(() => {
    const { carton_length_cm:l, carton_width_cm:w, carton_height_cm:h } = form;
    if (l && w && h) s('cbm', ((parseFloat(l)*parseFloat(w)*parseFloat(h))/1000000).toFixed(4));
  }, [form.carton_length_cm, form.carton_width_cm, form.carton_height_cm]);

  const pkgOpts = PKG_TYPES.map(t => ({ id:t, label:t }));
  const matOpts = PKG_MATS.map(m => ({ id:m, label:m }));

  const submit = (e) => {
    e.preventDefault();
    onSave({
      ...form,
      inner_box_qty:      form.inner_box_qty      ? parseInt(form.inner_box_qty)      : null,
      master_carton_qty:  form.master_carton_qty  ? parseInt(form.master_carton_qty)  : null,
      carton_length_cm:   form.carton_length_cm   ? parseFloat(form.carton_length_cm) : null,
      carton_width_cm:    form.carton_width_cm    ? parseFloat(form.carton_width_cm)  : null,
      carton_height_cm:   form.carton_height_cm   ? parseFloat(form.carton_height_cm) : null,
      cbm:                form.cbm                ? parseFloat(form.cbm)              : null,
      gross_weight_kg:    form.gross_weight_kg    ? parseFloat(form.gross_weight_kg)  : null,
      net_weight_kg:      form.net_weight_kg      ? parseFloat(form.net_weight_kg)    : null,
    });
  };
  return (
    <Modal title="Packaging Details" onClose={onClose} onSubmit={submit} loading={loading}>
      <div className="grid grid-cols-2 gap-3">
        <F label="Package Type">
          <SS value={form.package_type} onChange={v=>s('package_type',v)} options={pkgOpts} getLabel={o=>o.label} placeholder="Select type…" clearable />
        </F>
        <F label="Material">
          <SS value={form.package_material} onChange={v=>s('package_material',v)} options={matOpts} getLabel={o=>o.label} placeholder="Select material…" clearable />
        </F>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <F label="Inner Box Qty">
          <input type="number" value={form.inner_box_qty} onChange={fe('inner_box_qty')} className="input w-full text-sm" placeholder="e.g. 12" />
        </F>
        <F label="Master Carton Qty">
          <input type="number" value={form.master_carton_qty} onChange={fe('master_carton_qty')} className="input w-full text-sm" placeholder="e.g. 48" />
        </F>
      </div>
      <F label="Carton Dimensions (cm) — L × W × H">
        <div className="flex gap-1.5">
          {[['carton_length_cm','L'],['carton_width_cm','W'],['carton_height_cm','H']].map(([k,pl]) => (
            <input key={k} type="number" step="0.1" value={form[k]} onChange={fe(k)} className="input flex-1 min-w-0 text-sm text-center" placeholder={pl} />
          ))}
          <div className="input w-28 text-center text-xs text-slate-500 flex items-center justify-center">
            {form.cbm ? `${form.cbm} m³` : 'CBM auto'}
          </div>
        </div>
      </F>
      <div className="grid grid-cols-2 gap-3">
        <F label="Gross Weight (kg)">
          <input type="number" step="0.01" value={form.gross_weight_kg} onChange={fe('gross_weight_kg')} className="input w-full text-sm" placeholder="5.0" />
        </F>
        <F label="Net Weight (kg)">
          <input type="number" step="0.01" value={form.net_weight_kg} onChange={fe('net_weight_kg')} className="input w-full text-sm" placeholder="4.5" />
        </F>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <F label="Barcode">
          <input type="text" value={form.barcode} onChange={fe('barcode')} className="input w-full text-sm font-mono" placeholder="UPC / EAN / ASIN" />
        </F>
        <F label="Custom Label">
          <input type="text" value={form.custom_label} onChange={fe('custom_label')} className="input w-full text-sm" placeholder="Yes / No / Custom" />
        </F>
      </div>
      <F label="Certifications">
        <div className="flex flex-wrap gap-2 mt-0.5">
          {[['fragile','⚠️ Fragile'],['hazmat','☢️ Hazmat'],['battery_included','🔋 Battery'],['ce_certified','✅ CE'],['rohs_certified','✅ RoHS']].map(([k,l]) => (
            <label key={k} className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border-2 cursor-pointer text-xs font-bold transition-all ${form[k] ? 'border-primary-400 bg-primary-50 text-primary-700' : 'border-slate-200 text-slate-500 hover:border-slate-300'}`}>
              <input type="checkbox" checked={form[k]} onChange={fe(k)} className="hidden" />
              {l}
            </label>
          ))}
        </div>
      </F>
      <F label="Notes">
        <textarea value={form.notes} onChange={fe('notes')} className="input w-full text-sm resize-none" rows={2} placeholder="Handling notes, special requirements…" />
      </F>
    </Modal>
  );
}

// ── Collapsible section card ──────────────────────────────────────────────────
function Section({ title, icon: Icon, iconCls='text-slate-500', action, children, collapsible, defaultOpen=true }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
      <div
        className={`flex items-center gap-2.5 px-4 py-3 border-b border-slate-100 ${collapsible ? 'cursor-pointer select-none hover:bg-slate-50' : ''}`}
        onClick={collapsible ? () => setOpen(v=>!v) : undefined}
      >
        {Icon && <Icon size={14} className={iconCls} />}
        <span className="text-sm font-bold text-slate-800 flex-1">{title}</span>
        {action && <div onClick={e=>e.stopPropagation()}>{action}</div>}
        {collapsible && <ChevronDown size={14} className={`text-slate-300 transition-transform flex-shrink-0 ${open?'rotate-180':''}`} />}
      </div>
      {open && <div className="p-4">{children}</div>}
    </div>
  );
}

function Pill({ label, value, sub, color='slate' }) {
  const c = {
    slate:   'bg-slate-50 border-slate-200 text-slate-700',
    green:   'bg-green-50 border-green-200 text-green-700',
    red:     'bg-red-50 border-red-200 text-red-600',
    yellow:  'bg-yellow-50 border-yellow-200 text-yellow-700',
    blue:    'bg-blue-50 border-blue-200 text-blue-700',
  }[color] || 'bg-slate-50 border-slate-200 text-slate-700';
  return (
    <div className={`rounded-xl border-2 p-3 text-center ${c}`}>
      <p className="text-xs font-bold text-slate-400 uppercase tracking-wide leading-none">{label}</p>
      <p className="text-lg font-bold mt-1">{value}</p>
      {sub && <p className="text-xs text-slate-400 font-medium mt-0.5">{sub}</p>}
    </div>
  );
}

function KV({ label, value, mono }) {
  if (!value && value !== 0) return null;
  return (
    <div className="flex justify-between items-center text-xs py-1.5 border-b border-slate-50 last:border-0">
      <span className="text-slate-400 font-semibold">{label}</span>
      <span className={`text-slate-800 font-bold ${mono ? 'font-mono' : ''}`}>{value}</span>
    </div>
  );
}

function AddBtn({ onClick, label }) {
  return (
    <button onClick={onClick}
      className="flex items-center gap-1 px-2.5 py-1 bg-primary-50 text-primary-700 hover:bg-primary-100 font-bold text-xs rounded-lg border border-primary-200 transition-colors">
      <Plus size={11} /> {label}
    </button>
  );
}

function RowActions({ onEdit, onDelete, deleting }) {
  return (
    <div className="flex items-center gap-0.5 opacity-0 group-hover:opacity-100 transition-opacity">
      <button onClick={onEdit}   className="p-1 rounded hover:bg-blue-50 text-slate-300 hover:text-blue-500 transition-colors"><Pencil size={11} /></button>
      <button onClick={onDelete} disabled={deleting} className="p-1 rounded hover:bg-red-50 text-slate-300 hover:text-red-500 transition-colors"><Trash2 size={11} /></button>
    </div>
  );
}

// ── Main Component ────────────────────────────────────────────────────────────
export default function ProductDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();

  // modal state
  const [priceModal, setPriceModal]       = useState(false);
  const [editPrice, setEditPrice]         = useState(null);
  const [saleModal, setSaleModal]         = useState(false);
  const [editSale, setEditSale]           = useState(null);
  const [logisticsModal, setLogisticsModal] = useState(false);
  const [editLogistics, setEditLogistics] = useState(null);
  const [pkgModal, setPkgModal]           = useState(false);

  // ── Queries ────────────────────────────────────────────────────────────────
  const { data: product, isLoading } = useQuery({ queryKey:['product',id],             queryFn:()=>getProduct(id) });
  const { data: prices=[] }          = useQuery({ queryKey:['product_prices',id],      queryFn:()=>getPriceEntries(id) });
  const { data: sales=[] }           = useQuery({ queryKey:['product_sale_prices',id], queryFn:()=>getSalePrices(id) });
  const { data: logistics=[] }       = useQuery({ queryKey:['product_logistics',id],   queryFn:()=>getProductLogisticsQuotes(id) });
  const { data: packaging }          = useQuery({ queryKey:['product_packaging',id],   queryFn:()=>getProductPackaging(id) });
  const { data: attrValues=[] }      = useQuery({ queryKey:['product_attr_values',id], queryFn:()=>getProductAttributeValues(id) });
  const { data: configs=[] }         = useQuery({ queryKey:['product_configs',id],     queryFn:()=>getProductConfigurations(id) });
  const { data: logisticsCos=[] }    = useQuery({ queryKey:['logistics_cos'],          queryFn:()=>getLogisticsCompanies() });
  const { data: suppliers=[] }       = useQuery({ queryKey:['suppliers'],              queryFn:()=>getSuppliers() });
  const { data: agents=[] }          = useQuery({ queryKey:['sourcing_agents'],        queryFn:()=>getSourcingAgents() });
  const { data: allComps=[] }        = useQuery({ queryKey:['competitors'],            queryFn:()=>competitorsApi.getAll() });

  // ── Mutations ──────────────────────────────────────────────────────────────
  const inv = (keys) => keys.forEach(k => qc.invalidateQueries({ queryKey: k }));

  const addPM    = useMutation({ mutationFn: e    => addPriceEntry(id,e),         onSuccess:()=>{ inv([['product_prices',id]]);      setPriceModal(false); setEditPrice(null); } });
  const updPM    = useMutation({ mutationFn: ({eid,d})=>updatePriceEntry(eid,d),  onSuccess:()=>{ inv([['product_prices',id]]);      setEditPrice(null); } });
  const delPM    = useMutation({ mutationFn: eid  => deletePriceEntry(eid),        onSuccess:()=>inv([['product_prices',id]]) });

  const addSP    = useMutation({ mutationFn: p    => addSalePrice(id,p),           onSuccess:()=>{ inv([['product_sale_prices',id]]); setSaleModal(false); setEditSale(null); } });
  const updSP    = useMutation({ mutationFn: ({sid,d})=>updateSalePrice(sid,d),   onSuccess:()=>{ inv([['product_sale_prices',id]]); setEditSale(null); } });
  const delSP    = useMutation({ mutationFn: sid  => deleteSalePrice(sid),         onSuccess:()=>inv([['product_sale_prices',id]]) });

  const addLQ    = useMutation({ mutationFn: q    => addLogisticsQuote(id,q),      onSuccess:()=>{ inv([['product_logistics',id]]);   setLogisticsModal(false); setEditLogistics(null); } });
  const updLQ    = useMutation({ mutationFn: ({qid,d})=>updateLogisticsQuote(qid,d), onSuccess:()=>{ inv([['product_logistics',id]]); setEditLogistics(null); } });
  const delLQ    = useMutation({ mutationFn: qid  => deleteLogisticsQuote(qid),    onSuccess:()=>inv([['product_logistics',id]]) });

  const savePkg  = useMutation({ mutationFn: pkg  => upsertProductPackaging(id,pkg), onSuccess:()=>{ inv([['product_packaging',id]]); setPkgModal(false); } });

  if (isLoading) return <div className="flex items-center justify-center py-32"><Spinner size="lg" /></div>;
  if (!product)  return <div className="text-center py-32 text-slate-400 font-semibold">Product not found</div>;

  // ── Calculations ───────────────────────────────────────────────────────────
  const margin   = product.cost_price && product.target_sell_price
    ? parseFloat(pct(product.target_sell_price - product.cost_price, product.target_sell_price)) : null;
  const marginColor = margin === null ? 'slate' : margin >= 30 ? 'green' : margin >= 15 ? 'yellow' : 'red';

  const validPx  = prices.filter(p => p.unit_price != null);
  const lowestPx = validPx.length ? Math.min(...validPx.map(p=>p.unit_price)) : null;
  const avgPx    = validPx.length ? avg(validPx.map(p=>p.unit_price)) : null;

  const openPriceEdit = (p) => { setEditPrice(p); setPriceModal(true); };
  const openSaleEdit  = (s) => { setEditSale(s);  setSaleModal(true); };
  const openLqEdit    = (q) => { setEditLogistics(q); setLogisticsModal(true); };

  const handlePriceSave = (data) => {
    if (editPrice?.id) updPM.mutate({ eid: editPrice.id, d: data });
    else addPM.mutate(data);
  };
  const handleSaleSave = (data) => {
    if (editSale?.id) updSP.mutate({ sid: editSale.id, d: data });
    else addSP.mutate(data);
  };
  const handleLqSave = (data) => {
    if (editLogistics?.id) updLQ.mutate({ qid: editLogistics.id, d: data });
    else addLQ.mutate(data);
  };

  return (
    <div className="max-w-6xl mx-auto space-y-4 pb-12">

      {/* ── HEADER ──────────────────────────────────────────────────────────── */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-sm overflow-hidden">
        <div className="flex items-start justify-between gap-4 px-5 pt-4 pb-3">
          <div className="flex items-start gap-3 min-w-0">
            <button onClick={() => navigate('/products')} className="btn-ghost p-1.5 mt-0.5 flex-shrink-0 rounded-lg">
              <ArrowLeft size={16} />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-lg font-bold text-slate-900 leading-tight truncate">{product.name}</h1>
                <StatusBadge status={product.status} />
                {product.potentiality_score && (
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-full border"
                    style={{ borderColor: sColor(product.potentiality_score)+'60', backgroundColor: sColor(product.potentiality_score)+'15' }}>
                    <Star size={11} style={{ color: sColor(product.potentiality_score) }} fill="currentColor" />
                    <span className="text-xs font-bold" style={{ color: sColor(product.potentiality_score) }}>{product.potentiality_score}/10</span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2 mt-1 flex-wrap text-xs text-slate-400 font-medium">
                {product.sku && <code className="bg-slate-100 px-2 py-0.5 rounded font-mono border border-slate-200">{product.sku}</code>}
                {product.category?.name && <span>{product.category.name}</span>}
                {product.brand?.name    && <span>· {product.brand.name}</span>}
                {product.origin_country && <span className="flex items-center gap-0.5"><Flag size={10}/>{product.origin_country}</span>}
                {product.hs_code        && <span className="flex items-center gap-0.5 font-mono"><Hash size={10}/>{product.hs_code}</span>}
              </div>
            </div>
          </div>
          <Link to={`/products/${id}/edit`} className="btn-secondary text-xs flex-shrink-0 flex items-center gap-1.5">
            <Edit2 size={13}/> Edit
          </Link>
        </div>

        {/* images */}
        {(product.images||[]).length > 0 && (
          <div className="flex gap-2 overflow-x-auto px-5 pb-3">
            {product.images.map((url,i) => (
              <div key={i} className={`flex-shrink-0 rounded-xl overflow-hidden border-2 ${i===0 ? 'w-24 h-24 border-primary-300' : 'w-14 h-14 border-slate-200'}`}>
                <img src={url} alt="" className="w-full h-full object-cover" />
              </div>
            ))}
          </div>
        )}

        {/* KPI strip */}
        <div className="grid grid-cols-5 gap-2.5 px-5 pb-4">
          <Pill label="Cost"         value={product.cost_price!=null ? formatCurrency(product.cost_price,product.currency) : '—'} color="slate" />
          <Pill label="Target Price" value={product.target_sell_price!=null ? formatCurrency(product.target_sell_price,product.currency) : '—'} color="green" />
          <Pill label="Margin"       value={margin!==null ? `${margin}%` : '—'} color={marginColor} />
          <Pill label="MOQ"          value={product.moq ? product.moq.toLocaleString() : '—'} sub="units" />
          <Pill label="Lead Time"    value={product.lead_time_days ? `${product.lead_time_days}d` : '—'} />
        </div>
      </div>

      {/* ── BODY GRID ────────────────────────────────────────────────────────── */}
      <div className="grid grid-cols-5 gap-4">

        {/* ── LEFT 3/5 ─────────────────────────────────────────────────────── */}
        <div className="col-span-3 space-y-4">

          {/* PRICE MATRIX */}
          <Section
            title={`Price Matrix — ${prices.length} Quote${prices.length!==1?'s':''}`}
            icon={DollarSign} iconCls="text-blue-500"
            action={<AddBtn onClick={()=>{ setEditPrice(null); setPriceModal(true); }} label="Add Quote" />}
          >
            {prices.length === 0 ? (
              <div className="text-center py-8">
                <DollarSign size={28} className="mx-auto text-slate-200 mb-2" />
                <p className="text-sm font-semibold text-slate-400">No quotes yet</p>
                <button onClick={()=>{ setEditPrice(null); setPriceModal(true); }}
                  className="mt-3 btn-primary text-xs">Add First Quote</button>
              </div>
            ) : (
              <>
                {/* Summary */}
                <div className="grid grid-cols-3 gap-2 mb-3">
                  {[
                    { label:'Best Price', val: formatCurrency(lowestPx), extra: lowestPx&&product.target_sell_price ? `${pct(product.target_sell_price-lowestPx,product.target_sell_price)}% margin`:'', cls:'border-green-200 bg-green-50 text-green-700' },
                    { label:'Average',    val: formatCurrency(avgPx),    extra:`${validPx.length} quotes`,   cls:'border-slate-200 bg-slate-50 text-slate-700' },
                    { label:'Target',     val: product.target_sell_price ? formatCurrency(product.target_sell_price,product.currency):'—', extra:'sell price', cls:'border-primary-200 bg-primary-50 text-primary-700' },
                  ].map(x => (
                    <div key={x.label} className={`rounded-lg border-2 p-2 text-center ${x.cls}`}>
                      <p className="text-xs font-bold uppercase tracking-wide opacity-60">{x.label}</p>
                      <p className="text-base font-bold mt-0.5">{x.val}</p>
                      {x.extra && <p className="text-xs opacity-70 font-medium">{x.extra}</p>}
                    </div>
                  ))}
                </div>

                {/* Table */}
                <div className="overflow-x-auto rounded-lg border border-slate-200">
                  <table className="w-full text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200">
                        {configs.length>0 && <th className="text-left px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Config</th>}
                        <th className="text-left px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Supplier / Agent</th>
                        <th className="text-right px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Qty</th>
                        <th className="text-right px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Price</th>
                        <th className="text-right px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Margin</th>
                        <th className="text-right px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">MOQ</th>
                        <th className="text-right px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Lead</th>
                        <th className="px-2 py-2 w-12"></th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {prices.map((p,i) => {
                        const m = product.target_sell_price && p.unit_price
                          ? parseFloat(pct(product.target_sell_price-p.unit_price, product.target_sell_price)) : null;
                        const isBest = p.unit_price === lowestPx;
                        const name   = p.source_type==='supplier'
                          ? p.supplier?.company_name||'Supplier'
                          : p.sourcing_agent?.name||p.sourcing_agent?.company_name||'Agent';
                        const expired = p.valid_until && new Date(p.valid_until)<new Date();
                        return (
                          <tr key={p.id||i} className={`group transition-colors ${isBest?'bg-green-50/40':'hover:bg-slate-50/60'} ${expired?'opacity-50':''}`}>
                            {configs.length>0 && <td className="px-3 py-2 font-semibold text-slate-600">{p.configuration?.label||'—'}</td>}
                            <td className="px-3 py-2">
                              <div className="font-semibold text-slate-800">{name}</div>
                              <div className="flex gap-1.5 mt-0.5 flex-wrap">
                                <span className={`text-xs px-1 py-0.5 rounded font-bold ${p.source_type==='supplier'?'bg-blue-50 text-blue-600':'bg-purple-50 text-purple-600'}`}>
                                  {p.source_type==='supplier'?'S':'A'}
                                </span>
                                {expired && <span className="text-xs text-red-500 font-semibold">Expired</span>}
                                {p.valid_until&&!expired && <span className="text-xs text-slate-400">valid {formatDate(p.valid_until)}</span>}
                                {p.notes && <span className="text-xs text-slate-400 italic truncate max-w-[120px]">{p.notes}</span>}
                              </div>
                            </td>
                            <td className="px-3 py-2 text-right text-slate-600 tabular-nums">{p.quantity?.toLocaleString()||'—'}</td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              <span className={`font-bold ${isBest?'text-green-700':'text-slate-800'}`}>
                                {p.unit_price!=null ? formatCurrency(p.unit_price,p.currency) : '—'}
                              </span>
                              {isBest && <span className="ml-1 text-xs bg-green-100 text-green-700 px-1 rounded font-bold">Best</span>}
                            </td>
                            <td className="px-3 py-2 text-right tabular-nums">
                              {m!==null ? (
                                <span className={`font-bold ${m>=30?'text-green-700':m>=15?'text-yellow-600':'text-red-500'}`}>{m.toFixed(1)}%</span>
                              ) : '—'}
                            </td>
                            <td className="px-3 py-2 text-right text-slate-500 tabular-nums">{p.moq?.toLocaleString()||'—'}</td>
                            <td className="px-3 py-2 text-right text-slate-500 tabular-nums">{p.lead_time_days ? `${p.lead_time_days}d` : '—'}</td>
                            <td className="px-2 py-2">
                              <RowActions onEdit={()=>openPriceEdit(p)} onDelete={()=>delPM.mutate(p.id)} deleting={delPM.isPending} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </>
            )}
          </Section>

          {/* SALE PRICES */}
          <Section
            title={`Sale Prices — ${sales.length} Entr${sales.length!==1?'ies':'y'}`}
            icon={Tag} iconCls="text-indigo-500"
            action={<AddBtn onClick={()=>{ setEditSale(null); setSaleModal(true); }} label="Add Price" />}
          >
            {sales.length === 0 ? (
              <div className="text-center py-6">
                <Tag size={24} className="mx-auto text-slate-200 mb-2" />
                <p className="text-sm font-semibold text-slate-400">No sale prices tracked</p>
                <button onClick={()=>{ setEditSale(null); setSaleModal(true); }} className="mt-3 btn-secondary text-xs">Add Sale Price</button>
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-200">
                      {configs.length>0 && <th className="text-left px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Config</th>}
                      <th className="text-left px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Type</th>
                      <th className="text-left px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Marketplace</th>
                      <th className="text-right px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Price</th>
                      <th className="text-right px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">vs Cost</th>
                      <th className="text-center px-3 py-2 font-bold text-slate-500 uppercase tracking-wide">Date</th>
                      <th className="px-2 py-2 w-12"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {sales.map((s,i) => {
                      const vsMargin = product.cost_price && s.sale_price
                        ? parseFloat(pct(s.sale_price-product.cost_price,s.sale_price)) : null;
                      return (
                        <tr key={s.id||i} className={`group transition-colors ${s.is_our_price?'bg-green-50/30':'hover:bg-slate-50/60'}`}>
                          {configs.length>0 && <td className="px-3 py-2 font-semibold text-slate-600">{s.configuration?.label||'—'}</td>}
                          <td className="px-3 py-2">
                            {s.is_our_price
                              ? <span className="font-bold text-green-700 text-xs bg-green-100 px-1.5 py-0.5 rounded-full">Ours</span>
                              : <span className="font-semibold text-slate-700">{s.competitor?.name||'Competitor'}</span>}
                          </td>
                          <td className="px-3 py-2">
                            <div className="flex items-center gap-1">
                              {s.marketplace ? <span className="font-semibold text-slate-600">{s.marketplace}</span> : <span className="text-slate-300">—</span>}
                              {s.url && <a href={s.url} target="_blank" rel="noreferrer" className="text-primary-400 hover:text-primary-600"><ExternalLink size={10}/></a>}
                            </div>
                          </td>
                          <td className="px-3 py-2 text-right font-bold text-slate-800 tabular-nums">{formatCurrency(s.sale_price,s.currency)}</td>
                          <td className="px-3 py-2 text-right tabular-nums">
                            {vsMargin!==null ? (
                              <span className={`font-bold ${vsMargin>=30?'text-green-700':vsMargin>=15?'text-yellow-600':'text-red-500'}`}>{vsMargin.toFixed(1)}%</span>
                            ) : '—'}
                          </td>
                          <td className="px-3 py-2 text-center text-slate-400">{s.date_checked ? formatDate(s.date_checked) : '—'}</td>
                          <td className="px-2 py-2">
                            <RowActions onEdit={()=>openSaleEdit(s)} onDelete={()=>delSP.mutate(s.id)} deleting={delSP.isPending} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Section>

          {/* ATTRIBUTES */}
          {attrValues.length > 0 && (
            <Section title={`Attributes — ${attrValues.length}`} icon={Layers} iconCls="text-violet-500" collapsible defaultOpen={false}>
              <div className="grid grid-cols-3 gap-2">
                {attrValues.map(v => {
                  const def = v.attribute;
                  if (!def) return null;
                  let val = '—';
                  if (def.attr_type==='boolean')     val = v.boolean_value ? '✅ Yes' : '❌ No';
                  else if (def.attr_type==='number')  val = v.number_value!=null ? `${v.number_value}${def.unit?' '+def.unit:''}` : '—';
                  else if (def.attr_type==='multi_select') val = (v.array_values||[]).join(', ')||'—';
                  else val = v.text_value||'—';
                  return (
                    <div key={v.id} className={`p-2.5 rounded-lg border ${def.is_variant_forming?'bg-amber-50 border-amber-200':'bg-slate-50 border-slate-200'}`}>
                      <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">{def.name}</p>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">{val}</p>
                    </div>
                  );
                })}
              </div>
            </Section>
          )}

          {/* DESCRIPTION */}
          {product.description && (
            <Section title="Description" collapsible defaultOpen={false}>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{product.description}</p>
            </Section>
          )}

          {/* TAGS */}
          {(product.product_tags?.length>0 || product.product_keywords?.length>0) && (
            <Section title="Tags & Keywords" icon={Tag} iconCls="text-pink-400" collapsible defaultOpen={false}>
              <div className="flex flex-wrap gap-2">
                {product.product_tags?.map(t => t.tag && (
                  <span key={t.tag.id} className="text-xs font-bold px-2.5 py-1 rounded-full border-2"
                    style={{ backgroundColor:t.tag.color+'20', color:t.tag.color, borderColor:t.tag.color+'60' }}>
                    {t.tag.name}
                  </span>
                ))}
                {product.product_keywords?.map(k => k.keyword && (
                  <span key={k.keyword.id} className="text-xs font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-600 border border-slate-200 font-mono">
                    {k.keyword.keyword}
                  </span>
                ))}
              </div>
            </Section>
          )}
        </div>

        {/* ── RIGHT 2/5 ─────────────────────────────────────────────────────── */}
        <div className="col-span-2 space-y-4">

          {/* PRODUCT INFO */}
          <Section title="Product Info" icon={Box}>
            {/* Supplier */}
            {product.supplier ? (
              <div className="mb-3 pb-3 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-2">Primary Supplier</p>
                <p className="font-bold text-slate-900 text-sm">{product.supplier.company_name}</p>
                {product.supplier.contact_person && <p className="text-xs text-slate-500 mt-0.5">{product.supplier.contact_person}</p>}
                <div className="flex flex-col gap-1 mt-2">
                  {product.supplier.country && (
                    <span className="flex items-center gap-1.5 text-xs text-slate-600 font-medium"><MapPin size={11}/>{[product.supplier.city,product.supplier.country].filter(Boolean).join(', ')}</span>
                  )}
                  {product.supplier.email && (
                    <a href={`mailto:${product.supplier.email}`} className="flex items-center gap-1.5 text-xs text-primary-600 hover:underline font-semibold"><Mail size={11}/>{product.supplier.email}</a>
                  )}
                  {product.supplier.phone && (
                    <span className="flex items-center gap-1.5 text-xs text-slate-600"><Phone size={11}/>{product.supplier.phone}</span>
                  )}
                  {product.supplier.rating && (
                    <div className="flex items-center gap-0.5 mt-1">
                      {Array.from({length:5},(_,i)=>(
                        <Star key={i} size={11} className={i<product.supplier.rating?'text-yellow-400 fill-yellow-400':'text-slate-200 fill-slate-200'} />
                      ))}
                      <span className="text-xs text-slate-400 ml-1">{product.supplier.rating}/5</span>
                    </div>
                  )}
                </div>
              </div>
            ) : (
              <div className="mb-3 pb-3 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide mb-1">Primary Supplier</p>
                <p className="text-xs text-slate-400">None assigned</p>
              </div>
            )}

            {/* Sourcing */}
            <div className="space-y-0">
              <KV label="Platform"   value={product.sourcing_platform?.name} />
              <KV label="MOQ"        value={product.moq ? `${product.moq.toLocaleString()} units` : null} />
              <KV label="Lead Time"  value={product.lead_time_days ? `${product.lead_time_days} days` : null} />
              <KV label="Origin"     value={product.origin_country} />
              <KV label="HS Code"    value={product.hs_code} mono />
              <KV label="Currency"   value={product.currency} />
              <KV label="Weight"     value={product.weight ? `${product.weight} kg` : null} />
              <KV label="Dimensions" value={product.dimensions} />
              {product.msrp && <KV label="MSRP" value={formatCurrency(product.msrp,product.currency)} />}
            </div>
            {product.sourcing_platform?.website && (
              <a href={product.sourcing_platform.website} target="_blank" rel="noreferrer"
                className="mt-2 flex items-center gap-1 text-xs text-primary-600 hover:underline font-semibold">
                <ExternalLink size={11}/>Platform website
              </a>
            )}
          </Section>

          {/* LOGISTICS */}
          <Section
            title={`Logistics — ${logistics.length} Quote${logistics.length!==1?'s':''}`}
            icon={Truck} iconCls="text-teal-500"
            action={<AddBtn onClick={()=>{ setEditLogistics(null); setLogisticsModal(true); }} label="Add Quote" />}
          >
            {logistics.length === 0 ? (
              <div className="text-center py-5">
                <Truck size={22} className="mx-auto text-slate-200 mb-1.5" />
                <p className="text-xs font-semibold text-slate-400">No logistics quotes</p>
                <button onClick={()=>{ setEditLogistics(null); setLogisticsModal(true); }} className="mt-2 btn-secondary text-xs">Add Quote</button>
              </div>
            ) : (
              <div className="space-y-2">
                {logistics.map((q,i) => {
                  const co = q.logistics_company || logisticsCos.find(l=>l.id===q.logistics_company_id);
                  const estCost = q.price_per_kg && product.weight ? (q.price_per_kg * product.weight).toFixed(2) : null;
                  const expired = q.valid_until && new Date(q.valid_until)<new Date();
                  return (
                    <div key={q.id||i} className={`rounded-lg border-2 border-slate-200 p-3 group relative transition-colors ${expired?'opacity-50 bg-slate-50':'bg-white hover:border-slate-300'}`}>
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-800">{co?.name||'Logistics Company'}</p>
                          {co?.country && <p className="text-xs text-slate-400">{co.country}</p>}
                        </div>
                        <div className="flex items-center gap-1 flex-shrink-0">
                          {q.service_type && <span className="text-xs font-bold px-1.5 py-0.5 bg-teal-50 text-teal-600 rounded capitalize">{q.service_type}</span>}
                          {q.incoterm    && <span className="text-xs font-bold px-1.5 py-0.5 bg-slate-100 text-slate-500 rounded">{q.incoterm}</span>}
                          <RowActions onEdit={()=>openLqEdit(q)} onDelete={()=>delLQ.mutate(q.id)} deleting={delLQ.isPending} />
                        </div>
                      </div>
                      <div className="grid grid-cols-2 gap-x-3 gap-y-0.5 mt-2 text-xs text-slate-600">
                        {q.price_per_kg  !=null && <span><span className="text-slate-400">Per KG:</span> {q.currency||'USD'} {q.price_per_kg}</span>}
                        {q.price_per_cbm !=null && <span><span className="text-slate-400">Per CBM:</span> {q.currency||'USD'} {q.price_per_cbm}</span>}
                        {q.min_charge    !=null && <span><span className="text-slate-400">Min:</span> {q.currency||'USD'} {q.min_charge}</span>}
                        {q.transit_time_days   && <span className="flex items-center gap-1"><Clock size={9}/>{q.transit_time_days}d transit</span>}
                      </div>
                      {estCost && (
                        <div className="mt-1.5 pt-1.5 border-t border-slate-100 flex justify-between items-center">
                          <span className="text-xs text-slate-400">Est. per unit ({product.weight}kg)</span>
                          <span className="text-xs font-bold text-teal-700">{q.currency||'USD'} {estCost}</span>
                        </div>
                      )}
                      {q.valid_until && <p className={`text-xs mt-0.5 font-medium ${expired?'text-red-500':'text-slate-400'}`}>{expired?'⚠ Expired':`Valid ${formatDate(q.valid_until)}`}</p>}
                      {q.notes && <p className="text-xs text-slate-400 italic mt-0.5">{q.notes}</p>}
                    </div>
                  );
                })}
              </div>
            )}
          </Section>

          {/* PACKAGING */}
          <Section
            title="Packaging"
            icon={Package} iconCls="text-orange-500"
            action={<button onClick={()=>setPkgModal(true)} className="flex items-center gap-1 px-2.5 py-1 bg-orange-50 text-orange-700 hover:bg-orange-100 font-bold text-xs rounded-lg border border-orange-200 transition-colors"><Pencil size={11}/>{packaging?.package_type?'Edit':'Set up'}</button>}
          >
            {packaging?.package_type ? (
              <div className="space-y-0">
                <KV label="Type"         value={packaging.package_type} />
                <KV label="Material"     value={packaging.package_material} />
                <KV label="Inner Box"    value={packaging.inner_box_qty ? `${packaging.inner_box_qty} units` : null} />
                <KV label="Master Ctn"   value={packaging.master_carton_qty ? `${packaging.master_carton_qty} units` : null} />
                <KV label="Carton Dims"  value={packaging.carton_length_cm ? `${packaging.carton_length_cm}×${packaging.carton_width_cm}×${packaging.carton_height_cm} cm` : null} />
                <KV label="CBM"          value={packaging.cbm} />
                <KV label="Gross Wt."    value={packaging.gross_weight_kg ? `${packaging.gross_weight_kg} kg` : null} />
                <KV label="Net Wt."      value={packaging.net_weight_kg ? `${packaging.net_weight_kg} kg` : null} />
                <KV label="Barcode"      value={packaging.barcode} mono />
                {(packaging.fragile||packaging.hazmat||packaging.battery_included||packaging.ce_certified||packaging.rohs_certified) && (
                  <div className="flex flex-wrap gap-1 pt-2 mt-1 border-t border-slate-100">
                    {packaging.fragile           && <span className="text-xs font-bold px-2 py-0.5 bg-red-50 text-red-600 rounded-full border border-red-200">⚠️ Fragile</span>}
                    {packaging.hazmat            && <span className="text-xs font-bold px-2 py-0.5 bg-orange-50 text-orange-600 rounded-full border border-orange-200">☢️ Hazmat</span>}
                    {packaging.battery_included  && <span className="text-xs font-bold px-2 py-0.5 bg-yellow-50 text-yellow-600 rounded-full border border-yellow-200">🔋 Battery</span>}
                    {packaging.ce_certified      && <span className="text-xs font-bold px-2 py-0.5 bg-green-50 text-green-600 rounded-full border border-green-200">✅ CE</span>}
                    {packaging.rohs_certified    && <span className="text-xs font-bold px-2 py-0.5 bg-blue-50 text-blue-600 rounded-full border border-blue-200">✅ RoHS</span>}
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-5">
                <Package size={22} className="mx-auto text-slate-200 mb-1.5" />
                <p className="text-xs font-semibold text-slate-400">No packaging details</p>
                <button onClick={()=>setPkgModal(true)} className="mt-2 btn-secondary text-xs">Set up Packaging</button>
              </div>
            )}
          </Section>

          {/* NOTES */}
          {product.notes && (
            <Section title="Internal Notes" icon={Lightbulb} iconCls="text-yellow-500" collapsible defaultOpen={false}>
              <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">{product.notes}</p>
            </Section>
          )}

          {/* META */}
          <Section title="Record Info" collapsible defaultOpen={false}>
            <div className="space-y-0">
              <KV label="Created" value={formatDate(product.created_at)} />
              <KV label="Updated" value={formatDate(product.updated_at)} />
              <KV label="Status"  value={product.status} />
            </div>
          </Section>
        </div>
      </div>

      {/* ── MODALS ─────────────────────────────────────────────────────────── */}
      {priceModal && (
        <PriceModal
          onClose={()=>{ setPriceModal(false); setEditPrice(null); }}
          onSave={handlePriceSave}
          loading={addPM.isPending || updPM.isPending}
          suppliers={suppliers} agents={agents} configs={configs}
          currency={product.currency}
          initial={editPrice}
        />
      )}
      {saleModal && (
        <SaleModal
          onClose={()=>{ setSaleModal(false); setEditSale(null); }}
          onSave={handleSaleSave}
          loading={addSP.isPending || updSP.isPending}
          configs={configs} competitors={allComps}
          currency={product.currency}
          initial={editSale}
        />
      )}
      {logisticsModal && (
        <LogisticsModal
          onClose={()=>{ setLogisticsModal(false); setEditLogistics(null); }}
          onSave={handleLqSave}
          loading={addLQ.isPending || updLQ.isPending}
          logisticsCos={logisticsCos}
          currency={product.currency}
          initial={editLogistics}
        />
      )}
      {pkgModal && (
        <PackagingModal
          onClose={()=>setPkgModal(false)}
          onSave={pkg=>savePkg.mutate(pkg)}
          loading={savePkg.isPending}
          initial={packaging}
        />
      )}
    </div>
  );
}
