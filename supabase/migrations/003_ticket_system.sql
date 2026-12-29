-- Upgrade registrations table to full ticket workflow system
alter table public.registrations
  drop constraint if exists registrations_status_check;

alter table public.registrations
  add constraint registrations_status_check
  check (status in ('neu', 'kontaktiert', 'unterlagen', 'angemeldet', 'archiviert'));

alter table public.registrations
  add column if not exists priority text not null default 'normal'
    check (priority in ('normal', 'hoch', 'dringend')),
  add column if not exists follow_up_date date,
  add column if not exists checklist jsonb not null default '{"sehtest":false,"erste_hilfe":false,"passbild":false,"antrag":false}'::jsonb,
  add column if not exists activity_log jsonb not null default '[]'::jsonb,
  add column if not exists updated_at timestamptz not null default now();

create index if not exists idx_registrations_priority on public.registrations (priority);
create index if not exists idx_registrations_follow_up on public.registrations (follow_up_date);
