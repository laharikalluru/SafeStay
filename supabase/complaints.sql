-- Run once in Supabase SQL Editor (after profiles.sql).
-- Student complaints; wardens update status / response.

create table if not exists public.complaints (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text,
  room_number text,
  category text not null,
  title text not null,
  description text not null,
  status text not null default 'pending' check (status in ('pending', 'in-progress', 'resolved', 'rejected')),
  priority text not null default 'medium' check (priority in ('low', 'medium', 'high', 'urgent')),
  is_anonymous boolean not null default false,
  response text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  resolved_at timestamptz
);

create or replace function public.handle_complaint_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_complaint_updated_at on public.complaints;
create trigger set_complaint_updated_at
before update on public.complaints
for each row
execute function public.handle_complaint_updated_at();

alter table public.complaints enable row level security;

drop policy if exists "complaints_select" on public.complaints;
create policy "complaints_select"
on public.complaints
for select
to authenticated
using (
  user_id = auth.uid()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden')
);

drop policy if exists "complaints_insert_own" on public.complaints;
create policy "complaints_insert_own"
on public.complaints
for insert
to authenticated
with check (user_id = auth.uid());

drop policy if exists "complaints_update_warden" on public.complaints;
create policy "complaints_update_warden"
on public.complaints
for update
to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden'))
with check (true);
