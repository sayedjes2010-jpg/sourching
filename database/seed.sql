-- ============================================================
-- PSM — Sample Seed Data (Optional)
-- Run after schema.sql + rls_policies.sql
-- ============================================================

-- Sourcing Platforms
INSERT INTO public.sourcing_platforms (name, website, country, type, notes) VALUES
  ('Alibaba', 'https://alibaba.com', 'China', 'b2b', 'Largest global B2B marketplace'),
  ('1688.com', 'https://1688.com', 'China', 'wholesale', 'Alibaba domestic platform, cheaper prices'),
  ('Global Sources', 'https://globalsources.com', 'Hong Kong', 'b2b', 'Trade shows and online sourcing'),
  ('Made-in-China', 'https://made-in-china.com', 'China', 'b2b', 'Chinese manufacturer directory'),
  ('DHgate', 'https://dhgate.com', 'China', 'wholesale', 'Wholesale marketplace'),
  ('Amazon', 'https://amazon.com', 'United States', 'b2c', 'Retail / competitor research'),
  ('eBay', 'https://ebay.com', 'United States', 'b2c', 'Auction and retail platform'),
  ('Thomasnet', 'https://thomasnet.com', 'United States', 'b2b', 'US industrial supplier directory')
ON CONFLICT DO NOTHING;

-- Categories
INSERT INTO public.categories (name, slug, color, description) VALUES
  ('Electronics', 'electronics', '#6366f1', 'Electronic devices and accessories'),
  ('Home & Garden', 'home-garden', '#22c55e', 'Home decor, furniture, garden products'),
  ('Fashion & Apparel', 'fashion-apparel', '#ec4899', 'Clothing, shoes, and accessories'),
  ('Sports & Outdoors', 'sports-outdoors', '#f97316', 'Sports equipment and outdoor gear'),
  ('Health & Beauty', 'health-beauty', '#8b5cf6', 'Health products and cosmetics'),
  ('Toys & Games', 'toys-games', '#f59e0b', 'Toys, games, and hobby items'),
  ('Automotive', 'automotive', '#64748b', 'Car accessories and parts'),
  ('Office & Stationery', 'office-stationery', '#06b6d4', 'Office supplies and stationery')
ON CONFLICT (slug) DO NOTHING;

-- Brands
INSERT INTO public.brands (name, country, description) VALUES
  ('Generic / OEM', 'China', 'No-name or private label products'),
  ('Private Label', 'Various', 'Our own branded products'),
  ('Samsung', 'South Korea', 'Electronics manufacturer'),
  ('Apple', 'United States', 'Consumer electronics'),
  ('Nike', 'United States', 'Sportswear and footwear'),
  ('Anker', 'China', 'Consumer electronics accessories')
ON CONFLICT DO NOTHING;

-- Tags
INSERT INTO public.tags (name, color, type) VALUES
  ('High Margin', '#22c55e', 'product'),
  ('Hot Product', '#ef4444', 'product'),
  ('Low Competition', '#3b82f6', 'product'),
  ('Trending', '#f59e0b', 'product'),
  ('Seasonal', '#8b5cf6', 'product'),
  ('Verified Supplier', '#22c55e', 'supplier'),
  ('Fast Shipping', '#06b6d4', 'supplier'),
  ('Sample Approved', '#6366f1', 'product'),
  ('Under Review', '#94a3b8', 'general'),
  ('Priority', '#ef4444', 'general')
ON CONFLICT (name) DO NOTHING;

-- Keywords
INSERT INTO public.keywords (keyword, search_volume, competition_level) VALUES
  ('bluetooth earbuds', 450000, 'high'),
  ('wireless charger', 320000, 'high'),
  ('phone case', 280000, 'high'),
  ('led desk lamp', 90000, 'medium'),
  ('yoga mat', 165000, 'medium'),
  ('reusable water bottle', 110000, 'medium'),
  ('laptop stand', 74000, 'medium'),
  ('cable organizer', 45000, 'low'),
  ('silicone baking mat', 38000, 'low'),
  ('bamboo cutting board', 52000, 'low')
ON CONFLICT (keyword) DO NOTHING;

-- Competitors
INSERT INTO public.competitors (name, website, country, marketplace) VALUES
  ('TechHub Direct', 'https://techhubdirect.com', 'United States', 'Amazon'),
  ('GlobalGadgets', 'https://globalgadgets.com', 'United Kingdom', 'eBay'),
  ('PrimeSource Co.', 'https://primesource.com', 'Canada', 'Amazon'),
  ('AsiaDeal Store', 'https://asiadeal.com', 'China', 'AliExpress'),
  ('ValueMart Online', 'https://valuemart.com', 'United States', 'Walmart')
ON CONFLICT DO NOTHING;
