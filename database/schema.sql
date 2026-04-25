-- ============================================================
-- PSM — Product Sourcing Management — Supabase Schema
-- Run this in Supabase SQL Editor (Database > SQL Editor)
-- ============================================================

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- ── Profiles (extends auth.users) ────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.profiles (
  id            UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name     TEXT,
  email         TEXT,
  role          TEXT NOT NULL DEFAULT 'manager' CHECK (role IN ('admin', 'manager')),
  permissions   JSONB NOT NULL DEFAULT '{}',
  avatar_url    TEXT,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Auto-create profile on signup
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    COALESCE(NEW.raw_user_meta_data->>'role', 'manager')
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ── Categories ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.categories (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name        TEXT NOT NULL,
  slug        TEXT UNIQUE,
  parent_id   UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  description TEXT,
  color       TEXT DEFAULT '#6366f1',
  icon        TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Brands ────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.brands (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name        TEXT NOT NULL,
  website     TEXT,
  country     TEXT,
  description TEXT,
  logo_url    TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Tags ──────────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.tags (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name       TEXT NOT NULL UNIQUE,
  color      TEXT NOT NULL DEFAULT '#6366f1',
  type       TEXT NOT NULL DEFAULT 'general' CHECK (type IN ('product', 'supplier', 'general')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Keywords ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.keywords (
  id                UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  keyword           TEXT NOT NULL UNIQUE,
  search_volume     INTEGER,
  competition_level TEXT CHECK (competition_level IN ('low', 'medium', 'high')),
  notes             TEXT,
  created_at        TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Sourcing Platforms ────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.sourcing_platforms (
  id         UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name       TEXT NOT NULL,
  website    TEXT,
  country    TEXT,
  type       TEXT DEFAULT 'b2b' CHECK (type IN ('b2b', 'b2c', 'wholesale', 'manufacturer', 'other')),
  notes      TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Suppliers ─────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.suppliers (
  id                   UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  company_name         TEXT NOT NULL,
  contact_person       TEXT,
  title                TEXT,
  email                TEXT,
  phone                TEXT,
  whatsapp             TEXT,
  website              TEXT,
  address              TEXT,
  city                 TEXT,
  state                TEXT,
  country              TEXT,
  zip_code             TEXT,
  payment_terms        TEXT,
  lead_time_days       INTEGER,
  moq                  INTEGER,
  currency             TEXT DEFAULT 'USD',
  rating               INTEGER CHECK (rating BETWEEN 1 AND 5),
  status               TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'blacklisted')),
  notes                TEXT,
  sourcing_platform_id UUID REFERENCES public.sourcing_platforms(id) ON DELETE SET NULL,
  created_by           UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Competitors ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.competitors (
  id          UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name        TEXT NOT NULL,
  website     TEXT,
  country     TEXT,
  marketplace TEXT,
  notes       TEXT,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Products ──────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.products (
  id                   UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name                 TEXT NOT NULL,
  sku                  TEXT UNIQUE,
  description          TEXT,
  category_id          UUID REFERENCES public.categories(id) ON DELETE SET NULL,
  brand_id             UUID REFERENCES public.brands(id) ON DELETE SET NULL,
  supplier_id          UUID REFERENCES public.suppliers(id) ON DELETE SET NULL,
  sourcing_platform_id UUID REFERENCES public.sourcing_platforms(id) ON DELETE SET NULL,
  cost_price           NUMERIC(12, 2),
  target_sell_price    NUMERIC(12, 2),
  msrp                 NUMERIC(12, 2),
  currency             TEXT NOT NULL DEFAULT 'USD',
  moq                  INTEGER,
  lead_time_days       INTEGER,
  weight               NUMERIC(10, 3),
  dimensions           TEXT,
  hs_code              TEXT,
  origin_country       TEXT,
  status               TEXT NOT NULL DEFAULT 'sourcing'
                         CHECK (status IN ('sourcing','sampling','active','inactive','discontinued')),
  potentiality_score   INTEGER CHECK (potentiality_score BETWEEN 1 AND 10),
  notes                TEXT,
  images               TEXT[],
  created_by           UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ── Junction Tables ───────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS public.product_tags (
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  tag_id     UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, tag_id)
);

CREATE TABLE IF NOT EXISTS public.product_keywords (
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  keyword_id UUID NOT NULL REFERENCES public.keywords(id) ON DELETE CASCADE,
  PRIMARY KEY (product_id, keyword_id)
);

CREATE TABLE IF NOT EXISTS public.product_competitors (
  id               UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  product_id       UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  competitor_id    UUID NOT NULL REFERENCES public.competitors(id) ON DELETE CASCADE,
  competitor_price NUMERIC(12, 2),
  currency         TEXT DEFAULT 'USD',
  url              TEXT,
  marketplace      TEXT,
  date_checked     DATE DEFAULT CURRENT_DATE,
  notes            TEXT,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS public.supplier_tags (
  supplier_id UUID NOT NULL REFERENCES public.suppliers(id) ON DELETE CASCADE,
  tag_id      UUID NOT NULL REFERENCES public.tags(id) ON DELETE CASCADE,
  PRIMARY KEY (supplier_id, tag_id)
);

-- ── Indexes ───────────────────────────────────────────────────────────────────
CREATE INDEX IF NOT EXISTS idx_products_category    ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_supplier    ON public.products(supplier_id);
CREATE INDEX IF NOT EXISTS idx_products_status      ON public.products(status);
CREATE INDEX IF NOT EXISTS idx_products_created_at  ON public.products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_suppliers_country    ON public.suppliers(country);
CREATE INDEX IF NOT EXISTS idx_suppliers_status     ON public.suppliers(status);
CREATE INDEX IF NOT EXISTS idx_product_tags_product ON public.product_tags(product_id);
CREATE INDEX IF NOT EXISTS idx_product_kw_product   ON public.product_keywords(product_id);
CREATE INDEX IF NOT EXISTS idx_product_comp_product ON public.product_competitors(product_id);

-- ── Auto-update updated_at ────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN NEW.updated_at = NOW(); RETURN NEW; END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_products_updated_at  BEFORE UPDATE ON public.products  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_suppliers_updated_at BEFORE UPDATE ON public.suppliers FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER trg_profiles_updated_at  BEFORE UPDATE ON public.profiles  FOR EACH ROW EXECUTE FUNCTION update_updated_at();
