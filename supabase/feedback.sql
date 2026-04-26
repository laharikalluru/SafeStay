-- Run once in Supabase SQL Editor (after profiles.sql).
-- Student feedback; wardens read all (anonymous hides name in UI).

create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  user_name text,
  category text not null
    check (category in ('food', 'cleaning', 'security', 'facilities', 'staff', 'other')),
  rating integer not null check (rating >= 1 and rating <= 5),
  comment text not null,
  is_anonymous boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.feedback enable row level security;

drop policy if exists "feedback_select" on public.feedback;
create policy "feedback_select"
on public.feedback
for select
to authenticated
using (
  user_id = auth.uid()
  or exists (select 1 from public.profiles p where p.id = auth.uid() and p.role = 'warden')
);

drop policy if exists "feedback_insert_own" on public.feedback;
create policy "feedback_insert_own"
on public.feedback
for insert
to authenticated
with check (user_id = auth.uid());
