-- Trace — Supabase schema
-- Run in the Supabase SQL editor (or `supabase db push`). Safe to re-run.
--
-- Tables: users, products, ingredients, certifications, scans,
-- extracted_labels, scan_results, restaurant_profiles.
-- Plus: a private "scans" storage bucket and row-level security.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- updated_at helper
-- ---------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- users — app profile mirroring auth.users
-- ---------------------------------------------------------------------------
create table if not exists public.users (
  id          uuid primary key references auth.users (id) on delete cascade,
  email       text,
  display_name text,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

-- Auto-create a profile row when a new auth user signs up.
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer as $$
begin
  insert into public.users (id, email)
  values (new.id, new.email)
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- products — canonical product records (deduped by barcode)
-- ---------------------------------------------------------------------------
create table if not exists public.products (
  id          uuid primary key default gen_random_uuid(),
  barcode     text unique,
  name        text,
  brand       text,
  source      text,                       -- 'open_food_facts' | 'usda' | 'manual'
  off_data    jsonb,                       -- raw Open Food Facts payload
  usda_data   jsonb,                       -- raw USDA FoodData payload
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
create index if not exists products_name_idx on public.products using gin (to_tsvector('english', coalesce(name, '')));

-- ---------------------------------------------------------------------------
-- ingredients — master catalog of flaggable ingredient concepts
-- ---------------------------------------------------------------------------
create table if not exists public.ingredients (
  id          uuid primary key default gen_random_uuid(),
  slug        text unique not null,        -- 'seed_oil', 'added_sugar', ...
  label       text not null,
  category    text not null,               -- grouping used by the rules engine
  aliases     text[] not null default '{}',
  description text
);

-- ---------------------------------------------------------------------------
-- certifications — master catalog of label claims / certifications
-- ---------------------------------------------------------------------------
create table if not exists public.certifications (
  id                uuid primary key default gen_random_uuid(),
  slug              text unique not null,  -- 'organic', 'non_gmo', 'grass_fed', ...
  label             text not null,
  description       text,
  verification_note text                   -- how / whether it can be verified
);

-- ---------------------------------------------------------------------------
-- scans — one row per uploaded image / analysis run
-- ---------------------------------------------------------------------------
create table if not exists public.scans (
  id            uuid primary key default gen_random_uuid(),
  user_id       uuid references public.users (id) on delete cascade,
  product_id    uuid references public.products (id) on delete set null,
  image_path    text,                      -- storage object path
  image_url     text,                      -- signed/public URL (optional cache)
  status        text not null default 'pending', -- pending|complete|failed
  product_name  text,
  brand         text,
  barcode       text,
  identity_confidence text,                -- verified|likely|possible|unknown|not_detected
  identity_source     text,
  summary       text,                      -- plain-English headline
  verify_next   jsonb not null default '[]'::jsonb,
  sources       jsonb not null default '[]'::jsonb,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);
create index if not exists scans_user_created_idx on public.scans (user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- extracted_labels — structured OCR/vision output for a scan
-- ---------------------------------------------------------------------------
create table if not exists public.extracted_labels (
  id              uuid primary key default gen_random_uuid(),
  scan_id         uuid not null references public.scans (id) on delete cascade,
  product_name    text,
  brand           text,
  barcode         text,
  ingredients_raw text,
  allergens       text[] not null default '{}',
  claims          text[] not null default '{}',
  nutrition       jsonb not null default '[]'::jsonb,
  ocr_confidence  numeric,                 -- 0..1
  created_at      timestamptz not null default now()
);
create index if not exists extracted_labels_scan_idx on public.extracted_labels (scan_id);

-- ---------------------------------------------------------------------------
-- scan_results — individual confidence-rated findings for a scan
-- ---------------------------------------------------------------------------
create table if not exists public.scan_results (
  id                uuid primary key default gen_random_uuid(),
  scan_id           uuid not null references public.scans (id) on delete cascade,
  kind              text not null,         -- 'ingredient' | 'claim' | 'question'
  label             text not null,
  confidence        text not null,         -- verified|likely|possible|unknown|not_detected
  source            text,
  note              text,
  ingredient_id     uuid references public.ingredients (id) on delete set null,
  certification_id  uuid references public.certifications (id) on delete set null,
  sort_order        int not null default 0,
  created_at        timestamptz not null default now()
);
create index if not exists scan_results_scan_idx on public.scan_results (scan_id, kind, sort_order);

-- ---------------------------------------------------------------------------
-- restaurant_profiles — Phase 2 placeholder (menus / signs)
-- ---------------------------------------------------------------------------
create table if not exists public.restaurant_profiles (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  location        text,
  website         text,
  sourcing_notes  text,
  public_record   jsonb,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['users','products','scans','restaurant_profiles']
  loop
    execute format(
      'drop trigger if exists set_updated_at on public.%I; create trigger set_updated_at before update on public.%I for each row execute function public.set_updated_at();',
      t, t);
  end loop;
end $$;

-- ---------------------------------------------------------------------------
-- Row-level security
-- ---------------------------------------------------------------------------
alter table public.users           enable row level security;
alter table public.scans           enable row level security;
alter table public.extracted_labels enable row level security;
alter table public.scan_results    enable row level security;

-- Catalogs and products are world-readable reference data.
alter table public.products        enable row level security;
alter table public.ingredients     enable row level security;
alter table public.certifications  enable row level security;

drop policy if exists "own profile" on public.users;
create policy "own profile" on public.users
  for all using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "own scans" on public.scans;
create policy "own scans" on public.scans
  for all using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "own labels" on public.extracted_labels;
create policy "own labels" on public.extracted_labels
  for all using (
    exists (select 1 from public.scans s where s.id = scan_id and s.user_id = auth.uid())
  );

drop policy if exists "own results" on public.scan_results;
create policy "own results" on public.scan_results
  for all using (
    exists (select 1 from public.scans s where s.id = scan_id and s.user_id = auth.uid())
  );

drop policy if exists "read products" on public.products;
create policy "read products" on public.products for select using (true);

drop policy if exists "read ingredients" on public.ingredients;
create policy "read ingredients" on public.ingredients for select using (true);

drop policy if exists "read certifications" on public.certifications;
create policy "read certifications" on public.certifications for select using (true);

-- ---------------------------------------------------------------------------
-- Storage bucket for uploaded label images (private; access via signed URLs)
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('scans', 'scans', false)
on conflict (id) do nothing;

drop policy if exists "own scan images read" on storage.objects;
create policy "own scan images read" on storage.objects
  for select using (bucket_id = 'scans' and owner = auth.uid());

drop policy if exists "own scan images write" on storage.objects;
create policy "own scan images write" on storage.objects
  for insert with check (bucket_id = 'scans' and owner = auth.uid());
