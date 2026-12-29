-- Add date of birth to online registrations
alter table public.registrations
  add column if not exists birth_date date;
