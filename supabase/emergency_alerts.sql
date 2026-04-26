-- Run once in Supabase SQL Editor (after profiles.sql).
-- Student SOS (source = student) and warden broadcasts (source = warden).

create table if not exists public.emergency_alerts (
  id uuid primary key default gen_random_uuid(),
  source text not null check (source in ('student', 'warden')),
  user_id uuid references auth.users(id) on delete set null,
  user_name text,
  room_number text,
  alert_type text not null
    check (alert_type in ('sos', 'fire', 'medical', 'security', 'general')),
  message text,
  location text,
  status text not null default 'active'
    check (status in ('active', 'responding', 'resolved', 'sent')),
  responded_at timestamptz,
  responded_by_name text,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_by_name text not null,
  created_at timestamptz not null default now()
);

create index if not exists emergency_alerts_created_at_idx on public.emergency_alerts (created_at desc);
create index if not exists emergency_alerts_student_open_idx
  on public.emergency_alerts (source, status)
  where source = 'student' and status in ('active', 'responding');

alter table public.emergency_alerts enable row level security;

drop policy if exists "emergency_alerts_select" on public.emergency_alerts;
create policy "emergency_alerts_select"
on public.emergency_alerts
for select
to authenticated
using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden')
  or source = 'warden'
  or (source = 'student' and user_id = auth.uid())
);

drop policy if exists "emergency_alerts_insert_student" on public.emergency_alerts;
create policy "emergency_alerts_insert_student"
on public.emergency_alerts
for insert
to authenticated
with check (
  source = 'student'
  and user_id = auth.uid()
  and created_by = auth.uid()
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student')
);

drop policy if exists "emergency_alerts_insert_warden" on public.emergency_alerts;
create policy "emergency_alerts_insert_warden"
on public.emergency_alerts
for insert
to authenticated
with check (
  source = 'warden'
  and created_by = auth.uid()
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden')
);

drop policy if exists "emergency_alerts_update_warden_student" on public.emergency_alerts;
create policy "emergency_alerts_update_warden_student"
on public.emergency_alerts
for update
to authenticated
using (
  source = 'student'
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden')
)
with check (true);
