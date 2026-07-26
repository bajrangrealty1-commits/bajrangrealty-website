-- ============================================================
-- Bajrang Realty — Initial PostgreSQL schema (Supabase)
-- Replaces the previous MongoDB/Mongoose data model.
--
-- Run this once against your Supabase project, e.g.:
--   psql "$DIRECT_URL" -f supabase/migrations/20260726151500_init_postgres_schema.sql
-- or paste it into the Supabase Dashboard's SQL Editor.
-- ============================================================

-- gen_random_uuid() for primary keys (Supabase enables pgcrypto by default,
-- but this is safe to run again).
create extension if not exists pgcrypto;

-- Generic trigger to keep updated_at current on every UPDATE.
create or replace function set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

-- ============================================================
-- admins — staff accounts (there is no separate end-user/customer
-- account table: public visitors submit enquiries anonymously).
-- ============================================================
create table if not exists admins (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  password text not null,                        -- bcrypt hash, never the raw password
  role text not null default 'admin'
    check (role in ('admin', 'superadmin')),
  is_active boolean not null default true,
  last_login timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists admins_set_updated_at on admins;
create trigger admins_set_updated_at
  before update on admins
  for each row execute function set_updated_at();

-- ============================================================
-- properties
-- ============================================================
create table if not exists properties (
  id uuid primary key default gen_random_uuid(),

  title text not null check (char_length(title) between 5 and 200),
  description text not null check (char_length(description) between 20 and 2000),

  -- location
  address text not null,
  city text not null default 'Noida',
  state text not null default 'Uttar Pradesh',
  pincode text,

  -- price
  price_amount numeric(14, 2) not null check (price_amount >= 0),
  price_currency text not null default '₹',
  price_unit text not null default 'Lakh'
    check (price_unit in ('Lakh', 'Crore', 'Total', 'Per Sq Ft')),
  price_label text not null default '',

  -- features
  bedrooms integer not null default 0 check (bedrooms >= 0),
  bathrooms integer not null default 0 check (bathrooms >= 0),
  area numeric(12, 2) check (area >= 0),
  area_unit text not null default 'sq ft'
    check (area_unit in ('sq ft', 'sq mt', 'sq yard', 'acres', 'bigha')),
  parking boolean not null default false,
  furnished text not null default 'N/A'
    check (furnished in ('Unfurnished', 'Semi-Furnished', 'Fully Furnished', 'N/A')),
  floor integer,
  total_floors integer,

  category text not null
    check (category in ('apartment', 'villa', 'plot', 'commercial', 'house', 'penthouse', 'studio', 'farmhouse')),
  listing_type text not null default 'buy'
    check (listing_type in ('buy', 'rent', 'lease')),
  status text not null default 'ready-to-move'
    check (status in ('ready-to-move', 'under-construction', 'coming-soon', 'sold')),

  amenities text[] not null default '{}',

  is_featured boolean not null default false,
  is_active boolean not null default true,

  created_by uuid references admins(id) on delete set null,

  view_count integer not null default 0,

  -- Full-text search, replacing the old Mongo text index on
  -- title/description/location.address/location.city.
  search_vector tsvector generated always as (
    setweight(to_tsvector('english', coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english', coalesce(description, '')), 'B') ||
    setweight(to_tsvector('english', coalesce(address, '')), 'C') ||
    setweight(to_tsvector('english', coalesce(city, '')), 'C')
  ) stored,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_properties_category on properties(category);
create index if not exists idx_properties_listing_type on properties(listing_type);
create index if not exists idx_properties_city on properties(city);
create index if not exists idx_properties_is_featured on properties(is_featured);
create index if not exists idx_properties_is_active on properties(is_active);
create index if not exists idx_properties_created_at on properties(created_at desc);
create index if not exists idx_properties_price_amount on properties(price_amount);
create index if not exists idx_properties_created_by on properties(created_by);
create index if not exists idx_properties_search_vector on properties using gin(search_vector);

drop trigger if exists properties_set_updated_at on properties;
create trigger properties_set_updated_at
  before update on properties
  for each row execute function set_updated_at();

-- ============================================================
-- property_images — normalized out of the old embedded array
-- ============================================================
create table if not exists property_images (
  id uuid primary key default gen_random_uuid(),
  property_id uuid not null references properties(id) on delete cascade,
  filename text not null,
  url text not null,
  is_primary boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_property_images_property_id on property_images(property_id);

-- At most one primary image per property.
create unique index if not exists uq_property_images_one_primary
  on property_images(property_id)
  where is_primary = true;

-- ============================================================
-- enquiries — public contact-form submissions
-- ============================================================
create table if not exists enquiries (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  email text not null,
  phone text not null,
  message text not null check (char_length(message) between 10 and 1000),
  property_id uuid references properties(id) on delete set null,
  property_title text,
  status text not null default 'new'
    check (status in ('new', 'contacted', 'closed')),
  admin_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_enquiries_email on enquiries(email);
create index if not exists idx_enquiries_status on enquiries(status);
create index if not exists idx_enquiries_created_at on enquiries(created_at desc);
create index if not exists idx_enquiries_property_id on enquiries(property_id);

drop trigger if exists enquiries_set_updated_at on enquiries;
create trigger enquiries_set_updated_at
  before update on enquiries
  for each row execute function set_updated_at();

-- ============================================================
-- Row Level Security
--
-- The Express API connects with a privileged Postgres role via
-- DATABASE_URL/DIRECT_URL and always bypasses RLS, so none of this
-- affects the app itself. What it DOES do is make sure Supabase's
-- auto-generated PostgREST API (used by the anon/authenticated keys,
-- e.g. if a browser ever called Supabase directly) cannot read or
-- write these tables, since no policies are defined below. That is
-- appropriate here: nothing in this project talks to Supabase from
-- the client — all reads/writes go through the Express backend.
-- ============================================================
alter table admins enable row level security;
alter table properties enable row level security;
alter table property_images enable row level security;
alter table enquiries enable row level security;

-- ============================================================
-- Storage bucket for property images (replaces local disk uploads).
-- Public so listing photos can be displayed with a plain URL, exactly
-- like the old /uploads/properties/<filename> static route.
-- ============================================================
insert into storage.buckets (id, name, public)
values ('property-images', 'property-images', true)
on conflict (id) do update set public = true;
