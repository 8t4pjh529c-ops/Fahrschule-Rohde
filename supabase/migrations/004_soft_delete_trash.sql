-- Soft-delete trash (30-day retention) for registrations
alter table public.registrations
  add column if not exists deleted_at timestamptz;

create index if not exists idx_registrations_deleted_at
  on public.registrations (deleted_at);
