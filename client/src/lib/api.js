import { supabase } from './supabase';

export const fetchAnalytics = async () => {
  const [products, suppliers, competitors, categories] = await Promise.all([
    supabase.from('products').select('id, status, cost_price, target_sell_price, potentiality_score, created_at'),
    supabase.from('suppliers').select('id, status, country, rating'),
    supabase.from('competitors').select('id'),
    supabase.from('categories').select('id'),
  ]);

  const productRows = products.data || [];
  const supplierRows = suppliers.data || [];

  const byStatus = productRows.reduce((acc, p) => {
    acc[p.status] = (acc[p.status] || 0) + 1; return acc;
  }, {});

  const scored = productRows.filter(p => p.potentiality_score);
  const avgScore = scored.length
    ? (scored.reduce((s, p) => s + p.potentiality_score, 0) / scored.length).toFixed(1)
    : 0;

  const margined = productRows.filter(p => p.cost_price && p.target_sell_price);
  const avgMargin = margined.length
    ? (margined.reduce((s, p) => s + (p.target_sell_price - p.cost_price) / p.target_sell_price * 100, 0) / margined.length).toFixed(1)
    : 0;

  const suppliersByCountry = supplierRows.reduce((acc, s) => {
    if (s.country) acc[s.country] = (acc[s.country] || 0) + 1; return acc;
  }, {});
  const topCountries = Object.entries(suppliersByCountry)
    .sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([country, count]) => ({ country, count }));

  const now = new Date();
  const monthlyProductAdditions = Array.from({ length: 6 }, (_, i) => {
    const d = new Date(now.getFullYear(), now.getMonth() - (5 - i), 1);
    const label = d.toLocaleString('default', { month: 'short' });
    const count = productRows.filter(p => {
      const c = new Date(p.created_at);
      return c.getMonth() === d.getMonth() && c.getFullYear() === d.getFullYear();
    }).length;
    return { label, count };
  });

  return {
    totals: {
      products: productRows.length,
      suppliers: supplierRows.length,
      competitors: (competitors.data || []).length,
      categories: (categories.data || []).length,
    },
    productsByStatus: byStatus,
    avgPotentialityScore: parseFloat(avgScore),
    avgMarginPercent: parseFloat(avgMargin),
    topSupplierCountries: topCountries,
    monthlyProductAdditions,
    supplierRatingDist: [1, 2, 3, 4, 5].map(r => ({
      rating: r,
      count: supplierRows.filter(s => s.rating === r).length,
    })),
  };
};

// ── Products ─────────────────────────────────────────────────────────────────
export const getProducts = async (filters = {}) => {
  let q = supabase.from('products').select(`
    *,
    category:categories(id, name),
    brand:brands(id, name),
    supplier:suppliers(id, company_name, country, logo),
    sourcing_platform:sourcing_platforms(id, name),
    product_tags(tag:tags(id, name, color)),
    product_competitors(*, competitor:competitors(id, name, website)),
    product_price_entries(id, unit_price, currency, moq),
    product_sale_prices(id, sale_price, currency, marketplace),
    product_logistics_quotes(id, flat_price, min_charge, currency, service_type)
  `).order('created_at', { ascending: false });

  if (filters.status) q = q.eq('status', filters.status);
  if (filters.category_id) q = q.eq('category_id', filters.category_id);
  if (filters.supplier_id) q = q.eq('supplier_id', filters.supplier_id);
  if (filters.search) q = q.ilike('name', `%${filters.search}%`);

  const { data, error } = await q;
  if (error) throw error;
  return data;
};

export const getProduct = async (id) => {
  const { data, error } = await supabase.from('products').select(`
    *,
    category:categories(id, name),
    brand:brands(id, name),
    supplier:suppliers(id, company_name, city, country, contact_person, email, phone),
    sourcing_platform:sourcing_platforms(id, name, website),
    product_tags(tag:tags(id, name, color)),
    product_keywords(keyword:keywords(id, keyword)),
    product_competitors(*, competitor:competitors(id, name, website, marketplace))
  `).eq('id', id).single();
  if (error) throw error;
  return data;
};

export const upsertProduct = async (product, tagIds = [], keywordIds = [], competitorPrices = []) => {
  const { id, product_tags, product_keywords, product_competitors, category, brand, supplier, sourcing_platform, ...rawFields } = product;

  // Coerce empty strings on unique/UUID/numeric columns to null
  const fields = {
    ...rawFields,
    sku:                  rawFields.sku?.trim()             || null,
    category_id:          rawFields.category_id             || null,
    brand_id:             rawFields.brand_id                || null,
    supplier_id:          rawFields.supplier_id             || null,
    sourcing_platform_id: rawFields.sourcing_platform_id    || null,
    origin_country:       rawFields.origin_country          || null,
    hs_code:              rawFields.hs_code?.trim()         || null,
  };

  let result;
  if (id) {
    const { data, error } = await supabase.from('products').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    result = data;
  } else {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase.from('products').insert({ ...fields, created_by: user?.id }).select().single();
    if (error) throw new Error(error.message);
    result = data;
  }

  const pid = result.id;

  // Sync tags
  await supabase.from('product_tags').delete().eq('product_id', pid);
  if (tagIds.length) await supabase.from('product_tags').insert(tagIds.map(t => ({ product_id: pid, tag_id: t })));

  // Sync keywords
  await supabase.from('product_keywords').delete().eq('product_id', pid);
  if (keywordIds.length) await supabase.from('product_keywords').insert(keywordIds.map(k => ({ product_id: pid, keyword_id: k })));

  // Sync competitors
  await supabase.from('product_competitors').delete().eq('product_id', pid);
  if (competitorPrices.length) {
    await supabase.from('product_competitors').insert(
      competitorPrices.filter(c => c.competitor_id).map(c => ({ ...c, product_id: pid }))
    );
  }

  return result;
};

export const deleteProduct = async (id) => {
  const { error } = await supabase.from('products').delete().eq('id', id);
  if (error) throw error;
};

// ── Suppliers ─────────────────────────────────────────────────────────────────
export const getSuppliers = async (filters = {}) => {
  let q = supabase.from('suppliers').select(`*, sourcing_platform:sourcing_platforms(id, name), supplier_tags(tag:tags(id, name, color))`).order('created_at', { ascending: false });
  if (filters.status) q = q.eq('status', filters.status);
  if (filters.search) q = q.ilike('company_name', `%${filters.search}%`);
  const { data, error } = await q;
  if (error) throw error;
  return data;
};

export const upsertSupplier = async (supplier, tagIds = []) => {
  const { id, supplier_tags, sourcing_platform, ...rawFields } = supplier;
  // Coerce empty strings on UUID / numeric columns to null
  const fields = {
    ...rawFields,
    sourcing_platform_id: rawFields.sourcing_platform_id || null,
    lead_time_days: rawFields.lead_time_days != null && rawFields.lead_time_days !== '' ? parseInt(rawFields.lead_time_days) : null,
    moq: rawFields.moq != null && rawFields.moq !== '' ? parseInt(rawFields.moq) : null,
    rating: rawFields.rating != null && rawFields.rating !== '' ? parseInt(rawFields.rating) : null,
  };
  let result;
  if (id) {
    const { data, error } = await supabase.from('suppliers').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', id).select().single();
    if (error) throw new Error(error.message);
    result = data;
  } else {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase.from('suppliers').insert({ ...fields, created_by: user?.id }).select().single();
    if (error) throw new Error(error.message);
    result = data;
  }
  const sid = result.id;
  await supabase.from('supplier_tags').delete().eq('supplier_id', sid);
  if (tagIds.length) await supabase.from('supplier_tags').insert(tagIds.map(t => ({ supplier_id: sid, tag_id: t })));
  return result;
};

export const deleteSupplier = async (id) => {
  const { error } = await supabase.from('suppliers').delete().eq('id', id);
  if (error) throw error;
};

// ── Reference Data ────────────────────────────────────────────────────────────
const crudFor = (table) => ({
  getAll: async () => { const { data, error } = await supabase.from(table).select('*').order('created_at', { ascending: false }); if (error) throw error; return data; },
  upsert: async (row) => {
    const { id, ...fields } = row;
    const { data, error } = id
      ? await supabase.from(table).update(fields).eq('id', id).select().single()
      : await supabase.from(table).insert(fields).select().single();
    if (error) throw error;
    return data;
  },
  delete: async (id) => { const { error } = await supabase.from(table).delete().eq('id', id); if (error) throw error; },
});

export const categoriesApi = crudFor('categories');
export const brandsApi = crudFor('brands');
export const tagsApi = crudFor('tags');
export const keywordsApi = crudFor('keywords');
export const platformsApi = crudFor('sourcing_platforms');
export const competitorsApi = crudFor('competitors');

// ── Logistics Companies ───────────────────────────────────────────────────────
export const getLogisticsCompanies = async (filters = {}) => {
  let q = supabase.from('logistics_companies').select('*').order('created_at', { ascending: false });
  if (filters.status) q = q.eq('status', filters.status);
  if (filters.search) q = q.ilike('name', `%${filters.search}%`);
  const { data, error } = await q;
  if (error) throw error;
  return data;
};

export const upsertLogisticsCompany = async (company) => {
  const { id, ...fields } = company;
  let result;
  if (id) {
    const { data, error } = await supabase.from('logistics_companies').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', id).select().single();
    if (error) throw error;
    result = data;
  } else {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase.from('logistics_companies').insert({ ...fields, created_by: user?.id }).select().single();
    if (error) throw error;
    result = data;
  }
  return result;
};

export const deleteLogisticsCompany = async (id) => {
  const { error } = await supabase.from('logistics_companies').delete().eq('id', id);
  if (error) throw error;
};

// ── Sourcing Agents ───────────────────────────────────────────────────────────
export const getSourcingAgents = async (filters = {}) => {
  let q = supabase.from('sourcing_agents')
    .select('*, sourcing_agent_tags(tag:tags(id,name,color))')
    .order('created_at', { ascending: false });
  if (filters.status) q = q.eq('status', filters.status);
  if (filters.search) q = q.ilike('name', `%${filters.search}%`);
  const { data, error } = await q;
  if (error) throw error;
  return data;
};

export const upsertSourcingAgent = async (agent, tagIds = []) => {
  const { id, sourcing_agent_tags, ...fields } = agent;
  let result;
  if (id) {
    const { data, error } = await supabase.from('sourcing_agents').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', id).select().single();
    if (error) throw error;
    result = data;
  } else {
    const { data: { user } } = await supabase.auth.getUser();
    const { data, error } = await supabase.from('sourcing_agents').insert({ ...fields, created_by: user?.id }).select().single();
    if (error) throw error;
    result = data;
  }
  const aid = result.id;
  await supabase.from('sourcing_agent_tags').delete().eq('agent_id', aid);
  if (tagIds.length) await supabase.from('sourcing_agent_tags').insert(tagIds.map(t => ({ agent_id: aid, tag_id: t })));
  return result;
};

export const deleteSourcingAgent = async (id) => {
  const { error } = await supabase.from('sourcing_agents').delete().eq('id', id);
  if (error) throw error;
};

// ── Product Configurations ────────────────────────────────────────────────────
export const getProductConfigurations = async (productId) => {
  const { data, error } = await supabase.from('product_configurations')
    .select('*').eq('product_id', productId).order('sort_order');
  if (error) throw error;
  return data;
};

export const syncProductConfigurations = async (productId, configs) => {
  await supabase.from('product_configurations').delete().eq('product_id', productId);
  if (!configs.length) return [];
  const { data, error } = await supabase.from('product_configurations')
    .insert(configs.map((c, i) => ({ ...c, product_id: productId, sort_order: i })))
    .select();
  if (error) throw error;
  return data;
};

// ── Price Matrix ──────────────────────────────────────────────────────────────
export const getPriceEntries = async (productId) => {
  const { data, error } = await supabase.from('product_price_entries')
    .select('*, configuration:product_configurations(id,label), supplier:suppliers(id,company_name), sourcing_agent:sourcing_agents(id,name,company_name)')
    .eq('product_id', productId)
    .order('created_at');
  if (error) throw error;
  return data;
};

export const syncPriceEntries = async (productId, entries) => {
  await supabase.from('product_price_entries').delete().eq('product_id', productId);
  if (!entries.length) return [];
  const { data, error } = await supabase.from('product_price_entries')
    .insert(entries.map(e => ({ ...e, product_id: productId })))
    .select();
  if (error) throw error;
  return data;
};

// ── Sale Prices ───────────────────────────────────────────────────────────────
export const getSalePrices = async (productId) => {
  const { data, error } = await supabase.from('product_sale_prices')
    .select('*, configuration:product_configurations(id,label), competitor:competitors(id,name)')
    .eq('product_id', productId)
    .order('created_at');
  if (error) throw error;
  return data;
};

export const syncSalePrices = async (productId, prices) => {
  await supabase.from('product_sale_prices').delete().eq('product_id', productId);
  if (!prices.length) return [];
  const { data, error } = await supabase.from('product_sale_prices')
    .insert(prices.map(p => ({ ...p, product_id: productId })))
    .select();
  if (error) throw error;
  return data;
};

// ── Product Logistics Quotes ──────────────────────────────────────────────────
export const getProductLogisticsQuotes = async (productId) => {
  const { data, error } = await supabase.from('product_logistics_quotes')
    .select('*, logistics_company:logistics_companies(id,name,country)')
    .eq('product_id', productId)
    .order('created_at');
  if (error) throw error;
  return data;
};

export const syncProductLogisticsQuotes = async (productId, quotes) => {
  await supabase.from('product_logistics_quotes').delete().eq('product_id', productId);
  if (!quotes.length) return [];
  const { data, error } = await supabase.from('product_logistics_quotes')
    .insert(quotes.map(q => ({ ...q, product_id: productId })))
    .select();
  if (error) throw error;
  return data;
};

// ── Product Packaging ─────────────────────────────────────────────────────────
export const getProductPackaging = async (productId) => {
  const { data, error } = await supabase.from('product_packaging')
    .select('*').eq('product_id', productId).maybeSingle();
  if (error) throw error;
  return data;
};

export const upsertProductPackaging = async (productId, pkg) => {
  const { id, ...fields } = pkg;
  const { data: existing } = await supabase.from('product_packaging').select('id').eq('product_id', productId).maybeSingle();
  let result;
  if (existing?.id) {
    const { data, error } = await supabase.from('product_packaging').update({ ...fields, updated_at: new Date().toISOString() }).eq('id', existing.id).select().single();
    if (error) throw error;
    result = data;
  } else {
    const { data, error } = await supabase.from('product_packaging').insert({ ...fields, product_id: productId }).select().single();
    if (error) throw error;
    result = data;
  }
  return result;
};

// ── Master save for product with all v2 data ──────────────────────────────────
export const saveProductV2 = async ({
  product, tagIds, keywordIds, competitorPrices,
  configurations, priceEntries, salePrices, logisticsQuotes, packaging,
}) => {
  // Save core product + existing relations
  const savedProduct = await upsertProduct(product, tagIds, keywordIds, competitorPrices);
  const pid = savedProduct.id;

  // Sync configurations (must come before price entries that reference them)
  let savedConfigs = [];
  if (configurations !== undefined) {
    savedConfigs = await syncProductConfigurations(pid, configurations.map(c => ({
      label: c.label, value: c.value || '', unit: c.unit || '',
    })));
  }

  // Rebuild price entries with real config IDs (matched by label)
  if (priceEntries !== undefined) {
    const entriesWithIds = priceEntries.map(e => {
      const cfg = savedConfigs.find(c => c.label === e._configLabel);
      const { _configLabel, ...rest } = e;
      return { ...rest, configuration_id: cfg?.id || null };
    });
    await syncPriceEntries(pid, entriesWithIds);
  }

  if (salePrices !== undefined) {
    const salePricesWithIds = salePrices.map(s => {
      const cfg = savedConfigs.find(c => c.label === s._configLabel);
      const { _configLabel, ...rest } = s;
      return { ...rest, configuration_id: cfg?.id || null };
    });
    await syncSalePrices(pid, salePricesWithIds);
  }

  if (logisticsQuotes !== undefined) await syncProductLogisticsQuotes(pid, logisticsQuotes);
  if (packaging !== undefined && Object.keys(packaging).some(k => packaging[k])) {
    await upsertProductPackaging(pid, packaging);
  }

  return savedProduct;
};

// ── Attribute Definitions ─────────────────────────────────────────────────────
export const getAttributeDefinitions = async (industryFilter = null) => {
  let q = supabase.from('attribute_definitions').select('*').order('sort_order').order('name');
  if (industryFilter) q = q.contains('industry_tags', [industryFilter]);
  const { data, error } = await q;
  if (error) throw error;
  return data || [];
};

export const upsertAttributeDefinition = async (def) => {
  const payload = {
    name: def.name,
    slug: def.slug || def.name.toLowerCase().replace(/\s+/g, '_').replace(/[^a-z0-9_]/g, ''),
    attr_type: def.attr_type || 'text',
    unit: def.unit || null,
    options: def.options?.length ? def.options : null,
    min_value: def.min_value != null && def.min_value !== '' ? parseFloat(def.min_value) : null,
    max_value: def.max_value != null && def.max_value !== '' ? parseFloat(def.max_value) : null,
    industry_tags: def.industry_tags?.length ? def.industry_tags : null,
    is_variant_forming: Boolean(def.is_variant_forming),
    sort_order: def.sort_order ?? 0,
  };
  if (def.id) {
    const { data, error } = await supabase.from('attribute_definitions').update(payload).eq('id', def.id).select().single();
    if (error) throw new Error(error.message || 'Update failed');
    return data;
  }
  const { data, error } = await supabase.from('attribute_definitions').insert(payload).select().single();
  if (error) throw new Error(error.message || 'Insert failed');
  return data;
};

export const deleteAttributeDefinition = async (id) => {
  const { error } = await supabase.from('attribute_definitions').delete().eq('id', id);
  if (error) throw error;
};

// ── Product Attribute Values ──────────────────────────────────────────────────
export const getProductAttributeValues = async (productId) => {
  const { data, error } = await supabase
    .from('product_attribute_values')
    .select('*, attribute:attribute_definitions(*)')
    .eq('product_id', productId);
  if (error) throw error;
  return data || [];
};

export const syncProductAttributeValues = async (productId, values) => {
  await supabase.from('product_attribute_values').delete().eq('product_id', productId);
  if (!values.length) return;
  const rows = values.map(v => ({ ...v, product_id: productId }));
  const { error } = await supabase.from('product_attribute_values').insert(rows);
  if (error) throw error;
};

// ── Quick-add single entries (for product detail view) ───────────────────────
export const addPriceEntry = async (productId, entry) => {
  const { data, error } = await supabase.from('product_price_entries')
    .insert({ ...entry, product_id: productId })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const updatePriceEntry = async (entryId, updates) => {
  const { data, error } = await supabase.from('product_price_entries')
    .update(updates).eq('id', entryId).select().single();
  if (error) throw error;
  return data;
};

export const deletePriceEntry = async (entryId) => {
  const { error } = await supabase.from('product_price_entries').delete().eq('id', entryId);
  if (error) throw error;
};

export const addSalePrice = async (productId, price) => {
  const { data, error } = await supabase.from('product_sale_prices')
    .insert({ ...price, product_id: productId })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const updateSalePrice = async (priceId, updates) => {
  const { data, error } = await supabase.from('product_sale_prices')
    .update(updates).eq('id', priceId).select().single();
  if (error) throw error;
  return data;
};

export const deleteSalePrice = async (priceId) => {
  const { error } = await supabase.from('product_sale_prices').delete().eq('id', priceId);
  if (error) throw error;
};

export const addLogisticsQuote = async (productId, quote) => {
  const { data, error } = await supabase.from('product_logistics_quotes')
    .insert({ ...quote, product_id: productId })
    .select()
    .single();
  if (error) throw error;
  return data;
};

export const updateLogisticsQuote = async (quoteId, updates) => {
  const { data, error } = await supabase.from('product_logistics_quotes')
    .update(updates).eq('id', quoteId).select().single();
  if (error) throw error;
  return data;
};

export const deleteLogisticsQuote = async (quoteId) => {
  const { error } = await supabase.from('product_logistics_quotes').delete().eq('id', quoteId);
  if (error) throw error;
};

// ── Users (admin only) ────────────────────────────────────────────────────────
export const getProfiles = async () => {
  const { data, error } = await supabase.from('profiles').select('*').order('created_at', { ascending: false });
  if (error) throw error;
  return data;
};

export const updateProfile = async (id, updates) => {
  const { data, error } = await supabase.from('profiles').update(updates).eq('id', id).select().single();
  if (error) throw error;
  return data;
};
