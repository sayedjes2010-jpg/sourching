# PSM — Product Sourcing Management — Setup Guide

## Quick Start

### 1. Install all dependencies
```bash
npm run setup
```

### 2. Configure Supabase
1. Create a free project at https://supabase.com
2. Go to **Project Settings → API** and copy:
   - Project URL → `SUPABASE_URL` / `VITE_SUPABASE_URL`
   - `anon` key → `SUPABASE_ANON_KEY` / `VITE_SUPABASE_ANON_KEY`
   - `service_role` key → `SUPABASE_SERVICE_ROLE_KEY`
3. Paste them into `.env`

### 3. Set up the database
In Supabase dashboard → **SQL Editor**, run these files in order:
1. `database/schema.sql` — creates all tables + triggers
2. `database/rls_policies.sql` — sets up Row Level Security
3. `database/seed.sql` *(optional)* — adds sample data

### 4. Create your first admin user
In Supabase → **Authentication → Users → Invite user**, enter your email.

Then in **SQL Editor** run:
```sql
UPDATE public.profiles SET role = 'admin' WHERE email = 'your@email.com';
```

### 5. Start development
```bash
npm run dev
```
- **Frontend**: http://localhost:5173
- **Backend API**: http://localhost:5000

### 6. Production build & start
```bash
npm run build
npm start
```
Single server on http://localhost:5000

---

## Project Structure
```
/
├── server/          Express API + static file server
├── client/          React + Vite frontend
│   └── src/
│       ├── pages/   All page components
│       ├── components/  Reusable UI + layout
│       ├── lib/     Supabase client + API helpers
│       └── contexts/ Auth context
├── database/        SQL schema, RLS policies, seed data
├── .env             Environment variables (fill this in)
└── package.json     Root — runs both servers with one command
```

## Pages
| Page | Path | Description |
|------|------|-------------|
| Dashboard | `/` | Analytics overview + KPIs |
| Products | `/products` | Product list with filters |
| Add/Edit Product | `/products/new`, `/products/:id/edit` | Comprehensive product form |
| Product Detail | `/products/:id` | Full product view + competitor analysis |
| Suppliers | `/suppliers` | Supplier management |
| Competitors | `/competitors` | Competitor registry |
| Categories | `/categories` | Category hierarchy |
| Brands | `/brands` | Brand management |
| Tags | `/tags` | Color-coded tags |
| Keywords | `/keywords` | SEO keyword library |
| Platforms | `/platforms` | Sourcing platforms |
| Users | `/users` | Admin only — user roles & permissions |
