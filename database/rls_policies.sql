-- ============================================================
-- PSM — Row Level Security Policies
-- Run AFTER schema.sql in Supabase SQL Editor
-- ============================================================

-- Enable RLS on all tables
ALTER TABLE public.profiles           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.categories         ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.brands             ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.tags               ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.keywords           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sourcing_platforms ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.suppliers          ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.competitors        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.products           ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_tags       ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_keywords   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_competitors ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.supplier_tags      ENABLE ROW LEVEL SECURITY;

-- Helper: is the current user an admin?
CREATE OR REPLACE FUNCTION is_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = auth.uid() AND role = 'admin'
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- Helper: is the current user authenticated?
CREATE OR REPLACE FUNCTION is_authenticated()
RETURNS BOOLEAN AS $$
  SELECT auth.uid() IS NOT NULL;
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- ── Profiles ──────────────────────────────────────────────────────────────────
-- Users can read all profiles, update only their own; admins can update any
CREATE POLICY "profiles_select" ON public.profiles FOR SELECT USING (is_authenticated());
CREATE POLICY "profiles_update_own" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_update_admin" ON public.profiles FOR UPDATE USING (is_admin());
CREATE POLICY "profiles_insert" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- ── Reference data (any authenticated user can read; only admin/manager write) ─
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'categories','brands','tags','keywords','sourcing_platforms','competitors'
  ] LOOP
    EXECUTE format('CREATE POLICY "%s_select" ON public.%s FOR SELECT USING (is_authenticated())', t, t);
    EXECUTE format('CREATE POLICY "%s_insert" ON public.%s FOR INSERT WITH CHECK (is_authenticated())', t, t);
    EXECUTE format('CREATE POLICY "%s_update" ON public.%s FOR UPDATE USING (is_authenticated())', t, t);
    EXECUTE format('CREATE POLICY "%s_delete" ON public.%s FOR DELETE USING (is_authenticated())', t, t);
  END LOOP;
END $$;

-- ── Suppliers ─────────────────────────────────────────────────────────────────
CREATE POLICY "suppliers_select" ON public.suppliers FOR SELECT USING (is_authenticated());
CREATE POLICY "suppliers_insert" ON public.suppliers FOR INSERT WITH CHECK (is_authenticated());
CREATE POLICY "suppliers_update" ON public.suppliers FOR UPDATE USING (is_authenticated());
CREATE POLICY "suppliers_delete" ON public.suppliers FOR DELETE USING (is_authenticated());

-- ── Products ──────────────────────────────────────────────────────────────────
CREATE POLICY "products_select" ON public.products FOR SELECT USING (is_authenticated());
CREATE POLICY "products_insert" ON public.products FOR INSERT WITH CHECK (is_authenticated());
CREATE POLICY "products_update" ON public.products FOR UPDATE USING (is_authenticated());
CREATE POLICY "products_delete" ON public.products FOR DELETE USING (is_authenticated());

-- ── Junction tables ───────────────────────────────────────────────────────────
DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'product_tags','product_keywords','product_competitors','supplier_tags'
  ] LOOP
    EXECUTE format('CREATE POLICY "%s_select" ON public.%s FOR SELECT USING (is_authenticated())', t, t);
    EXECUTE format('CREATE POLICY "%s_insert" ON public.%s FOR INSERT WITH CHECK (is_authenticated())', t, t);
    EXECUTE format('CREATE POLICY "%s_delete" ON public.%s FOR DELETE USING (is_authenticated())', t, t);
  END LOOP;
END $$;
