-- Run once in Supabase SQL Editor (after profiles.sql).
-- Warden visitor log: check-in / check-out at the gate.

create table if not exists public.visitors (
  id uuid primary key default gen_random_uuid(),
  visitor_name text not null,
  phone text not null,
  purpose text not null,
  student_name text not null,
  room_number text not null,
  relationship text not null,
  status text not null default 'checked-in' check (status in ('checked-in', 'checked-out')),
  check_in_at timestamptz not null default now(),
  check_out_at timestamptz,
  logged_by uuid not null references auth.users(id) on delete restrict,
  logged_by_name text not null
);

create index if not exists visitors_status_idx on public.visitors (status);
create index if not exists visitors_check_in_at_idx on public.visitors (check_in_at desc);

alter table public.visitors enable row level security;

drop policy if exists "visitors_select_warden" on public.visitors;
create policy "visitors_select_warden"
on public.visitors
for select
to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden'));

drop policy if exists "visitors_insert_warden" on public.visitors;
create policy "visitors_insert_warden"
on public.visitors
for insert
to authenticated
with check (
  logged_by = auth.uid()
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden')
);

drop policy if exists "visitors_update_warden" on public.visitors;
create policy "visitors_update_warden"
on public.visitors
for update
to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden'))
with check (true);
