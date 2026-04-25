-- ============================================================
-- PSM v3 — Add logo + facebook fields to entity tables
-- Run in Supabase SQL Editor AFTER schema_v2.sql
-- ============================================================

ALTER TABLE public.suppliers           ADD COLUMN IF NOT EXISTS logo     TEXT;
ALTER TABLE public.suppliers           ADD COLUMN IF NOT EXISTS facebook TEXT;

ALTER TABLE public.competitors         ADD COLUMN IF NOT EXISTS logo     TEXT;
ALTER TABLE public.competitors         ADD COLUMN IF NOT EXISTS facebook TEXT;

ALTER TABLE public.logistics_companies ADD COLUMN IF NOT EXISTS logo     TEXT;
ALTER TABLE public.logistics_companies ADD COLUMN IF NOT EXISTS facebook TEXT;

ALTER TABLE public.sourcing_agents     ADD COLUMN IF NOT EXISTS logo     TEXT;
ALTER TABLE public.sourcing_agents     ADD COLUMN IF NOT EXISTS facebook TEXT;
