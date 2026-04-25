import { useState, useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Save, TrendingUp } from 'lucide-react';
import {
  getProduct, saveProductV2,
  categoriesApi, brandsApi, tagsApi, keywordsApi, platformsApi,
  getSuppliers,
} from '../../lib/api';
import Input, { Textarea, Select } from '../../components/ui/Input';
import SearchSelect from '../../components/ui/SearchSelect';
import MultiSelect from '../../components/ui/MultiSelect';
import ImageUpload from '../../components/ui/ImageUpload';
import { useToast } from '../../components/ui/Toast';
import Spinner from '../../components/ui/Spinner';
import { CURRENCIES, COUNTRIES } from '../../lib/utils';

const BLANK = {
  name: '', sku: '', description: '',
  category_id: '', brand_id: '', supplier_id: '', sourcing_platform_id: '',
  cost_price: '', target_sell_price: '', msrp: '', currency: 'USD',
  moq: '', lead_time_days: '', weight: '', dimensions: '',
  hs_code: '', origin_country: '',
  status: 'sourcing', potentiality_score: '', notes: '', images: [],
};

const BLANK_COMP = {
  competitor_id: '', competitor_price: '', currency: 'USD',
  marketplace: '', url: '', date_checked: new Date().toISOString().split('T')[0], notes: '',
};

function Card({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-slate-200 shadow-sm">
      {title && (
        <div className="px-5 pt-5 pb-1">
          <p className="text-xs font-bold text-slate-400 uppercase tracking-widest">{title}</p>
        </div>
      )}
      <div className="p-5 space-y-4">{children}</div>
    </div>
  );
}

export default function ProductFormPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const toast = useToast();
  const isEdit = Boolean(id);

  const [form, setForm]                     = useState(BLANK);
  const [tagIds, setTagIds]                 = useState([]);
  const [keywordIds, setKeywordIds]         = useState([]);
  const [competitorPrices, setCompetitorPrices] = useState([]); // preserved on edit

  // ── Queries ────────────────────────────────────────────────────────────────
  const { data: existing, isLoading } = useQuery({
    queryKey: ['product', id], queryFn: () => getProduct(id), enabled: isEdit,
  });
  const { data: categories = [] } = useQuery({ queryKey: ['categories'],      queryFn: categoriesApi.getAll });
  const { data: brands = [] }     = useQuery({ queryKey: ['brands'],          queryFn: brandsApi.getAll });
  const { data: tags = [] }       = useQuery({ queryKey: ['tags'],            queryFn: tagsApi.getAll });
  const { data: keywords = [] }   = useQuery({ queryKey: ['keywords'],        queryFn: keywordsApi.getAll });
  const { data: platforms = [] }  = useQuery({ queryKey: ['platforms'],       queryFn: platformsApi.getAll });
  const { data: suppliers = [] }  = useQuery({ queryKey: ['suppliers', ''],   queryFn: () => getSuppliers() });

  // ── Populate on edit ───────────────────────────────────────────────────────
  useEffect(() => {
    if (!existing) return;
    const { product_tags, product_keywords, product_competitors,
            category, brand, supplier, sourcing_platform, ...fields } = existing;
    setForm({
      ...BLANK, ...fields,
      cost_price:        fields.cost_price        ?? '',
      target_sell_price: fields.target_sell_price ?? '',
      msrp:              fields.msrp              ?? '',
      moq:               fields.moq               ?? '',
      lead_time_days:    fields.lead_time_days     ?? '',
      weight:            fields.weight             ?? '',
      potentiality_score: fields.potentiality_score ?? '',
      images: fields.images || [],
    });
    setTagIds((product_tags     || []).map(t => t.tag?.id).filter(Boolean));
    setKeywordIds((product_keywords || []).map(k => k.keyword?.id).filter(Boolean));
    setCompetitorPrices((product_competitors || []).map(c => ({
      ...BLANK_COMP,
      competitor_id: c.competitor_id, competitor_price: c.competitor_price ?? '',
      currency: c.currency || 'USD', marketplace: c.marketplace || '',
      url: c.url || '', date_checked: c.date_checked || new Date().toISOString().split('T')[0],
      notes: c.notes || '',
    })));
  }, [existing]);

  // ── Save ───────────────────────────────────────────────────────────────────
  const save = useMutation({
    mutationFn: () => {
      const product = {
        ...form, id: isEdit ? id : undefined,
        cost_price:         form.cost_price         !== '' ? parseFloat(form.cost_price)         : null,
        target_sell_price:  form.target_sell_price  !== '' ? parseFloat(form.target_sell_price)  : null,
        msrp:               form.msrp               !== '' ? parseFloat(form.msrp)               : null,
        moq:                form.moq                !== '' ? parseInt(form.moq)                  : null,
        lead_time_days:     form.lead_time_days     !== '' ? parseInt(form.lead_time_days)        : null,
        weight:             form.weight             !== '' ? parseFloat(form.weight)              : null,
        potentiality_score: form.potentiality_score !== '' ? parseInt(form.potentiality_score)   : null,
        category_id:           form.category_id           || null,
        brand_id:              form.brand_id              || null,
        supplier_id:           form.supplier_id           || null,
        sourcing_platform_id:  form.sourcing_platform_id  || null,
        images: form.images || [],
      };
      return saveProductV2({
        product, tagIds, keywordIds,
        competitorPrices: competitorPrices
          .filter(c => c.competitor_id)
          .map(c => ({ ...c, competitor_price: c.competitor_price ? parseFloat(c.competitor_price) : null })),
        // price matrix / sale prices / logistics / packaging — managed from detail page
      });
    },
    onSuccess: (data) => {
      qc.invalidateQueries({ queryKey: ['products'] });
      qc.invalidateQueries({ queryKey: ['product', id] });
      toast({ message: isEdit ? 'Product updated' : 'Product created', type: 'success' });
      navigate(`/products/${data.id}`);
    },
    onError: (e) => toast({ message: e.message || 'Save failed', type: 'error' }),
  });

  const f = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }));

  const margin = form.cost_price && form.target_sell_price
    ? ((form.target_sell_price - form.cost_price) / form.target_sell_price * 100).toFixed(1)
    : null;

  // ── Option arrays ──────────────────────────────────────────────────────────
  const categoryOpts = [{ value: '', label: 'Select category…' },   ...categories.map(c => ({ value: c.id, label: c.name }))];
  const brandOpts    = [{ value: '', label: 'OEM / No brand' },      ...brands.map(b => ({ value: b.id, label: b.name }))];
  const supplierOpts = [{ value: '', label: 'Select supplier…' },    ...suppliers.map(s => ({ value: s.id, label: `${s.company_name}${s.country ? ` · ${s.country}` : ''}` }))];
  const platformOpts = [{ value: '', label: 'Select platform…' },    ...platforms.map(p => ({ value: p.id, label: p.name }))];
  const currencyOpts = CURRENCIES.map(c => ({ value: c, label: c }));
  const countryOpts  = [{ value: '', label: 'Select country…' },     ...COUNTRIES.map(c => ({ value: c, label: c }))];
  const statusOpts   = [
    { value: 'sourcing',      label: 'Sourcing' },
    { value: 'sampling',      label: 'Sampling' },
    { value: 'active',        label: 'Active' },
    { value: 'inactive',      label: 'Inactive' },
    { value: 'discontinued',  label: 'Discontinued' },
  ];
  const tagOpts = tags.map(t => ({ value: t.id, label: t.name, color: t.color }));
  const kwOpts  = keywords.map(k => ({ value: k.id, label: k.keyword }));

  const selectedSupplier = suppliers.find(s => s.id === form.supplier_id);

  if (isEdit && isLoading) return (
    <div className="flex items-center justify-center py-24"><Spinner size="lg" /></div>
  );

  return (
    <div className="max-w-3xl mx-auto pb-20 space-y-5">

      {/* ── Top bar ─────────────────────────────────────────────────────────── */}
      <div className="flex items-center justify-between pt-1">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate(-1)} className="btn-ghost p-2 rounded-xl">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h1 className="text-xl font-bold text-slate-900">
              {isEdit ? 'Edit Product' : 'New Product'}
            </h1>
            {isEdit && existing && (
              <p className="text-sm text-slate-400 font-medium mt-0.5 truncate max-w-xs">{existing.name}</p>
            )}
          </div>
        </div>
        <div className="flex gap-2">
          <button className="btn-secondary text-sm" onClick={() => navigate(-1)}>Cancel</button>
          <button
            className="btn-primary text-sm flex items-center gap-2"
            onClick={() => save.mutate()}
            disabled={save.isPending || !form.name.trim()}
          >
            <Save size={14} />
            {save.isPending ? 'Saving…' : isEdit ? 'Update' : 'Create Product'}
          </button>
        </div>
      </div>

      {/* ── Photos ──────────────────────────────────────────────────────────── */}
      <Card title="Photos">
        <ImageUpload
          value={form.images}
          onChange={imgs => setForm(p => ({ ...p, images: imgs }))}
        />
      </Card>

      {/* ── Identity ────────────────────────────────────────────────────────── */}
      <Card title="Product Identity">
        <div className="grid grid-cols-3 gap-4">
          <div className="col-span-2">
            <Input
              label="Product Name"
              value={form.name}
              onChange={f('name')}
              required
              placeholder="e.g. LED Panel Light 38W/48W"
            />
          </div>
          <Input label="SKU / Code" value={form.sku} onChange={f('sku')} placeholder="LPL-001" />
        </div>
        <div className="grid grid-cols-3 gap-4">
          <SearchSelect label="Category"  options={categoryOpts} value={form.category_id}  onChange={f('category_id')} />
          <SearchSelect label="Brand"     options={brandOpts}    value={form.brand_id}      onChange={f('brand_id')} />
          <SearchSelect label="Status"    options={statusOpts}   value={form.status}        onChange={f('status')} clearable={false} />
        </div>
        <Textarea
          label="Description"
          value={form.description}
          onChange={f('description')}
          rows={3}
          placeholder="Key features, specifications, use cases…"
        />
      </Card>

      {/* ── Base Pricing ────────────────────────────────────────────────────── */}
      <Card title="Base Pricing">
        <div className="grid grid-cols-4 gap-4">
          <SearchSelect label="Currency"         options={currencyOpts} value={form.currency}          onChange={f('currency')} clearable={false} />
          <Input label="Cost Price"              type="number" step="0.01" value={form.cost_price}          onChange={f('cost_price')}         placeholder="0.00" prefix={form.currency} />
          <Input label="Target Sell Price"       type="number" step="0.01" value={form.target_sell_price}   onChange={f('target_sell_price')}  placeholder="0.00" prefix={form.currency} />
          <Input label="MSRP"                    type="number" step="0.01" value={form.msrp}                onChange={f('msrp')}               placeholder="0.00" prefix={form.currency} />
        </div>
        {form.cost_price && form.target_sell_price && (
          <div className="grid grid-cols-3 divide-x divide-slate-200 bg-slate-50 rounded-xl border border-slate-200 overflow-hidden">
            {[
              { label: 'Cost',          val: parseFloat(form.cost_price),                                                        color: 'text-slate-700' },
              { label: 'Target',        val: parseFloat(form.target_sell_price),                                                 color: 'text-green-700' },
              { label: `Profit ${margin}%`, val: parseFloat(form.target_sell_price) - parseFloat(form.cost_price),              color: 'text-primary-700' },
            ].map(x => (
              <div key={x.label} className="text-center py-4 px-3">
                <p className="text-xs font-bold text-slate-400 uppercase tracking-wide">{x.label}</p>
                <p className={`text-xl font-bold mt-0.5 ${x.color}`}>{form.currency} {x.val.toFixed(2)}</p>
              </div>
            ))}
          </div>
        )}
        <p className="text-xs text-slate-400 font-medium -mt-1">
          Price Matrix, Sale Prices and Logistics quotes are added from the product detail page after creating.
        </p>
      </Card>

      {/* ── Sourcing ────────────────────────────────────────────────────────── */}
      <Card title="Sourcing">
        <div className="grid grid-cols-2 gap-4">
          <SearchSelect label="Primary Supplier"  options={supplierOpts} value={form.supplier_id}          onChange={f('supplier_id')} />
          <SearchSelect label="Sourcing Platform" options={platformOpts} value={form.sourcing_platform_id} onChange={f('sourcing_platform_id')} />
        </div>
        {selectedSupplier && (
          <div className="bg-blue-50 rounded-xl px-4 py-3 border border-blue-200 grid grid-cols-3 gap-x-4 gap-y-1 text-sm">
            {[
              ['Company',  selectedSupplier.company_name],
              selectedSupplier.contact_person ? ['Contact', selectedSupplier.contact_person] : null,
              selectedSupplier.country        ? ['Country', selectedSupplier.country]        : null,
              selectedSupplier.email          ? ['Email',   selectedSupplier.email]          : null,
              selectedSupplier.payment_terms  ? ['Terms',   selectedSupplier.payment_terms]  : null,
            ].filter(Boolean).map(([k, v]) => (
              <div key={k}><span className="text-slate-500 font-medium">{k}: </span><b className="text-slate-800">{v}</b></div>
            ))}
          </div>
        )}
        <div className="grid grid-cols-4 gap-4">
          <Input label="MOQ (units)"       type="number" value={form.moq}           onChange={f('moq')}           placeholder="100" />
          <Input label="Lead Time (days)"  type="number" value={form.lead_time_days} onChange={f('lead_time_days')} placeholder="30" />
          <Input label="Weight (kg)"       type="number" step="0.001" value={form.weight} onChange={f('weight')} placeholder="0.500" />
          <Input label="Dimensions (cm)"   value={form.dimensions}  onChange={f('dimensions')}  placeholder="L×W×H" />
        </div>
        <div className="grid grid-cols-2 gap-4">
          <Input label="HS Code" value={form.hs_code} onChange={f('hs_code')} placeholder="8518.30" hint="Harmonized tariff code" />
          <SearchSelect label="Origin Country" options={countryOpts} value={form.origin_country} onChange={f('origin_country')} />
        </div>
      </Card>

      {/* ── Score & Notes ───────────────────────────────────────────────────── */}
      <Card title="Research Notes & Score">
        <div className="grid grid-cols-2 gap-6 items-start">
          <div>
            <label className="block text-sm font-bold text-slate-700 mb-2">
              Potentiality Score&nbsp;
              <span className="font-normal text-slate-400 text-xs">(1–10)</span>
            </label>
            <div className="flex items-center gap-4">
              <input
                type="range" min="1" max="10"
                value={form.potentiality_score || 5}
                onChange={e => setForm(p => ({ ...p, potentiality_score: e.target.value }))}
                className="flex-1 accent-primary-600"
              />
              <span className={`text-2xl font-bold w-8 text-center tabular-nums ${
                form.potentiality_score >= 8 ? 'text-green-600'
                : form.potentiality_score >= 5 ? 'text-yellow-500'
                : form.potentiality_score ? 'text-red-500' : 'text-slate-300'
              }`}>
                {form.potentiality_score || '—'}
              </span>
            </div>
          </div>
        </div>
        <Textarea
          label="Internal Notes"
          value={form.notes}
          onChange={f('notes')}
          rows={3}
          placeholder="Research notes, sourcing observations, action items…"
        />
      </Card>

      {/* ── Tags & Keywords ─────────────────────────────────────────────────── */}
      <Card title="Tags & Keywords">
        <div className="grid grid-cols-2 gap-4">
          <MultiSelect label="Tags"     options={tagOpts} value={tagIds}     onChange={setTagIds}     placeholder="Select tags…"     colored />
          <MultiSelect label="Keywords" options={kwOpts}  value={keywordIds} onChange={setKeywordIds} placeholder="Select keywords…" />
        </div>
      </Card>

      {/* ── Save footer ─────────────────────────────────────────────────────── */}
      <div className="flex justify-end gap-3">
        <button className="btn-secondary" onClick={() => navigate(-1)}>Cancel</button>
        <button
          className="btn-primary flex items-center gap-2"
          onClick={() => save.mutate()}
          disabled={save.isPending || !form.name.trim()}
        >
          <Save size={15} />
          {save.isPending ? 'Saving…' : isEdit ? 'Update Product' : 'Create Product'}
        </button>
      </div>
    </div>
  );
}
