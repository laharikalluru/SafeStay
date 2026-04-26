-- Run once in Supabase SQL Editor (after profiles.sql).
-- Student health reports; wardens update status and notes.

create table if not exists public.health_reports (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  room_number text not null,
  issue_type text not null
    check (issue_type in ('illness', 'injury', 'mental-health', 'emergency', 'other')),
  symptoms text not null,
  description text not null,
  needs_ambulance boolean not null default false,
  status text not null default 'reported'
    check (status in ('reported', 'acknowledged', 'resolved')),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_health_report_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_health_report_updated_at on public.health_reports;
create trigger set_health_report_updated_at
before update on public.health_reports
for each row
execute function public.handle_health_report_updated_at();

alter table public.health_reports enable row level security;

drop policy if exists "health_reports_select" on public.health_reports;
create policy "health_reports_select"
on public.health_reports
for select
to authenticated
using (
  user_id = auth.uid()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden')
);

drop policy if exists "health_reports_insert_own" on public.health_reports;
create policy "health_reports_insert_own"
on public.health_reports
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "health_reports_update_warden" on public.health_reports;
create policy "health_reports_update_warden"
on public.health_reports
for update
to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden'))
with check (true);
