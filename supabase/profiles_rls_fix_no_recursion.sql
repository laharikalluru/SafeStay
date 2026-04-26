-- SafeStay — Fix profiles RLS recursion + add assignment columns
-- Run in Supabase SQL Editor (idempotent).

-- 1) Ensure required columns exist
alter table public.profiles
  add column if not exists status text;

alter table public.profiles
  add column if not exists room_id uuid;

-- Default statuses for existing rows
update public.profiles
set status = case
  when role = 'warden' then coalesce(status, 'pending_approval')
  else coalesce(status, 'active')
end
where status is null;

-- 2) Drop recursive policies
drop policy if exists "Admins can read all profiles" on public.profiles;
drop policy if exists "Admins can update all profiles" on public.profiles;
drop policy if exists "Wardens can read all profiles" on public.profiles;
drop policy if exists "Wardens and admins read all profiles" on public.profiles;

-- 3) Recreate policies WITHOUT querying profiles inside profiles policy.
-- We rely on JWT metadata `role` (set during sign up) to avoid recursion.

create policy "Admins can read all profiles (jwt)"
on public.profiles
for select
to authenticated
using ( (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin' );

create policy "Admins can update all profiles (jwt)"
on public.profiles
for update
to authenticated
using ( (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin' )
with check ( (auth.jwt() -> 'user_metadata' ->> 'role') = 'admin' );

create policy "Wardens can read all profiles (jwt)"
on public.profiles
for select
to authenticated
using ( (auth.jwt() -> 'user_metadata' ->> 'role') = 'warden' );

-- Note:
-- - "Users can read/insert/update own profile" policies from supabase/profiles.sql remain valid and non-recursive.
-- - If you don't want wardens reading ALL profiles, remove the above policy and enforce block-scoped reads via a SECURITY DEFINER RPC instead.

