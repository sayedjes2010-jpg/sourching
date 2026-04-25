-- ============================================================
-- PSM v2 — Additional Tables
-- Run in Supabase SQL Editor AFTER schema.sql
-- ============================================================

-- ── Logistics Companies ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.logistics_companies (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name             TEXT NOT NULL,
  contact_person   TEXT,
  email            TEXT,
  phone            TEXT,
  whatsapp         TEXT,
  website          TEXT,
  address          TEXT,
  city             TEXT,
  state            TEXT,
  country          TEXT,
  zip_code         TEXT,
  service_types    TEXT[],           -- {air,sea,road,express,courier,rail}
  origin_countries TEXT[],
  dest_countries   TEXT[],
  transit_time_min INTEGER,
  transit_time_max INTEGER,
  price_per_kg     NUMERIC(10,2),
  price_per_cbm    NUMERIC(10,2),
  min_charge       NUMERIC(10,2),
  currency         TEXT DEFAULT 'USD',
  tracking_url     TEXT,
  certifications   TEXT,
  incoterms        TEXT[],           -- {FOB,CIF,EXW,DDP,DAP}
  rating           INTEGER CHECK (rating BETWEEN 1 AND 5),
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive')),
  notes            TEXT,
  created_by       UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Sourcing Agents ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.sourcing_agents (
  id                    UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name                  TEXT NOT NULL,
  company_name          TEXT,
  title                 TEXT,
  email                 TEXT,
  phone                 TEXT,
  whatsapp              TEXT,
  wechat                TEXT,
  line_id               TEXT,
  skype                 TEXT,
  linkedin              TEXT,
  website               TEXT,
  address               TEXT,
  city                  TEXT,
  state                 TEXT,
  country               TEXT,
  zip_code              TEXT,
  specialties           TEXT[],       -- product categories they source
  sourcing_platforms    TEXT[],       -- platform names
  commission_rate       NUMERIC(5,2), -- percentage of order value
  commission_type       TEXT CHECK (commission_type IN ('percentage','fixed','negotiable')),
  min_order_value       NUMERIC(12,2),
  currency              TEXT DEFAULT 'USD',
  payment_methods       TEXT[],       -- {wire,paypal,alipay,wechat_pay,crypto}
  payment_terms         TEXT,
  languages             TEXT[],
  years_experience      INTEGER,
  verified              BOOLEAN NOT NULL DEFAULT FALSE,
  rating                INTEGER CHECK (rating BETWEEN 1 AND 5),
  status                TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active','inactive','blacklisted')),
  bank_name             TEXT,
  bank_account          TEXT,
  bank_swift            TEXT,
  bank_country          TEXT,
  notes                 TEXT,
  internal_notes        TEXT,
  created_by            UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Sourcing Agent Tags ───────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.sourcing_agent_tags (
  agent_id UUID NOT NULL REFERENCES public.sourcing_agents(id) ON DELETE CASCADE,
  tag_id   UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (agent_id, tag_id)
);

-- ── Product Configurations (variants: 38W / 48W, S/M/L, etc.) ────────────────
CREATE TABLE IF NOT EXISTS public.product_configurations (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  label      TEXT NOT NULL,   -- full label shown to user e.g. "38W"
  value      TEXT,            -- numeric part e.g. "38"
  unit       TEXT,            -- unit part e.g. "W"
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Price Matrix (Config × Qty × Supplier/Agent = Price) ─────────────────────
CREATE TABLE IF NOT EXISTS public.product_price_entries (
  id                UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id        UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  configuration_id  UUID REFERENCES public.product_configurations(id) ON DELETE SET NULL,
  quantity          INTEGER NOT NULL,
  source_type       TEXT NOT NULL CHECK (source_type IN ('supplier','agent')),
  supplier_id       UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  sourcing_agent_id UUID REFERENCES public.sourcing_agents(id) ON DELETE SET NULL,
  unit_price        NUMERIC(12,2) NOT NULL,
  currency          TEXT NOT NULL DEFAULT 'USD',
  moq               INTEGER,
  lead_time_days    INTEGER,
  valid_until       DATE,
  notes             TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Sale Prices (Config × Competitor/Own = Sale Price) ───────────────────────
CREATE TABLE IF NOT EXISTS public.product_sale_prices (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id       UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  configuration_id UUID REFERENCES public.product_configurations(id) ON DELETE SET NULL,
  is_our_price     BOOLEAN NOT NULL DEFAULT FALSE,
  competitor_id    UUID REFERENCES public.competitors(id) ON DELETE SET NULL,
  marketplace      TEXT,
  sale_price       NUMERIC(12,2) NOT NULL,
  currency         TEXT NOT NULL DEFAULT 'USD',
  url              TEXT,
  date_checked     DATE DEFAULT CURRENT_DATE,
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Product Logistics Quotes ──────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.product_logistics_quotes (
  id                    UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id            UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  logistics_company_id  UUID NOT NULL REFERENCES public.logistics_companies(id) ON DELETE CASCADE,
  service_type          TEXT,
  price_per_kg          NUMERIC(10,2),
  price_per_cbm         NUMERIC(10,2),
  flat_price            NUMERIC(10,2),
  min_charge            NUMERIC(10,2),
  currency              TEXT NOT NULL DEFAULT 'USD',
  transit_time_days     INTEGER,
  incoterm              TEXT,
  valid_until           DATE,
  notes                 TEXT,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Product Packaging ─────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.product_packaging (
  id                   UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id           UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE UNIQUE,
  package_type         TEXT,     -- retail box, poly bag, bulk, blister, etc.
  package_material     TEXT,     -- cardboard, plastic, kraft, etc.
  inner_box_qty        INTEGER,
  master_carton_qty    INTEGER,
  carton_length_cm     NUMERIC(8,2),
  carton_width_cm      NUMERIC(8,2),
  carton_height_cm     NUMERIC(8,2),
  cbm                  NUMERIC(8,4),
  gross_weight_kg      NUMERIC(8,3),
  net_weight_kg        NUMERIC(8,3),
  barcode              TEXT,
  custom_label         TEXT,
  fragile              BOOLEAN DEFAULT FALSE,
  hazmat               BOOLEAN DEFAULT FALSE,
  battery_included     BOOLEAN DEFAULT FALSE,
  ce_certified         BOOLEAN DEFAULT FALSE,
  rohs_certified       BOOLEAN DEFAULT FALSE,
  other_certifications TEXT,
  notes                TEXT,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_price_entries_product ON public.product_price_entries(product_id);
CREATE INDEX IF NOT EXISTS idx_price_entries_config  ON public.product_price_entries(configuration_id);
CREATE INDEX IF NOT EXISTS idx_sale_prices_product   ON public.product_sale_prices(product_id);
CREATE INDEX IF NOT EXISTS idx_configurations_product ON public.product_configurations(product_id);
CREATE INDEX IF NOT EXISTS idx_logistics_product     ON public.product_logistics_quotes(product_id);

-- ── Auto updated_at triggers ──────────────────────────────────────────────────
CREATE TRIGGER trg_logistics_updated_at   BEFORE UPDATE ON public.logistics_companies   FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_agents_updated_at      BEFORE UPDATE ON public.sourcing_agents        FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_packaging_updated_at   BEFORE UPDATE ON public.product_packaging      FOR EACH ROW EXECUTE FUNCTION update_updated_at();
