-- ============================================================================
-- Fahrschule Stefan Rohde — CMS & Online-Voranmeldung Schema
-- ============================================================================
-- All database access is performed exclusively from server-side Next.js API
-- routes using SUPABASE_SERVICE_ROLE_KEY (which bypasses RLS).
-- RLS is enabled on both tables with NO public anon/authenticated policies,
-- preventing any direct client-side access via the anon key.
-- ============================================================================

create table if not exists public.site_content (
  id text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  booking_ref text not null unique,
  status text not null default 'neu'
    check (status in ('neu', 'kontaktiert', 'angemeldet', 'archiviert')),
  license_class_id text not null,
  license_class_label text not null,
  holiday_course text not null,
  first_name text not null,
  last_name text not null,
  email text not null,
  phone text not null,
  start_month text not null,
  notes text default '',
  created_at timestamptz not null default now()
);

-- Enable Row Level Security with no public policies (server-only via service role)
alter table public.site_content enable row level security;
alter table public.registrations enable row level security;

-- Performance indexes for admin registration listing & status filtering
create index if not exists idx_registrations_created_at
  on public.registrations (created_at desc);

create index if not exists idx_registrations_status
  on public.registrations (status);
