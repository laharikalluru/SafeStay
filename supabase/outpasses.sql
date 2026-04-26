-- Run once in Supabase SQL Editor (after profiles.sql).
-- Student outpass requests; wardens approve/reject.

create table if not exists public.outpasses (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text not null,
  room_number text not null,
  destination text not null,
  purpose text not null,
  departure_date date not null,
  departure_time text not null,
  return_date date not null,
  return_time text not null,
  emergency_contact text not null,
  parent_phone text,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  remarks text,
  approved_by_name text,
  approved_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create or replace function public.handle_outpass_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_outpass_updated_at on public.outpasses;
create trigger set_outpass_updated_at
before update on public.outpasses
for each row
execute function public.handle_outpass_updated_at();

alter table public.outpasses enable row level security;

drop policy if exists "outpasses_select" on public.outpasses;
create policy "outpasses_select"
on public.outpasses
for select
to authenticated
using (
  user_id = auth.uid()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden')
);

drop policy if exists "outpasses_insert_own" on public.outpasses;
create policy "outpasses_insert_own"
on public.outpasses
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "outpasses_update_warden" on public.outpasses;
create policy "outpasses_update_warden"
on public.outpasses
for update
to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden'))
with check (true);
