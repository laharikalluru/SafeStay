-- Run once in Supabase SQL Editor (after profiles.sql).
-- Warden announcements; all authenticated users can read.

create table if not exists public.announcements (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null references auth.users(id) on delete cascade,
  created_by_name text not null,
  title text not null,
  content text not null,
  type text not null default 'general' check (type in ('general', 'emergency', 'maintenance', 'event')),
  priority text not null default 'normal' check (priority in ('normal', 'important', 'urgent')),
  is_pinned boolean not null default false,
  expires_at timestamptz,
  created_at timestamptz not null default now()
);

alter table public.announcements enable row level security;

drop policy if exists "announcements_select" on public.announcements;
create policy "announcements_select"
on public.announcements
for select
to authenticated
using (true);

drop policy if exists "announcements_insert_warden" on public.announcements;
create policy "announcements_insert_warden"
on public.announcements
for insert
to authenticated
with check (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden'));

drop policy if exists "announcements_update_warden" on public.announcements;
create policy "announcements_update_warden"
on public.announcements
for update
to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden'))
with check (true);

drop policy if exists "announcements_delete_warden" on public.announcements;
create policy "announcements_delete_warden"
on public.announcements
for delete
to authenticated
using (exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden'));
