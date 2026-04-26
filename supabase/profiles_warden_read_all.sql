-- Run once in Supabase SQL Editor (after profiles.sql).
-- Lets wardens read all profiles (for student counts, directories, dashboards).
-- Students still only match "Users can read own profile" unless this policy applies.

drop policy if exists "Wardens can read all profiles" on public.profiles;

create policy "Wardens can read all profiles"
on public.profiles
for select
to authenticated
using (
  (auth.jwt() -> 'user_metadata' ->> 'role') = 'warden'
);
