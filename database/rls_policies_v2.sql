-- ============================================================
-- PSM v2 — RLS Policies for new tables
-- Run AFTER schema_v2.sql
-- ============================================================

ALTER TABLE public.logistics_companies        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sourcing_agents            ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.sourcing_agent_tags        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_configurations     ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_price_entries      ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_sale_prices        ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_logistics_quotes   ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.product_packaging          ENABLE ROW LEVEL SECURITY;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'logistics_companies','sourcing_agents','sourcing_agent_tags',
    'product_configurations','product_price_entries','product_sale_prices',
    'product_logistics_quotes','product_packaging'
  ] LOOP
    EXECUTE format('CREATE POLICY "%s_select" ON public.%s FOR SELECT USING (is_authenticated())', t, t);
    EXECUTE format('CREATE POLICY "%s_insert" ON public.%s FOR INSERT WITH CHECK (is_authenticated())', t, t);
    EXECUTE format('CREATE POLICY "%s_update" ON public.%s FOR UPDATE USING (is_authenticated())', t, t);
    EXECUTE format('CREATE POLICY "%s_delete" ON public.%s FOR DELETE USING (is_authenticated())', t, t);
  END LOOP;
END $$;
