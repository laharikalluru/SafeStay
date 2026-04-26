-- Run once in Supabase SQL Editor (after emergency_alerts.sql).
-- Tracks which students acknowledged each warden emergency broadcast.

create table if not exists public.emergency_broadcast_acknowledgements (
  id uuid primary key default gen_random_uuid(),
  alert_id uuid not null references public.emergency_alerts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  acknowledged_at timestamptz not null default now(),
  unique (alert_id, user_id)
);

create index if not exists broadcast_ack_alert_id_idx
  on public.emergency_broadcast_acknowledgements (alert_id);

create index if not exists broadcast_ack_user_id_idx
  on public.emergency_broadcast_acknowledgements (user_id);

alter table public.emergency_broadcast_acknowledgements enable row level security;

drop policy if exists "broadcast_ack_select_own" on public.emergency_broadcast_acknowledgements;
create policy "broadcast_ack_select_own"
on public.emergency_broadcast_acknowledgements
for select
to authenticated
using (user_id = auth.uid());

drop policy if exists "broadcast_ack_select_warden" on public.emergency_broadcast_acknowledgements;
create policy "broadcast_ack_select_warden"
on public.emergency_broadcast_acknowledgements
for select
to authenticated
using (
  exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden')
);

drop policy if exists "broadcast_ack_insert_student" on public.emergency_broadcast_acknowledgements;
create policy "broadcast_ack_insert_student"
on public.emergency_broadcast_acknowledgements
for insert
to authenticated
with check (
  user_id = auth.uid()
  and exists (
    select 1 from public.emergency_alerts ea
    where ea.id = alert_id and ea.source = 'warden'
  )
  and exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'student')
);
